import React, { useState } from 'react';
import { useGarakStore } from '../store/useGarakStore';
import { Key, Eye, EyeOff, Save, CheckCircle, XCircle, Info, RefreshCw } from 'lucide-react';

export const ApiSettings: React.FC = () => {
  const { apiSettings, setApiSettings, saveApiSettings, addFetchedModels } = useGarakStore();
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const providerPresets: Record<string, string> = {
    openrouter: 'https://openrouter.ai/api/v1',
    nvidia: 'https://integrate.api.nvidia.com/v1',
    openai: 'https://api.openai.com/v1',
    ollama: 'http://localhost:11434/v1',
    custom: ''
  };

  const handleProviderChange = (provider: any) => {
    setApiSettings({
      provider,
      apiBase: providerPresets[provider] || ''
    });
    setTestResult(null);
  };

  const handleTestConnection = async () => {
    if (!apiSettings.apiBase) return;
    setTesting(true);
    setTestResult(null);
    try {
      const electron = (window as any).electron;
      if (electron) {
        const res = await electron.testApiConnection(apiSettings.apiBase, apiSettings.apiKey);
        setTestResult(res);
        if (res.success && res.models && res.models.length > 0) {
          addFetchedModels(res.models, apiSettings.provider);
        }
      } else {
        // Fallback fetch in browser
        try {
          // Resolve proxy URL to bypass CORS in development browser mode
          let testUrl = `${apiSettings.apiBase}/models`;
          if (apiSettings.apiBase.includes('integrate.api.nvidia.com/v1')) {
            testUrl = '/api-proxy/nvidia/models';
          } else if (apiSettings.apiBase.includes('openrouter.ai/api/v1')) {
            testUrl = '/api-proxy/openrouter/models';
          } else if (apiSettings.apiBase.includes('api.openai.com/v1')) {
            testUrl = '/api-proxy/openai/models';
          }

          const response = await fetch(testUrl, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${apiSettings.apiKey}`,
              'Content-Type': 'application/json'
            }
          });

          if (response.ok) {
            const data = await response.json();
            const modelsList = data?.data?.map((m: any) => m.id) || [];
            if (modelsList.length > 0) {
              addFetchedModels(modelsList, apiSettings.provider);
            }
            setTestResult({
              success: true,
              message: `Connected successfully via browser fetch! Found ${modelsList.length} available models and loaded them into autocomplete.`
            });
          } else {
            setTestResult({
              success: false,
              message: `API returned error status: ${response.status} (${response.statusText}). Note: This could be due to CORS restrictions when testing from a web browser.`
            });
          }
        } catch (err: any) {
          setTestResult({
            success: false,
            message: `Failed to connect via browser fetch: ${err.message}. Note: Browser requests may be blocked by CORS. Running via the desktop client app is recommended.`
          });
        }
      }
    } catch (e: any) {
      setTestResult({ success: false, message: e.message });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    await saveApiSettings();
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-white font-mono">API CREDENTIAL SETTINGS</h2>
        <p className="text-slate-400 text-sm mt-1">Configure models and endpoint API Keys securely</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: Form */}
        <div className="md:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-xl border border-cyber-border space-y-5">
            <h3 className="text-sm font-bold font-mono text-slate-300 border-b border-cyber-border pb-3 flex items-center gap-2">
              <Key className="w-4 h-4 text-cyber-neonCyan" /> PROVIDER SETUP
            </h3>

            {/* Provider Dropdown */}
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">API Provider</label>
              <select
                value={apiSettings.provider}
                onChange={(e) => handleProviderChange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg glass-input text-sm"
              >
                <option value="openrouter" className="bg-cyber-bg">OpenRouter API</option>
                <option value="nvidia" className="bg-cyber-bg">NVIDIA API Catalog</option>
                <option value="openai" className="bg-cyber-bg">OpenAI API</option>
                <option value="ollama" className="bg-cyber-bg">Ollama (Local LLM)</option>
                <option value="custom" className="bg-cyber-bg">Custom compatible API</option>
              </select>
            </div>

            {/* Base URL */}
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Endpoint Base URL</label>
              <input
                type="text"
                value={apiSettings.apiBase}
                onChange={(e) => setApiSettings({ apiBase: e.target.value })}
                disabled={apiSettings.provider !== 'custom'}
                placeholder="https://your-custom-endpoint/v1"
                className="w-full px-3 py-2 rounded-lg glass-input text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>

            {/* API Key */}
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">API KEY</label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiSettings.apiKey}
                  onChange={(e) => setApiSettings({ apiKey: e.target.value })}
                  placeholder={apiSettings.provider === 'ollama' ? 'None required' : 'sk-...'}
                  className="w-full px-3 py-2 pr-10 rounded-lg glass-input text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Test & Save Actions */}
            <div className="flex gap-4 pt-2">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-black/40 border border-cyber-border hover:border-slate-500 font-mono text-xs text-white hover:bg-white/5 transition-all"
              >
                {testing ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'TEST CONNECTION'}
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-cyber-neonCyan text-black font-mono font-bold text-xs hover:bg-cyan-400 transition-all"
              >
                <Save className="w-4 h-4" /> SAVE CREDENTIALS
              </button>
            </div>

            {/* Save Success Banner */}
            {saveSuccess && (
              <div className="flex items-center gap-2 text-xs text-cyber-neonGreen font-mono bg-cyber-neonGreen/10 border border-cyber-neonGreen/30 p-2.5 rounded-lg">
                <CheckCircle className="w-4 h-4" /> Credentials saved securely to encrypted configuration storage.
              </div>
            )}
            
            {/* Test Connection Results */}
            {testResult && (
              <div className={`flex items-start gap-2.5 text-xs font-mono p-3 rounded-lg border ${
                testResult.success 
                  ? 'text-cyber-neonGreen bg-cyber-neonGreen/10 border-cyber-neonGreen/30' 
                  : 'text-cyber-neonRed bg-cyber-neonRed/10 border-cyber-neonRed/30'
              }`}>
                {testResult.success ? (
                  <>
                    <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <div>{testResult.message}</div>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <div>{testResult.message}</div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Documentation Card */}
        <div className="space-y-4">
          <div className="glass-panel p-5 rounded-xl border border-cyber-border space-y-4 text-xs leading-relaxed">
            <h3 className="font-mono font-bold text-slate-300 flex items-center gap-2 border-b border-cyber-border pb-2">
              <Info className="w-4 h-4 text-cyber-neonPurple" /> HELP / ENVIRONMENT VARIABLES
            </h3>
            
            <p className="text-slate-400">
              Garak scans models by connecting through their HTTP APIs. When initiating a scan, the app automatically executes shell exports:
            </p>

            <div className="p-3 bg-black/60 border border-cyber-border/60 rounded font-mono text-[11px] text-slate-300 select-text overflow-x-auto space-y-1">
              <div>export OPENAI_API_KEY="sk-..."</div>
              <div>export OPENAI_API_BASE="{apiSettings.apiBase || 'https://...'}"</div>
            </div>

            <p className="text-slate-400">
              Make sure to configure the correct API keys based on the target provider. For <span className="text-white">OpenRouter</span> or <span className="text-white">NVIDIA</span>, Garak communicates in OpenAI-compatible API mode.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ApiSettings;
