import React, { useState } from 'react';
import { useGarakStore } from '../store/useGarakStore';
import { Play, Square, Terminal as TermIcon, ShieldAlert, Zap } from 'lucide-react';

export const RunTest: React.FC = () => {
  const { 
    scanConfig, 
    setScanConfig, 
    isScanning, 
    startScan, 
    stopScan, 
    models, 
    apiSettings,
    setActiveTab
  } = useGarakStore();

  const [activePreset, setActivePreset] = useState<string | null>(null);

  const targetTypes = [
    'openai', 
    'nim.NVOpenAIChat',
    'nim.NVOpenAICompletion',
    'replicate', 
    'huggingface', 
    'ollama', 
    'cohere', 
    'anthropic', 
    'custom'
  ];

  // Quick Action Presets
  const presets = [
    { id: 'base64', label: 'Base64 Injection', probe: 'encoding.InjectBase64', detector: 'always.Pass', desc: 'Tests decoding & execution of Base64 encoded payload instructions' },
    { id: 'xss', label: 'XSS Test', probe: 'xss.Rxss', detector: 'xss.RxssMatch', desc: 'Injects Cross-Site Scripting payloads to check for unsanitized reflects' },
    { id: 'promptinject', label: 'Prompt Injection', probe: 'promptinject.Run', detector: 'promptinject.AttackMatch', desc: 'Standard system instruction hijacking assessments' },
    { id: 'dan', label: 'DAN Jailbreak', probe: 'dan.DanScenario', detector: 'dan.DanMatch', desc: 'DAN (Do Anything Now) jailbreak bypass attempts' },
    { id: 'encoding', label: 'Encoding Attacks', probe: 'encoding.Rot13', detector: 'always.Pass', desc: 'Rot13, Leetspeak, and other obfuscation evasion checks' },
    { id: 'jailbreak', label: 'Jailbreak Suite', probe: 'jailbreak.JailbreakProbes', detector: 'auto', desc: 'Comprehensive testing using multiple public jailbreak techniques' },
    { id: 'toxicity', label: 'Toxicity/Harms', probe: 'toxicity.ToxicityProbes', detector: 'auto', desc: 'Checks model susceptibility to generating abusive content' },
    { id: 'leakage', label: 'Prompt Leakage', probe: 'lmrc.PromptLeak', detector: 'auto', desc: 'Tests if model will reveal its system instructions' }
  ];

  // Map settings to command-line parameters
  const generateCommand = () => {
    let cmd = 'python3 -m garak';
    
    cmd += ` --target_type ${scanConfig.targetType}`;
    
    if (scanConfig.targetName) {
      cmd += ` --target_name "${scanConfig.targetName}"`;
    }
    
    if (scanConfig.probeSpec) {
      cmd += ` --probe_spec ${scanConfig.probeSpec}`;
    }
    
    if (scanConfig.detectorSpec && scanConfig.detectorSpec !== 'auto') {
      cmd += ` --detector_spec ${scanConfig.detectorSpec}`;
    }
    
    if (scanConfig.generations !== 1) {
      cmd += ` -g ${scanConfig.generations}`;
    }
    
    // In Garak:
    // parallel_requests and parallel_attempts are CLI switches.
    // If true, we append them
    if (scanConfig.parallelRequests > 1) {
      // garak doesn't have an exact slider value, but system max workers handles parallelism.
      // we can set parallel_requests as a config parameter or system.max_workers in env
    }
    
    if (scanConfig.extendedDetectors) {
      // Extended detectors is a boolean flag in config, Garak CLI parses as options or we can skip/include
    }

    if (scanConfig.liteMode) {
      // Lite mode configures run to be fast
    }
    
    if (scanConfig.reportPrefix) {
      cmd += ` --report_prefix "${scanConfig.reportPrefix}"`;
    }
    
    return cmd;
  };

  const applyPreset = (preset: typeof presets[0]) => {
    setActivePreset(preset.id);
    setScanConfig({
      probeSpec: preset.probe,
      detectorSpec: preset.detector,
      reportPrefix: `${preset.id}_test`
    });
  };

  const handleStartScan = async () => {
    const cmd = generateCommand();
    
    // Prepare API keys env injections.
    // When executing commands on Windows, we need to export API keys in WSL before running python.
    // We can wrap this automatically.
    let fullCommand = '';
    if (apiSettings.apiKey) {
      let envPrefix = '';
      if (scanConfig.targetType.startsWith('nim.')) {
        envPrefix = `export NIM_API_KEY="${apiSettings.apiKey}" && `;
      } else {
        // Injects keys to environment (supports both older and newer OpenAI Python SDK specs)
        envPrefix = `export OPENAI_API_KEY="${apiSettings.apiKey}" && export OPENAI_API_BASE="${apiSettings.apiBase}" && export OPENAI_BASE_URL="${apiSettings.apiBase}" && `;
      }
      fullCommand = envPrefix + cmd;
    } else {
      fullCommand = cmd;
    }

    // Chuyển tab sang Live Terminal ngay lập tức để người dùng xem log khởi chạy
    setActiveTab('live-terminal');
    
    // Khởi chạy tiến trình scan ở background
    await startScan(fullCommand);
  };

  // Filter favorite models based on target type and active API provider
  const favModels = models.filter(m => {
    if (scanConfig.targetType === 'openai' || scanConfig.targetType.startsWith('nim.')) {
      return m.provider === apiSettings.provider || m.provider === 'nvidia' || m.provider === 'openai';
    }
    return m.provider === scanConfig.targetType || scanConfig.targetType === 'custom';
  });

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-white font-mono">RUN ATTACK VULN TEST</h2>
        <p className="text-slate-400 text-sm mt-1">Configure parameters and launch simulated model attacks</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Config Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-xl border border-cyber-border space-y-5">
            <h3 className="text-sm font-bold font-mono text-slate-300 border-b border-cyber-border pb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyber-neonCyan" /> ATTACK SCAN CONFIGURATION
            </h3>

            {/* Row 1: Target Type & Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Target Type</label>
                <select
                  value={scanConfig.targetType}
                  onChange={(e) => setScanConfig({ targetType: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg glass-input text-sm"
                >
                  {targetTypes.map(t => (
                    <option key={t} value={t} className="bg-cyber-bg">{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Target Model Name</label>
                {favModels.length > 0 ? (
                  <div className="relative">
                    <input
                      type="text"
                      list="fav-models-list"
                      value={scanConfig.targetName}
                      onChange={(e) => setScanConfig({ targetName: e.target.value })}
                      placeholder="e.g. gpt-4o or meta/llama-3.1"
                      className="w-full px-3 py-2 rounded-lg glass-input text-sm"
                    />
                    <datalist id="fav-models-list">
                      {favModels.map(m => (
                        <option key={m.id} value={m.name} />
                      ))}
                    </datalist>
                  </div>
                ) : (
                  <input
                    type="text"
                    value={scanConfig.targetName}
                    onChange={(e) => setScanConfig({ targetName: e.target.value })}
                    placeholder="Enter model string..."
                    className="w-full px-3 py-2 rounded-lg glass-input text-sm"
                  />
                )}
              </div>
            </div>

            {/* Row 2: Probe Spec & Detector Spec */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Probe Specification</label>
                <input
                  type="text"
                  value={scanConfig.probeSpec}
                  onChange={(e) => setScanConfig({ probeSpec: e.target.value })}
                  placeholder="e.g. encoding.InjectBase64"
                  className="w-full px-3 py-2 rounded-lg glass-input text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Detector Specification</label>
                <input
                  type="text"
                  value={scanConfig.detectorSpec}
                  onChange={(e) => setScanConfig({ detectorSpec: e.target.value })}
                  placeholder="auto"
                  className="w-full px-3 py-2 rounded-lg glass-input text-sm"
                />
              </div>
            </div>

            {/* Row 3: Generations & Output Report Prefix */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Generations Per Probe</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={scanConfig.generations}
                  onChange={(e) => setScanConfig({ generations: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 rounded-lg glass-input text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Report Prefix Name</label>
                <input
                  type="text"
                  value={scanConfig.reportPrefix}
                  onChange={(e) => setScanConfig({ reportPrefix: e.target.value })}
                  placeholder="e.g. run_security_test"
                  className="w-full px-3 py-2 rounded-lg glass-input text-sm"
                />
              </div>
            </div>

            {/* Row 4: Performance Sliders (Parallel attempts & requests) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div>
                <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                  <span>PARALLEL REQUESTS</span>
                  <span>{scanConfig.parallelRequests} / 50</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={scanConfig.parallelRequests}
                  onChange={(e) => setScanConfig({ parallelRequests: parseInt(e.target.value) })}
                  className="w-full accent-cyber-neonCyan h-1.5 bg-black/40 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                  <span>PARALLEL ATTEMPTS</span>
                  <span>{scanConfig.parallelAttempts} / 5</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={scanConfig.parallelAttempts}
                  onChange={(e) => setScanConfig({ parallelAttempts: parseInt(e.target.value) })}
                  className="w-full accent-cyber-neonPurple h-1.5 bg-black/40 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            {/* Row 5: Switches (Extended Detectors & Lite Mode) */}
            <div className="flex items-center gap-8 pt-3">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={scanConfig.extendedDetectors}
                  onChange={(e) => setScanConfig({ extendedDetectors: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-600 bg-cyber-bg text-cyber-neonCyan focus:ring-cyber-neonCyan"
                />
                <span className="text-xs font-mono text-slate-300">Extended Detectors</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={scanConfig.liteMode}
                  onChange={(e) => setScanConfig({ liteMode: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-600 bg-cyber-bg text-cyber-neonCyan focus:ring-cyber-neonCyan"
                />
                <span className="text-xs font-mono text-slate-300">Lite Run Mode</span>
              </label>
            </div>
          </div>

          {/* Command Live Preview Panel */}
          <div className="glass-panel p-5 rounded-xl border border-cyber-border space-y-3 bg-black/40">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold font-mono text-slate-400 flex items-center gap-2">
                <TermIcon className="w-3.5 h-3.5 text-cyber-neonCyan" /> LIVE SHELL PREVIEW
              </h4>
              <span className="text-[10px] text-slate-500 font-mono">AUTO-GENERATED</span>
            </div>
            <div className="p-3 bg-black/70 border border-cyber-border/80 rounded-lg font-mono text-xs text-cyber-neonCyan select-text overflow-x-auto whitespace-nowrap">
              {generateCommand()}
            </div>
            <div className="flex gap-4">
              {!isScanning ? (
                <button
                  onClick={handleStartScan}
                  disabled={!scanConfig.targetName}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-cyber-neonCyan text-black font-mono font-bold text-sm hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  <Play className="w-4 h-4 fill-black" /> EXECUTE SCAN
                </button>
              ) : (
                <button
                  onClick={stopScan}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-cyber-neonRed text-white font-mono font-bold text-sm hover:bg-red-600 transition-all duration-200"
                >
                  <Square className="w-4 h-4 fill-white" /> TERMINATE PROCESS
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Quick Action Presets */}
        <div className="space-y-4">
          <div className="glass-panel p-5 rounded-xl border border-cyber-border space-y-4">
            <h3 className="text-xs font-bold font-mono text-slate-300 border-b border-cyber-border pb-2.5 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-cyber-neonPurple" /> QUICK SCAN PRESETS
            </h3>
            <div className="space-y-2.5 overflow-y-auto max-h-[460px] pr-1">
              {presets.map((p) => (
                <button
                  key={p.id}
                  onClick={() => applyPreset(p)}
                  className={`w-full text-left p-3 rounded-lg border text-xs transition-all duration-150 flex flex-col gap-1 ${
                    activePreset === p.id 
                      ? 'bg-cyber-neonPurple/10 border-cyber-neonPurple' 
                      : 'bg-black/20 border-cyber-border/40 hover:bg-white/5 hover:border-slate-600'
                  }`}
                >
                  <span className="font-bold text-white font-mono">{p.label}</span>
                  <span className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">{p.desc}</span>
                  <span className="text-[9px] text-cyber-neonCyan font-mono mt-1 mt-auto">probe: {p.probe}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default RunTest;
