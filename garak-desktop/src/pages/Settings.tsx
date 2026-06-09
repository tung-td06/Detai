import React from 'react';
import { useGarakStore } from '../store/useGarakStore';
import { Settings as SettIcon, CheckCircle, XCircle, RefreshCw, Terminal, Sliders, FolderOpen } from 'lucide-react';

export const Settings: React.FC = () => {
  const { 
    venvPath, 
    setVenvPath, 
    terminalFontSize, 
    setTerminalFontSize, 
    maxWorkers, 
    setMaxWorkers,
    envState,
    checkEnv
  } = useGarakStore();

  const handleTriggerRecheck = async () => {
    await checkEnv();
  };

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-white font-mono">SYSTEM SETTINGS</h2>
        <p className="text-slate-400 text-sm mt-1">Configure Garak runner environment paths and terminal parameters</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: Config Panel */}
        <div className="md:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-xl border border-cyber-border space-y-5">
            <h3 className="text-sm font-bold font-mono text-slate-300 border-b border-cyber-border pb-3 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyber-neonCyan" /> ENV PARAMETERS
            </h3>

            {/* Virtual Env Path */}
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5 text-slate-400" /> Virtualenv (venv) Absolute Path
              </label>
              <input
                type="text"
                value={venvPath}
                onChange={(e) => setVenvPath(e.target.value)}
                placeholder="~/garak-test/garak/venv"
                className="w-full px-3 py-2 rounded-lg glass-input text-sm font-mono select-text"
              />
              <p className="text-[10px] text-slate-500 font-mono mt-1 leading-relaxed">
                App pre-activates the virtualenv before executing. Defaults to <span className="text-slate-300">~/garak-test/garak/venv</span>.
              </p>
            </div>

            {/* Terminal Font size */}
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-slate-400" /> Terminal Font Size (PX)
              </label>
              <input
                type="number"
                min="10"
                max="24"
                value={terminalFontSize}
                onChange={(e) => setTerminalFontSize(parseInt(e.target.value) || 12)}
                className="w-full px-3 py-2 rounded-lg glass-input text-sm"
              />
            </div>

            {/* Max Workers */}
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Max Worker Threads</label>
              <input
                type="number"
                min="10"
                max="500"
                value={maxWorkers}
                onChange={(e) => setMaxWorkers(parseInt(e.target.value) || 100)}
                className="w-full px-3 py-2 rounded-lg glass-input text-sm"
              />
              <p className="text-[10px] text-slate-500 font-mono mt-1 leading-relaxed">
                Controls parallel connections during scanning to prevent rate limiting. Configured globally.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Diagnostics */}
        <div className="space-y-4">
          <div className="glass-panel p-5 rounded-xl border border-cyber-border space-y-4 text-xs font-mono">
            <h3 className="font-mono font-bold text-slate-300 flex items-center gap-2 border-b border-cyber-border pb-2">
              <SettIcon className="w-4 h-4 text-cyber-neonPurple" /> DICT DIAGNOSTICS
            </h3>
            
            <div className="space-y-3">
              {/* Python check */}
              <div className="flex items-center justify-between border-b border-cyber-border/40 pb-2">
                <span className="text-slate-400">PYTHON3:</span>
                {envState.checking ? (
                  <span className="text-slate-500 animate-pulse">CHECKING...</span>
                ) : envState.pythonInstalled ? (
                  <span className="text-cyber-neonGreen flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> INSTALLED
                  </span>
                ) : (
                  <span className="text-cyber-neonRed flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> MISSING
                  </span>
                )}
              </div>

              {/* Venv check */}
              <div className="flex items-center justify-between border-b border-cyber-border/40 pb-2">
                <span className="text-slate-400">VENV DIRECTORY:</span>
                {envState.checking ? (
                  <span className="text-slate-500 animate-pulse">CHECKING...</span>
                ) : envState.venvExists ? (
                  <span className="text-cyber-neonGreen flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> VERIFIED
                  </span>
                ) : (
                  <span className="text-cyber-neonRed flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> NOT FOUND
                  </span>
                )}
              </div>

              {/* Garak check */}
              <div className="flex items-center justify-between border-b border-cyber-border/40 pb-2">
                <span className="text-slate-400">GARAK MODULE:</span>
                {envState.checking ? (
                  <span className="text-slate-500 animate-pulse">CHECKING...</span>
                ) : envState.garakInstalled ? (
                  <span className="text-cyber-neonGreen flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> DETECTED
                  </span>
                ) : (
                  <span className="text-cyber-neonRed flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> INACTIVE
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={handleTriggerRecheck}
              disabled={envState.checking}
              className="w-full flex items-center justify-center gap-2 py-2 border border-cyber-border hover:border-slate-500 text-xs font-bold text-white bg-black/40 hover:bg-white/5 rounded-lg transition-all"
            >
              {envState.checking ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              RUN ENV DIAGNOSTIC
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Settings;
