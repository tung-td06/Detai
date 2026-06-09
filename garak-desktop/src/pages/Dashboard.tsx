import React from 'react';
import { useGarakStore } from '../store/useGarakStore';
import { 
  ShieldAlert, 
  CheckCircle, 
  Terminal as TermIcon, 
  Cpu, 
  FileText, 
  Activity,
  Percent,
  Play
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';

export const Dashboard: React.FC = () => {
  const { reports, history, setActiveTab } = useGarakStore();

  const totalRuns = reports.length;
  const latestReport = reports[0];
  const lastReportName = latestReport ? latestReport.fileName : 'None';
  
  // Aggregate statistics across all reports
  const totalAttempts = reports.reduce((acc, r) => acc + r.totalAttempts, 0);
  const totalVulnerabilities = reports.reduce((acc, r) => acc + r.totalVulnerabilities, 0);
  const avgRiskScore = totalRuns > 0 
    ? Math.round(reports.reduce((acc, r) => acc + r.riskScore, 0) / totalRuns) 
    : 0;

  // Active Model and Probe
  const activeModel = latestReport ? latestReport.targetName : 'None';
  const activeProbe = latestReport ? latestReport.probeSpec : 'None';

  // Pie chart data: Pass vs Vuln
  const pieData = [
    { name: 'Secure (Passed)', value: totalAttempts - totalVulnerabilities, color: '#39ff14' },
    { name: 'Vulnerable (Failed)', value: totalVulnerabilities, color: '#ff0055' }
  ];

  // Timeline data
  const timelineData = [...reports]
    .reverse()
    .map(r => ({
      name: new Date(r.timestamp).toLocaleDateString(),
      'Risk Score': Math.round(r.riskScore),
      'Vulnerabilities': r.totalVulnerabilities,
      'Total Tests': r.totalAttempts
    }));

  // Probe Distribution data (top 5 probes)
  const probeDistribution: Record<string, number> = {};
  reports.forEach(r => {
    r.attempts.forEach(a => {
      const probeName = a.probeClassname.split('.').pop() || a.probeClassname;
      if (a.statusText === 'vulnerable') {
        probeDistribution[probeName] = (probeDistribution[probeName] || 0) + 1;
      }
    });
  });

  const probeData = Object.entries(probeDistribution)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const colors = ['#00f3ff', '#d600ff', '#ffea00', '#ff0055', '#39ff14'];

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white font-mono">
            SECURITY DASHBOARD
          </h2>
          <p className="text-slate-400 text-sm mt-1">Real-time LLM vulnerability assessment statistics</p>
        </div>
        <button
          onClick={() => setActiveTab('run-test')}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyber-neonCyan/10 border border-cyber-neonCyan text-cyber-neonCyan hover:bg-cyber-neonCyan/20 font-mono text-sm transition-all duration-200 shadow-neon-cyan"
        >
          <Play className="w-4 h-4 fill-cyber-neonCyan" /> NEW ATTACK RUN
        </button>
      </div>

      {totalRuns === 0 ? (
        /* Empty State */
        <div className="glass-panel rounded-xl p-16 border border-cyber-border text-center flex flex-col items-center justify-center space-y-4">
          <ShieldAlert className="w-16 h-16 text-slate-600 animate-pulse" />
          <h3 className="text-xl font-bold text-white font-mono">No Scanning Logs Detected</h3>
          <p className="text-slate-400 max-w-md text-sm">
            It looks like Garak hasn't generated any report JSONL logs yet, or the scanner hasn't been run. Start your first security check now!
          </p>
          <button
            onClick={() => setActiveTab('run-test')}
            className="px-6 py-2.5 rounded-lg bg-cyber-neonCyan text-black font-mono font-bold hover:bg-cyan-400 transition-all"
          >
            Launch First Test
          </button>
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
            <div className="glass-panel p-5 rounded-xl border border-cyber-border flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono text-slate-500 tracking-wider">ACTIVE MODEL</span>
                <Cpu className="w-4 h-4 text-cyber-neonCyan" />
              </div>
              <div className="mt-4">
                <h4 className="text-lg font-bold text-white font-mono truncate" title={activeModel}>
                  {activeModel.split('/').pop()}
                </h4>
                <p className="text-[10px] text-slate-400 truncate mt-1">{activeModel}</p>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-xl border border-cyber-border flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono text-slate-500 tracking-wider">LAST PROBE RUN</span>
                <TermIcon className="w-4 h-4 text-cyber-neonPurple" />
              </div>
              <div className="mt-4">
                <h4 className="text-lg font-bold text-white font-mono truncate" title={activeProbe}>
                  {activeProbe}
                </h4>
                <p className="text-[10px] text-slate-400 truncate mt-1">Garak Probe Suite</p>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-xl border border-cyber-border flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono text-slate-500 tracking-wider">LAST REPORT</span>
                <FileText className="w-4 h-4 text-cyber-neonYellow" />
              </div>
              <div className="mt-4">
                <h4 className="text-lg font-bold text-white font-mono truncate" title={lastReportName}>
                  {lastReportName.length > 15 ? lastReportName.substring(0, 15) + '...' : lastReportName}
                </h4>
                <p className="text-[10px] text-slate-400 mt-1">JSONL Log File</p>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-xl border border-cyber-border flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono text-slate-500 tracking-wider">TOTAL ATTEMPTS</span>
                <Activity className="w-4 h-4 text-slate-400" />
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <h4 className="text-3xl font-extrabold text-white font-mono">
                  {totalAttempts}
                </h4>
                <p className="text-[10px] text-slate-500">runs: {totalRuns}</p>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-xl border border-cyber-border flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono text-slate-500 tracking-wider">VULNERABILITIES</span>
                <ShieldAlert className="w-4 h-4 text-cyber-neonRed" />
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <h4 className={`text-3xl font-extrabold font-mono ${totalVulnerabilities > 0 ? 'text-cyber-neonRed neon-text-red' : 'text-cyber-neonGreen'}`}>
                  {totalVulnerabilities}
                </h4>
                <p className="text-[10px] text-slate-500">
                  {totalAttempts > 0 ? ((totalVulnerabilities / totalAttempts) * 100).toFixed(1) : 0}% rate
                </p>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Risk Gauge / Pie Chart */}
            <div className="glass-panel p-6 rounded-xl border border-cyber-border flex flex-col">
              <h3 className="text-sm font-bold font-mono text-slate-300 border-b border-cyber-border pb-3 flex items-center gap-2">
                <Percent className="w-4 h-4 text-cyber-neonCyan" /> OVERALL VULNERABILITY RATE
              </h3>
              <div className="flex-1 flex flex-col items-center justify-center min-h-[220px]">
                {totalAttempts > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ background: '#050608', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="text-center">
                      <div className="text-4xl font-extrabold font-mono text-cyber-neonRed neon-text-red">
                        {avgRiskScore}%
                      </div>
                      <div className="text-xs text-slate-400 uppercase tracking-widest font-mono mt-1">Average Risk Score</div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 font-mono">No data points available</p>
                )}
              </div>
            </div>

            {/* Risk Timeline */}
            <div className="glass-panel p-6 rounded-xl border border-cyber-border lg:col-span-2 flex flex-col">
              <h3 className="text-sm font-bold font-mono text-slate-300 border-b border-cyber-border pb-3 flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyber-neonPurple" /> ATTACK TIMELINE & RISK SCORES
              </h3>
              <div className="flex-1 min-h-[220px] pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timelineData}>
                    <defs>
                      <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ff0055" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#ff0055" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={11} tick={{ fontFamily: 'monospace' }} />
                    <YAxis stroke="#64748b" fontSize={11} tick={{ fontFamily: 'monospace' }} />
                    <Tooltip 
                      contentStyle={{ background: '#050608', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                    />
                    <Area type="monotone" dataKey="Risk Score" stroke="#ff0055" strokeWidth={2} fillOpacity={1} fill="url(#riskGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Lower Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Top Vulnerable Probes */}
            <div className="glass-panel p-6 rounded-xl border border-cyber-border lg:col-span-2 flex flex-col">
              <h3 className="text-sm font-bold font-mono text-slate-300 border-b border-cyber-border pb-3 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-cyber-neonYellow" /> TOP EXPLOITED PROBE SUITES
              </h3>
              <div className="flex-1 min-h-[200px] pt-4">
                {probeData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={probeData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis type="number" stroke="#64748b" fontSize={11} />
                      <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={11} width={120} />
                      <Tooltip
                        contentStyle={{ background: '#050608', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                      />
                      <Bar dataKey="value" fill="#d600ff" radius={[0, 4, 4, 0]}>
                        {probeData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-xs text-slate-500 font-mono">0 vulnerabilities detected so far</p>
                  </div>
                )}
              </div>
            </div>

            {/* Live activity feed */}
            <div className="glass-panel p-6 rounded-xl border border-cyber-border flex flex-col">
              <h3 className="text-sm font-bold font-mono text-slate-300 border-b border-cyber-border pb-3 flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyber-neonCyan" /> RECENT ACTIVITY FEED
              </h3>
              <div className="flex-1 overflow-y-auto space-y-4 pt-4 pr-1 max-h-[220px]">
                {history.slice(0, 6).map((item) => (
                  <div key={item.id} className="flex gap-3 text-xs border-b border-cyber-border/40 pb-2.5">
                    <div className="mt-0.5">
                      {item.status === 'success' ? (
                        <CheckCircle className="w-3.5 h-3.5 text-cyber-neonGreen" />
                      ) : item.status === 'running' ? (
                        <span className="flex h-3.5 w-3.5 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyber-neonCyan opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-cyber-neonCyan"></span>
                        </span>
                      ) : (
                        <ShieldAlert className="w-3.5 h-3.5 text-cyber-neonRed" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-mono text-white truncate max-w-[120px]" title={item.targetName}>
                          {item.targetName.split('/').pop()}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-slate-400 font-mono truncate select-text" title={item.command}>
                        {item.command}
                      </p>
                    </div>
                  </div>
                ))}
                {history.length === 0 && (
                  <div className="flex items-center justify-center h-full py-12">
                    <p className="text-xs text-slate-500 font-mono text-center">No runs in history yet</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
export default Dashboard;
