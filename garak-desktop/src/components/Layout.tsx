import React from 'react';
import { useGarakStore } from '../store/useGarakStore';
import { 
  LayoutDashboard, 
  Play, 
  Key, 
  Cpu, 
  FileText, 
  Terminal, 
  History, 
  Settings, 
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  Database
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { activeTab, setActiveTab, envState, isScanning } = useGarakStore();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'run-test', label: 'Run Test', icon: Play, glow: isScanning ? 'neon-red' : undefined },
    { id: 'api-settings', label: 'API Settings', icon: Key },
    { id: 'models', label: 'Models', icon: Cpu },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'live-terminal', label: 'Live Terminal', icon: Terminal, glow: isScanning ? 'neon-cyan' : undefined },
    { id: 'history', label: 'History', icon: History },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-cyber-bg font-sans">
      {/* Sidebar */}
      <div className="w-64 glass-panel flex flex-col border-r border-cyber-border z-10">
        {/* Brand */}
        <div className="p-6 border-b border-cyber-border flex items-center gap-3">
          <Database className="w-6 h-6 text-cyber-neonCyan animate-pulse" />
          <div>
            <h1 className="font-mono font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyber-neonCyan to-cyber-neonPurple">
              GARAK SHIELD
            </h1>
            <p className="text-[10px] text-slate-500 font-mono">v0.14.0 VULN SCANNER</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group relative ${
                  isActive 
                    ? 'bg-white/5 text-cyber-neonCyan border-l-2 border-cyber-neonCyan shadow-neon-cyan' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                <Icon className={`w-5 h-5 transition-transform duration-200 group-hover:scale-105 ${
                  isActive ? 'text-cyber-neonCyan' : 'text-slate-400 group-hover:text-slate-300'
                }`} />
                <span>{item.label}</span>
                
                {/* Realtime blinking neon glow for active background run */}
                {item.glow && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 flex h-2 w-2">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                      item.glow === 'neon-cyan' ? 'bg-cyber-neonCyan' : 'bg-cyber-neonRed'
                    }`}></span>
                    <span className={`relative inline-flex rounded-full h-2 w-2 ${
                      item.glow === 'neon-cyan' ? 'bg-cyber-neonCyan' : 'bg-cyber-neonRed'
                    }`}></span>
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer/Env Status */}
        <div className="p-4 border-t border-cyber-border bg-black/20 text-xs font-mono">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-500">ENV STATE:</span>
            {envState.checking ? (
              <span className="text-amber-400 animate-pulse">CHECKING...</span>
            ) : envState.garakInstalled ? (
              <span className="text-cyber-neonGreen flex items-center gap-1">
                <CheckCircle className="w-3 h-3 inline" /> OK
              </span>
            ) : (
              <span className="text-cyber-neonRed flex items-center gap-1 animate-pulse">
                <ShieldAlert className="w-3 h-3 inline" /> ALARM
              </span>
            )}
          </div>
          <div className="text-[10px] text-slate-400 truncate max-w-full">
            Venv: <span className="text-slate-300 select-text">{envState.venvPath}</span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Topbar alert for missing environment */}
        {!envState.checking && (!envState.pythonInstalled || !envState.garakInstalled || !envState.venvExists) && (
          <div className="w-full bg-amber-500/10 border-b border-amber-500/20 px-6 py-3 flex items-center justify-between z-10 animate-pulse-cyan">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
              <div className="text-xs text-amber-200">
                <span className="font-bold">Missing Python, Garak or Venv!</span> Run <span className="font-mono text-white bg-black/40 px-1 py-0.5 rounded">source ~/garak-test/garak/venv/bin/activate</span> and ensure garak is installed in venv.
              </div>
            </div>
            <button 
              onClick={() => setActiveTab('settings')}
              className="text-xs font-bold text-amber-400 hover:text-amber-300 underline"
            >
              Configure Environment
            </button>
          </div>
        )}

        {/* Main Render Area */}
        <main className="flex-1 overflow-y-auto p-8 relative">
          {children}
        </main>
      </div>
    </div>
  );
};
export default Layout;
