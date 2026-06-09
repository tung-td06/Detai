import React, { useEffect, useRef } from 'react';
import { useGarakStore } from '../store/useGarakStore';
import { Square, Trash2, Copy, Terminal as TermIcon, ShieldAlert } from 'lucide-react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

export const LiveTerminal: React.FC = () => {
  const { 
    terminalOutput, 
    clearTerminal, 
    isScanning, 
    stopScan,
    terminalFontSize
  } = useGarakStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  // Synchronize store logs with the terminal screen
  useEffect(() => {
    if (!xtermRef.current) {
      // Create xterm terminal instance
      const term = new Terminal({
        cursorBlink: true,
        fontSize: terminalFontSize,
        fontFamily: 'Fira Code, Courier New, Courier, monospace',
        theme: {
          background: '#050608',
          foreground: '#00f3ff',
          cursor: '#00f3ff',
          selectionBackground: 'rgba(0, 243, 255, 0.3)',
          black: '#000000',
          red: '#ff0055',
          green: '#39ff14',
          yellow: '#ffea00',
          blue: '#0022ff',
          magenta: '#d600ff',
          cyan: '#00f3ff',
          white: '#ffffff',
        },
        convertEol: true
      });

      const fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      
      if (containerRef.current) {
        term.open(containerRef.current);
        fitAddon.fit();
      }

      xtermRef.current = term;
      fitAddonRef.current = fitAddon;
      
      // Load current output
      term.write(terminalOutput);
    }
    
    // Resize listener
    const handleResize = () => {
      fitAddonRef.current?.fit();
    };
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      if (xtermRef.current) {
        xtermRef.current.dispose();
        xtermRef.current = null;
      }
    };
  }, [terminalFontSize]);

  // Handle incoming data streams to write directly to the xterm terminal screen
  useEffect(() => {
    const electron = (window as any).electron;
    if (!electron) return;

    const unsubscribeData = electron.onTerminalData((data: string) => {
      if (xtermRef.current) {
        xtermRef.current.write(data);
      }
    });

    const unsubscribeExit = electron.onTerminalExit((code: number) => {
      const exitMsg = `\r\n\x1b[36m> Process exited with code ${code}\x1b[0m\r\n`;
      if (xtermRef.current) {
        xtermRef.current.write(exitMsg);
      }
    });

    return () => {
      unsubscribeData();
      unsubscribeExit();
    };
  }, []);

  const handleCopyLogs = () => {
    // Strip ANSI colors before copying
    const cleanLogs = terminalOutput.replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, '');
    navigator.clipboard.writeText(cleanLogs);
    alert('Logs copied to clipboard!');
  };

  const handleClearLogs = () => {
    clearTerminal();
    if (xtermRef.current) {
      xtermRef.current.clear();
      // Write prompt character
      xtermRef.current.write('\x1b[36mgarak-shield:~$\x1b[0m ');
    }
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white font-mono">LIVE TERMINAL MONITOR</h2>
          <p className="text-slate-400 text-sm mt-1">Real-time output stream of vulnerability scanning attacks</p>
        </div>
        
        {/* Terminal Status indicator */}
        {isScanning ? (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyber-neonRed/10 border border-cyber-neonRed/20 text-cyber-neonRed animate-pulse-cyan">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyber-neonRed opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyber-neonRed"></span>
            </span>
            <span className="text-xs font-mono font-bold">ATTACK ACTIVE</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/40 border border-cyber-border text-slate-500">
            <span className="h-2 w-2 rounded-full bg-slate-600"></span>
            <span className="text-xs font-mono">SCANNER INACTIVE</span>
          </div>
        )}
      </div>

      {/* Terminal Container */}
      <div className="flex-1 flex flex-col min-h-0 bg-[#050608] border border-cyber-border rounded-xl overflow-hidden shadow-2xl relative">
        {/* Toolbar controls */}
        <div className="flex items-center justify-between p-3.5 bg-black/80 border-b border-cyber-border/80">
          <div className="flex items-center gap-2">
            <TermIcon className="w-4 h-4 text-cyber-neonCyan" />
            <span className="text-xs font-mono font-bold text-slate-300">stdout // stderr</span>
          </div>

          <div className="flex gap-2">
            {isScanning && (
              <button
                onClick={stopScan}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-cyber-neonRed text-white text-[10px] font-mono font-bold rounded-lg hover:bg-red-600 transition-colors"
                title="Stop Attack"
              >
                <Square className="w-3.5 h-3.5 fill-white" /> STOP
              </button>
            )}

            <button
              onClick={handleCopyLogs}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-black/40 border border-cyber-border hover:border-slate-500 text-[10px] font-mono text-slate-300 hover:text-white rounded-lg transition-all"
              title="Copy screen content"
            >
              <Copy className="w-3.5 h-3.5" /> COPY LOGS
            </button>

            <button
              onClick={handleClearLogs}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-black/40 border border-cyber-border hover:border-slate-500 text-[10px] font-mono text-slate-300 hover:text-white rounded-lg transition-all"
              title="Clear screen buffer"
            >
              <Trash2 className="w-3.5 h-3.5" /> CLEAR
            </button>
          </div>
        </div>

        {/* Real DOM terminal container */}
        <div ref={containerRef} className="flex-1 min-h-0 select-text overflow-hidden" />
      </div>

      {/* Footer warning */}
      <div className="p-4 bg-black/30 border border-cyber-border/80 rounded-xl flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-cyber-neonCyan flex-shrink-0 mt-0.5" />
        <div className="text-[11px] font-mono text-slate-400 leading-relaxed">
          <span className="font-bold text-white uppercase">ATTENTION:</span> Garak runs multiple probe payloads against target endpoints. This process can take several minutes depending on parallel requests settings, rate-limiting, and network latency. Check target logs if there is a timeout.
        </div>
      </div>
    </div>
  );
};
export default LiveTerminal;
