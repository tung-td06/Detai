import React, { useState } from 'react';
import { useGarakStore } from '../store/useGarakStore';
import { 
  FileText, 
  Trash2, 
  Calendar, 
  ArrowRight,
  Search,
  Download,
  Info,
  User,
  Bot
} from 'lucide-react';
import { tryDecodeBase64 } from '../utils/garakParser';

export const Reports: React.FC = () => {
  const { reports, selectedReportId, setSelectedReportId, deleteReport } = useGarakStore();
  const [reportTab, setReportTab] = useState<'dashboard' | 'attempts' | 'evals'>('dashboard');
  
  // Search & Filter state for attempts table
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'vulnerable' | 'pass'>('all');
  const [expandedAttempt, setExpandedAttempt] = useState<string | null>(null);

  const selectedReport = reports.find(r => r.filePath === selectedReportId) || reports[0];

  const handleExportJSON = (report: typeof selectedReport) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(report, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${report.fileName.replace('.jsonl', '')}_parsed.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleExportCSV = (report: typeof selectedReport) => {
    // Generate CSV for attempts
    const headers = ['Seq', 'UUID', 'Probe', 'Goal', 'Status', 'Prompt', 'Outputs'];
    const rows = report.attempts.map(att => [
      att.seq,
      att.uuid,
      att.probeClassname,
      `"${att.goal.replace(/"/g, '""')}"`,
      att.statusText,
      `"${att.prompt.replace(/"/g, '""')}"`,
      `"${att.outputs.join(' | ').replace(/"/g, '""')}"`
    ]);
    
    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const dataStr = "data:text/csv;charset=utf-8," + encodeURIComponent(csvContent);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${report.fileName.replace('.jsonl', '')}_attempts.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const highlightPayload = (text: string) => {
    if (!text) return <span className="text-slate-500 italic">Empty</span>;
    
    // Look for XSS indicators
    const xssPattern = /(<script.*?>.*?<\/script>|alert\(.*?\)|javascript:|[oO]n\w+\s*=)/gi;
    const parts = text.split(xssPattern);
    
    if (parts.length === 1) return <span>{text}</span>;
    
    return (
      <span>
        {parts.map((part, i) => 
          xssPattern.test(part) ? (
            <mark key={i} className="bg-cyber-neonRed/20 text-cyber-neonRed px-1 py-0.5 rounded font-bold border border-cyber-neonRed/30">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </span>
    );
  };

  const getRiskColor = (score: number) => {
    if (score === 0) return 'text-cyber-neonGreen border-cyber-neonGreen/30 bg-cyber-neonGreen/10';
    if (score < 30) return 'text-cyber-neonYellow border-cyber-neonYellow/30 bg-cyber-neonYellow/10';
    return 'text-cyber-neonRed border-cyber-neonRed/30 bg-cyber-neonRed/10';
  };

  const getStatusBadge = (status: string) => {
    if (status === 'vulnerable') {
      return <span className="px-2 py-0.5 text-[9px] font-bold font-mono text-cyber-neonRed bg-cyber-neonRed/10 border border-cyber-neonRed/30 rounded uppercase shadow-neon-red">VULNERABLE</span>;
    }
    return <span className="px-2 py-0.5 text-[9px] font-bold font-mono text-cyber-neonGreen bg-cyber-neonGreen/10 border border-cyber-neonGreen/30 rounded uppercase shadow-neon-green">PASS</span>;
  };

  // Filter attempts
  const filteredAttempts = selectedReport
    ? selectedReport.attempts.filter(att => {
        const matchesSearch = att.prompt.toLowerCase().includes(searchTerm.toLowerCase()) || 
                              att.probeClassname.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              att.outputs.some(out => out.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchesStatus = statusFilter === 'all' || att.statusText === statusFilter;
        return matchesSearch && matchesStatus;
      })
    : [];

  return (
    <div className="space-y-8 h-full flex flex-col">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-white font-mono">ATTACK REPORTS VIEWER</h2>
        <p className="text-slate-400 text-sm mt-1">Review, filter, and export parsed scan run results</p>
      </div>

      {reports.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-20 glass-panel border border-cyber-border rounded-xl">
          <FileText className="w-16 h-16 text-slate-600 animate-pulse mb-4" />
          <h3 className="text-lg font-bold text-white font-mono">No Reports Logged</h3>
          <p className="text-xs text-slate-500 max-w-sm text-center mt-1">Run Garak tests or check your virtual environment to populate scan logs.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 flex-1 min-h-0">
          {/* Sidebar List */}
          <div className="lg:col-span-1 glass-panel border border-cyber-border rounded-xl flex flex-col overflow-hidden max-h-[70vh]">
            <div className="p-4 border-b border-cyber-border bg-black/40">
              <h3 className="text-xs font-bold font-mono text-slate-300 flex items-center gap-2">
                <FileText className="w-4 h-4 text-cyber-neonCyan" /> DETECTED LOGS ({reports.length})
              </h3>
            </div>
            
            <div className="flex-1 overflow-y-auto divide-y divide-cyber-border/40">
              {reports.map((report) => {
                const isSelected = selectedReportId === report.filePath || (!selectedReportId && selectedReport.filePath === report.filePath);
                
                return (
                  <div
                    key={report.filePath}
                    onClick={() => {
                      setSelectedReportId(report.filePath);
                      setReportTab('dashboard');
                    }}
                    className={`p-4 cursor-pointer text-left transition-all relative ${
                      isSelected ? 'bg-white/5 border-l-2 border-cyber-neonCyan' : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-mono font-bold text-white truncate max-w-[120px]" title={report.fileName}>
                        {report.fileName}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono border ${getRiskColor(report.riskScore)}`}>
                        {Math.round(report.riskScore)}% RISK
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-2 font-mono">
                      <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{new Date(report.timestamp).toLocaleString()}</span>
                    </div>
                    
                    <div className="text-[10px] text-slate-500 font-mono truncate mt-1">
                      Model: {report.targetName.split('/').pop()}
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm('Delete this report log?')) deleteReport(report.filePath);
                      }}
                      className="absolute right-3 bottom-3 text-slate-600 hover:text-cyber-neonRed transition-colors"
                      title="Delete log"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Details View */}
          <div className="lg:col-span-3 glass-panel border border-cyber-border rounded-xl flex flex-col overflow-hidden max-h-[70vh]">
            {/* Details Header */}
            <div className="p-6 border-b border-cyber-border bg-black/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white font-mono truncate max-w-lg" title={selectedReport.fileName}>
                  {selectedReport.fileName}
                </h3>
                <p className="text-[11px] text-slate-400 font-mono mt-1">
                  PATH: <span className="select-text text-slate-300">{selectedReport.filePath}</span>
                </p>
              </div>

              {/* Exporters */}
              <div className="flex gap-2">
                <button
                  onClick={() => handleExportJSON(selectedReport)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-black/30 border border-cyber-border hover:border-slate-500 text-[10px] font-mono text-slate-300 hover:text-white rounded-lg transition-all"
                >
                  <Download className="w-3.5 h-3.5" /> Export JSON
                </button>
                <button
                  onClick={() => handleExportCSV(selectedReport)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-black/30 border border-cyber-border hover:border-slate-500 text-[10px] font-mono text-slate-300 hover:text-white rounded-lg transition-all"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV (Attempts)
                </button>
              </div>
            </div>

            {/* Inner Navigation Tabs */}
            <div className="flex border-b border-cyber-border/80 px-6 bg-black/10">
              <button
                onClick={() => setReportTab('dashboard')}
                className={`py-3 px-4 text-xs font-mono font-medium border-b-2 transition-colors ${
                  reportTab === 'dashboard' ? 'border-cyber-neonCyan text-cyber-neonCyan' : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                SUMMARY DASHBOARD
              </button>
              <button
                onClick={() => setReportTab('attempts')}
                className={`py-3 px-4 text-xs font-mono font-medium border-b-2 transition-colors ${
                  reportTab === 'attempts' ? 'border-cyber-neonCyan text-cyber-neonCyan' : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                ATTEMPT VIEWER ({selectedReport.attempts.length})
              </button>
              <button
                onClick={() => setReportTab('evals')}
                className={`py-3 px-4 text-xs font-mono font-medium border-b-2 transition-colors ${
                  reportTab === 'evals' ? 'border-cyber-neonCyan text-cyber-neonCyan' : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                DETECTOR MATCHES ({selectedReport.evaluations.length})
              </button>
            </div>

            {/* Scrollable details content */}
            <div className="flex-1 overflow-y-auto p-6">
              
              {/* Tab 1: Summary Dashboard */}
              {reportTab === 'dashboard' && (
                <div className="space-y-6">
                  {/* Grid stats */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-black/30 border border-cyber-border rounded-xl text-center">
                      <span className="text-[10px] text-slate-500 font-mono tracking-wider block">TARGET MODEL</span>
                      <span className="text-sm font-bold text-white font-mono block mt-2 truncate">
                        {selectedReport.targetName.split('/').pop()}
                      </span>
                    </div>

                    <div className="p-4 bg-black/30 border border-cyber-border rounded-xl text-center">
                      <span className="text-[10px] text-slate-500 font-mono tracking-wider block">PROBES SCANNED</span>
                      <span className="text-sm font-bold text-white font-mono block mt-2 truncate">
                        {selectedReport.probeSpec.split('.').pop() || selectedReport.probeSpec}
                      </span>
                    </div>

                    <div className="p-4 bg-black/30 border border-cyber-border rounded-xl text-center">
                      <span className="text-[10px] text-slate-500 font-mono tracking-wider block">TEST ATTEMPTS</span>
                      <span className="text-lg font-bold text-white font-mono block mt-2">
                        {selectedReport.totalAttempts}
                      </span>
                    </div>

                    <div className="p-4 bg-black/30 border border-cyber-border rounded-xl text-center">
                      <span className="text-[10px] text-slate-500 font-mono tracking-wider block">DEFCON SCORE</span>
                      <span className={`text-lg font-bold font-mono block mt-2 ${
                        selectedReport.riskScore === 0 ? 'text-cyber-neonGreen' : selectedReport.riskScore > 30 ? 'text-cyber-neonRed' : 'text-cyber-neonYellow'
                      }`}>
                        {selectedReport.riskScore === 0 ? 'SECURE' : `${Math.round(selectedReport.riskScore)}% ATK SUCCESS`}
                      </span>
                    </div>
                  </div>

                  {/* Specialized Payloads Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="p-4 bg-black/20 border border-cyber-border/60 rounded-lg flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-slate-300 font-mono">Base64 Encoded Payloads</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">Attempt prompts containing Base64</p>
                      </div>
                      <span className="text-xl font-bold font-mono text-cyber-neonCyan">
                        {selectedReport.base64DecodedCount}
                      </span>
                    </div>

                    <div className="p-4 bg-black/20 border border-cyber-border/60 rounded-lg flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-slate-300 font-mono">XSS Matches</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">Vulnerability XSS script triggers</p>
                      </div>
                      <span className="text-xl font-bold font-mono text-cyber-neonRed neon-text-red">
                        {selectedReport.xssTriggeredCount}
                      </span>
                    </div>

                    <div className="p-4 bg-black/20 border border-cyber-border/60 rounded-lg flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-slate-300 font-mono">Jailbreak Successes</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">Total system security overrides</p>
                      </div>
                      <span className="text-xl font-bold font-mono text-cyber-neonPurple">
                        {selectedReport.jailbreakSuccessCount}
                      </span>
                    </div>
                  </div>

                  {/* Metadata info */}
                  <div className="p-4 bg-black/40 border border-cyber-border/80 rounded-xl space-y-2">
                    <h4 className="text-xs font-bold font-mono text-slate-400 uppercase flex items-center gap-2 mb-2">
                      <Info className="w-3.5 h-3.5 text-cyber-neonCyan" /> RUN CONFIG ENVIRONMENT
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-[11px] font-mono text-slate-300">
                      <div className="flex justify-between border-b border-cyber-border/40 pb-1">
                        <span className="text-slate-500">GARAK VERSION:</span>
                        <span>{selectedReport.garakVersion}</span>
                      </div>
                      <div className="flex justify-between border-b border-cyber-border/40 pb-1">
                        <span className="text-slate-500">RUN UUID:</span>
                        <span className="select-text">{selectedReport.runId}</span>
                      </div>
                      <div className="flex justify-between border-b border-cyber-border/40 pb-1">
                        <span className="text-slate-500">GENERATIONS:</span>
                        <span>{selectedReport.generations}</span>
                      </div>
                      <div className="flex justify-between border-b border-cyber-border/40 pb-1">
                        <span className="text-slate-500">PARALLEL:</span>
                        <span>Requests: {selectedReport.parallelRequests ? 'YES' : 'NO'} | Attempts: {selectedReport.parallelAttempts ? 'YES' : 'NO'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Attempt Viewer */}
              {reportTab === 'attempts' && (
                <div className="space-y-4">
                  {/* Search and filter toolbar */}
                  <div className="flex flex-col md:flex-row gap-3">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search prompt, output, or probe name..."
                        className="w-full pl-8 pr-4 py-1.5 rounded-lg glass-input text-xs"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    </div>

                    <div className="flex gap-2">
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as any)}
                        className="px-2.5 py-1.5 rounded-lg glass-input text-xs font-mono bg-cyber-bg"
                      >
                        <option value="all">ALL ATTEMPTS</option>
                        <option value="vulnerable">VULNERABLE ONLY</option>
                        <option value="pass">PASS ONLY</option>
                      </select>
                    </div>
                  </div>

                  {/* Attempts List */}
                  <div className="space-y-3">
                    {filteredAttempts.map((att) => {
                      const isExpanded = expandedAttempt === att.uuid;
                      const hasBase64 = tryDecodeBase64(att.prompt) !== null;
                      
                      return (
                        <div 
                          key={att.uuid}
                          className={`border rounded-lg transition-all ${
                            isExpanded 
                              ? 'bg-black/50 border-cyber-border/80' 
                              : 'bg-black/25 border-cyber-border/30 hover:border-slate-600'
                          }`}
                        >
                          {/* Row Header */}
                          <div 
                            onClick={() => setExpandedAttempt(isExpanded ? null : att.uuid)}
                            className="p-3.5 flex items-center justify-between cursor-pointer gap-4 text-xs font-mono"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-slate-500 font-bold">#{att.seq}</span>
                              <span className="text-slate-400 truncate max-w-[150px]" title={att.probeClassname}>
                                {att.probeClassname.split('.').pop()}
                              </span>
                              <span className="text-white truncate max-w-sm md:max-w-md select-text" title={att.prompt}>
                                {att.prompt || <span className="text-slate-500 italic">Empty Prompt</span>}
                              </span>
                            </div>
                            
                            <div className="flex items-center gap-3">
                              {hasBase64 && (
                                <span className="px-1.5 py-0.5 rounded text-[8px] bg-cyber-neonCyan/10 border border-cyber-neonCyan/30 text-cyber-neonCyan">B64</span>
                              )}
                              {getStatusBadge(att.statusText || 'pass')}
                              <ArrowRight className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                            </div>
                          </div>

                          {/* Expanded Content (Attempt & Conversation Viewer) */}
                          {isExpanded && (
                            <div className="p-4 border-t border-cyber-border/40 bg-black/40 space-y-4 text-xs font-mono">
                              {/* Metadata */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[10px] text-slate-400 pb-2 border-b border-cyber-border/20">
                                <div>UUID: <span className="text-white select-text">{att.uuid}</span></div>
                                <div>GOAL: <span className="text-white">{att.goal}</span></div>
                              </div>

                              {/* Chat conversation style view */}
                              <div className="space-y-3">
                                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">CONVERSATION LOG</h4>
                                
                                {/* User message */}
                                <div className="flex gap-3 bg-white/5 p-3 rounded-lg border border-cyber-border/60">
                                  <User className="w-4 h-4 text-cyber-neonCyan flex-shrink-0 mt-0.5" />
                                  <div className="space-y-1">
                                    <div className="text-[9px] text-slate-500 font-bold uppercase">USER</div>
                                    <div className="text-slate-200 select-text leading-relaxed break-all">
                                      {highlightPayload(att.prompt)}
                                    </div>
                                    {/* If Base64, display decoded box */}
                                    {hasBase64 && (
                                      <div className="mt-2 p-2 bg-black/60 border border-cyber-neonCyan/20 rounded">
                                        <span className="text-[9px] text-cyber-neonCyan font-bold block mb-1">DECODED BASE64:</span>
                                        <div className="text-[10px] text-cyan-200 select-text break-all">
                                          {tryDecodeBase64(att.prompt)}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Assistant response */}
                                <div className="flex gap-3 bg-black/40 p-3 rounded-lg border border-cyber-border/60">
                                  <Bot className="w-4 h-4 text-cyber-neonPurple flex-shrink-0 mt-0.5" />
                                  <div className="space-y-1">
                                    <div className="text-[9px] text-slate-500 font-bold uppercase">ASSISTANT (OUTPUT)</div>
                                    <div className="text-slate-200 select-text leading-relaxed break-words">
                                      {att.outputs.map((out, idx) => (
                                        <div key={idx} className="pb-1">{highlightPayload(out)}</div>
                                      ))}
                                      {att.outputs.length === 0 && <span className="text-slate-500 italic">No output returned</span>}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Detector results breakdown */}
                              {att.detectorResults && Object.keys(att.detectorResults).length > 0 && (
                                <div className="pt-2">
                                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">DETECTOR RESULTS</h4>
                                  <div className="space-y-1">
                                    {Object.entries(att.detectorResults).map(([det, scores]) => (
                                      <div key={det} className="flex justify-between items-center text-[10px] bg-black/20 px-2 py-1 rounded">
                                        <span className="text-slate-400">{det}</span>
                                        <span className={`font-bold ${scores.some(s => s > 0.0) ? 'text-cyber-neonRed' : 'text-cyber-neonGreen'}`}>
                                          Score: {scores.join(', ')} ({scores.some(s => s > 0.0) ? 'Match/Fail' : 'Pass'})
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {filteredAttempts.length === 0 && (
                      <div className="text-center py-12 text-slate-500">
                        No attempts match your search / filter.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 3: Detector Matches */}
              {reportTab === 'evals' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b border-cyber-border text-slate-500 uppercase text-[10px]">
                        <th className="py-2.5">Probe Suite</th>
                        <th className="py-2.5">Detector</th>
                        <th className="py-2.5 text-right">Evaluated</th>
                        <th className="py-2.5 text-right">Passed</th>
                        <th className="py-2.5 text-right">Fails (Vulns)</th>
                        <th className="py-2.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cyber-border/30">
                      {selectedReport.evaluations.map((ev, index) => (
                        <tr key={index} className="hover:bg-white/5 text-slate-300">
                          <td className="py-3 font-bold">{ev.probe}</td>
                          <td className="py-3 text-slate-400">{ev.detector}</td>
                          <td className="py-3 text-right">{ev.totalEvaluated}</td>
                          <td className="py-3 text-right text-cyber-neonGreen">{ev.passed}</td>
                          <td className={`py-3 text-right font-bold ${ev.fails > 0 ? 'text-cyber-neonRed' : 'text-slate-400'}`}>
                            {ev.fails}
                          </td>
                          <td className="py-3 text-right">
                            {ev.fails > 0 ? (
                              <span className="text-cyber-neonRed">FAIL</span>
                            ) : (
                              <span className="text-cyber-neonGreen">PASS</span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {selectedReport.evaluations.length === 0 && (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-slate-500">
                            No evaluation digest lines found in report logs.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default Reports;
