"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const electronAPI = {
    runCommand: (command, customVenv) => electron_1.ipcRenderer.invoke('run-command', { command, customVenv }),
    killCommand: () => electron_1.ipcRenderer.invoke('kill-command'),
    onTerminalData: (callback) => {
        const subscription = (_event, data) => callback(data);
        electron_1.ipcRenderer.on('terminal-data', subscription);
        return () => {
            electron_1.ipcRenderer.removeListener('terminal-data', subscription);
        };
    },
    onTerminalExit: (callback) => {
        const subscription = (_event, exitCode) => callback(exitCode);
        electron_1.ipcRenderer.on('terminal-exit', subscription);
        return () => {
            electron_1.ipcRenderer.removeListener('terminal-exit', subscription);
        };
    },
    saveConfig: (config) => electron_1.ipcRenderer.invoke('save-config', config),
    loadConfig: () => electron_1.ipcRenderer.invoke('load-config'),
    saveHistory: (history) => electron_1.ipcRenderer.invoke('save-history', history),
    loadHistory: () => electron_1.ipcRenderer.invoke('load-history'),
    listReports: () => electron_1.ipcRenderer.invoke('list-reports'),
    readReport: (filePath) => electron_1.ipcRenderer.invoke('read-report', filePath),
    deleteReport: (filePath) => electron_1.ipcRenderer.invoke('delete-report', filePath),
    checkEnvironment: (customVenv) => electron_1.ipcRenderer.invoke('check-environment', { customVenv }),
    testApiConnection: (apiBase, apiKey) => electron_1.ipcRenderer.invoke('test-api-connection', { apiBase, apiKey })
};
electron_1.contextBridge.exposeInMainWorld('electron', electronAPI);
