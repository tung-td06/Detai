import { contextBridge, ipcRenderer } from 'electron';

export interface ElectronAPI {
  runCommand: (command: string, customVenv?: string) => Promise<boolean>;
  killCommand: () => Promise<boolean>;
  onTerminalData: (callback: (data: string) => void) => () => void;
  onTerminalExit: (callback: (exitCode: number) => void) => () => void;
  
  saveConfig: (config: any) => Promise<boolean>;
  loadConfig: () => Promise<any>;
  
  saveHistory: (history: any[]) => Promise<boolean>;
  loadHistory: () => Promise<any[]>;
  
  listReports: () => Promise<string[]>;
  readReport: (filePath: string) => Promise<string>;
  deleteReport: (filePath: string) => Promise<boolean>;
  
  checkEnvironment: (customVenv?: string) => Promise<{
    pythonInstalled: boolean;
    garakInstalled: boolean;
    venvExists: boolean;
    venvPath: string;
  }>;
  
  testApiConnection: (apiBase: string, apiKey: string) => Promise<{ success: boolean; message: string }>;
}

const electronAPI: ElectronAPI = {
  runCommand: (command, customVenv) => ipcRenderer.invoke('run-command', { command, customVenv }),
  killCommand: () => ipcRenderer.invoke('kill-command'),
  onTerminalData: (callback) => {
    const subscription = (_event: any, data: string) => callback(data);
    ipcRenderer.on('terminal-data', subscription);
    return () => {
      ipcRenderer.removeListener('terminal-data', subscription);
    };
  },
  onTerminalExit: (callback) => {
    const subscription = (_event: any, exitCode: number) => callback(exitCode);
    ipcRenderer.on('terminal-exit', subscription);
    return () => {
      ipcRenderer.removeListener('terminal-exit', subscription);
    };
  },
  
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),
  loadConfig: () => ipcRenderer.invoke('load-config'),
  
  saveHistory: (history) => ipcRenderer.invoke('save-history', history),
  loadHistory: () => ipcRenderer.invoke('load-history'),
  
  listReports: () => ipcRenderer.invoke('list-reports'),
  readReport: (filePath) => ipcRenderer.invoke('read-report', filePath),
  deleteReport: (filePath) => ipcRenderer.invoke('delete-report', filePath),
  
  checkEnvironment: (customVenv) => ipcRenderer.invoke('check-environment', { customVenv }),
  
  testApiConnection: (apiBase, apiKey) => ipcRenderer.invoke('test-api-connection', { apiBase, apiKey })
};

contextBridge.exposeInMainWorld('electron', electronAPI);
