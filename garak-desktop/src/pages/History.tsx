import React from 'react';
import { useGarakStore } from '../store/useGarakStore';
import { History as HistIcon, Trash2, Play, FileText, CheckCircle, XCircle, ShieldAlert, Copy } from 'lucide-react';

export const History: React.FC = () => {
  const { history, clearHistory, setActiveTab, setSelectedReportId, setScanConfig } = useGarakStore();

  const handleRerun = (item: typeof history[0]) => {
    // Parse target name and probe from history item to set RunTest configuration
    setScanConfig({
      targetType: item.targetType,
      targetName: item.targetName,
      probeSpec: item.probeSpec,
      reportPrefix: `rerun_${item.probeSpec.split('.').pop()}`
    });
    setActiveTab('run-test');
  };

  const handleViewReport = (reportPath: string) => {
    if (!reportPath) return;
    setSelectedReportId(reportPath);
    setActiveTab('reports');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return (
          <span className="flex items-center gap-1 text-[9px] font-bold font-mono text-cyber-neonGreen bg-cyber-neonGreen/10 border border-cyber-neonGreen/30 px-2 py-0.5 rounded">
            <CheckCircle className="w-3 h-3" /> SUCCESS
          </span>
        );
      case 'running':
        return (
          <span className="flex items-center gap-1 text-[9px] font-bold font-mono text-cyber-neonCyan bg-cyber-neonCyan/10 border border-cyber-neonCyan/30 px-2 py-0.5 rounded animate-pulse">
            <span className="h-1.5 w-1.5 rounded-full bg-cyber-neonCyan"></span> RUNNING
          </span>
        );
      case 'stopped':
        return (
          <span className="flex items-center gap-1 text-[9px] font-bold font-mono text-slate-400 bg-black/40 border border-slate-600/40 px-2 py-0.5 rounded">
            STOPPED
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-[9px] font-bold font-mono text-cyber-neonRed bg-cyber-neonRed/10 border border-cyber-neonRed/30 px-2 py-0.5 rounded">
            <XCircle className="w-3 h-3" /> FAILED
          </span>
        );
    }
  };

  const handleCopyCommand = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    alert('Command copied to clipboard!');
  };

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white font-mono">ATTACK RUN HISTORY</h2>
          <p className="text-slate-400 text-sm mt-1">Audit log of all execution commands and scanner reports</p>
        </div>
        
        {history.length > 0 && (
          <button
            onClick={() => {
              if (confirm('Clear entire history log?')) clearHistory();
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-black/40 border border-cyber-neonRed/20 text-cyber-neonRed hover:bg-cyber-neonRed/10 text-xs font-mono font-bold transition-all"
          >
            <Trash2 className="w-4 h-4" /> CLEAR LOGS
          </button>
        )}
      </div>

      {/* History Table */}
      <div className="glass-panel rounded-xl border border-cyber-border overflow-hidden">
        <div className="p-4 border-b border-cyber-border bg-black/40 flex items-center gap-2">
          <HistIcon className="w-4 h-4 text-cyber-neonCyan" />
          <h3 className="text-xs font-bold font-mono text-slate-300">EXECUTION AUDIT LOGS</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-cyber-border text-slate-500 uppercase text-[10px] bg-black/10">
                <th className="p-4">Timestamp</th>
                <th className="p-4">Target Model</th>
                <th className="p-4">Probe Spec</th>
                <th className="p-4">Execution Command</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyber-border/30">
              {history.map((item) => (
                <tr key={item.id} className="hover:bg-white/5 text-slate-300">
                  <td className="p-4 whitespace-nowrap text-slate-400 text-[11px]">
                    {new Date(item.timestamp).toLocaleString()}
                  </td>
                  <td className="p-4 font-bold text-white truncate max-w-[120px]" title={item.targetName}>
                    {item.targetName.split('/').pop()}
                  </td>
                  <td className="p-4 text-slate-400 truncate max-w-[120px]" title={item.probeSpec}>
                    {item.probeSpec.split('.').pop() || item.probeSpec}
                  </td>
                  <td className="p-4 max-w-xs truncate">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-cyber-neonCyan truncate font-mono select-text" title={item.command}>
                        {item.command}
                      </span>
                      <button 
                        onClick={() => handleCopyCommand(item.command)}
                        className="text-slate-500 hover:text-white flex-shrink-0"
                        title="Copy command"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                  <td className="p-4 text-center whitespace-nowrap">
                    {getStatusBadge(item.status)}
                  </td>
                  <td className="p-4 text-right whitespace-nowrap">
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => handleRerun(item)}
                        className="p-1.5 rounded-lg bg-black/40 border border-cyber-border hover:border-slate-500 text-slate-300 hover:text-white"
                        title="Load Run Config"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleViewReport(item.reportFile)}
                        disabled={!item.reportFile}
                        className="p-1.5 rounded-lg bg-black/40 border border-cyber-border hover:border-slate-500 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                        title={item.reportFile ? 'Open Report Page' : 'No report file compiled'}
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {history.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-16 text-slate-500">
                    <ShieldAlert className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                    <h4 className="font-mono font-bold text-slate-400">No History Items Logged</h4>
                    <p className="text-xs text-slate-600 mt-1">Scanner runs will be archived here upon launching.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default History;
