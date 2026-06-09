"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const child_process_1 = require("child_process");
let mainWindow = null;
let activeProcess = null;
// Helper to translate WSL path to Windows UNC path when running on Windows
function toLocalPath(filePath) {
    if (process.platform !== 'win32')
        return filePath;
    let p = filePath;
    // Resolve home alias
    if (p.startsWith('~/')) {
        p = '/home/lenovo/' + p.slice(2);
    }
    if (p.startsWith('/home/')) {
        return '\\\\wsl.localhost\\Ubuntu' + p.replace(/\//g, '\\');
    }
    return p;
}
// Helper to expand tilde to home path for WSL commands
function toWslPath(filePath) {
    let p = filePath;
    if (p.startsWith('~/')) {
        p = '/home/lenovo/' + p.slice(2);
    }
    return p;
}
function createWindow() {
    mainWindow = new electron_1.BrowserWindow({
        width: 1280,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        },
        backgroundColor: '#0a0b10',
        title: 'Garak AI Security Testing',
    });
    // In development, load the Vite dev server
    const isDev = !electron_1.app.isPackaged;
    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    }
    else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}
// Disable system keyring prompt on Linux/WSL environments to avoid "Choose password for new keyring" dialogs
if (process.platform === 'linux') {
    electron_1.app.commandLine.appendSwitch('password-store', 'basic');
    electron_1.app.commandLine.appendSwitch('use-mock-keyring');
}
electron_1.app.whenReady().then(() => {
    createWindow();
    electron_1.app.on('activate', () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0)
            createWindow();
    });
});
electron_1.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        electron_1.app.quit();
    }
});
// Clean up processes on exit
electron_1.app.on('will-quit', () => {
    if (activeProcess) {
        activeProcess.kill('SIGINT');
    }
});
// IPC Handler - Run Command
electron_1.ipcMain.handle('run-command', async (event, { command, customVenv }) => {
    if (activeProcess) {
        return false; // Process already running
    }
    const venvPath = customVenv || '~/garak-test/garak/venv';
    const wslVenv = toWslPath(venvPath);
    const wslGarakDir = '/home/lenovo/garak-test/garak';
    // Xây dựng lệnh đầy đủ: active venv -> cd dir -> chạy command
    const fullCommand = `source ${wslVenv}/bin/activate && cd ${wslGarakDir} && ${command}`;
    let spawnCmd = 'bash';
    let spawnArgs = ['-c', fullCommand];
    if (process.platform === 'win32') {
        spawnCmd = 'wsl.exe';
        spawnArgs = ['bash', '-c', fullCommand];
    }
    try {
        activeProcess = (0, child_process_1.spawn)(spawnCmd, spawnArgs, {
            env: { ...process.env },
            shell: false // Tắt shell: true trên Windows để tránh cmd.exe làm hỏng dấu ngoặc kép chứa API keys
        });
        activeProcess.stdout?.on('data', (data) => {
            mainWindow?.webContents.send('terminal-data', data.toString());
        });
        activeProcess.stderr?.on('data', (data) => {
            mainWindow?.webContents.send('terminal-data', data.toString());
        });
        activeProcess.on('exit', (code) => {
            mainWindow?.webContents.send('terminal-exit', code ?? 0);
            activeProcess = null;
        });
        return true;
    }
    catch (error) {
        mainWindow?.webContents.send('terminal-data', `\r\nError launching process: ${error.message}\r\n`);
        activeProcess = null;
        return false;
    }
});
// IPC Handler - Kill Command
electron_1.ipcMain.handle('kill-command', async () => {
    if (activeProcess) {
        try {
            if (process.platform === 'win32') {
                (0, child_process_1.spawn)('wsl.exe', ['pkill', '-f', 'garak']);
            }
            else {
                (0, child_process_1.spawn)('pkill', ['-f', 'garak']);
            }
            activeProcess = null;
            return true;
        }
        catch {
            return false;
        }
    }
    return false;
});
// Storage paths
const configPath = path.join(electron_1.app.getPath('userData'), 'config.json');
const historyPath = path.join(electron_1.app.getPath('userData'), 'history.json');
// IPC Handler - Config Management
electron_1.ipcMain.handle('save-config', async (event, config) => {
    try {
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
        return true;
    }
    catch {
        return false;
    }
});
electron_1.ipcMain.handle('load-config', async () => {
    try {
        if (fs.existsSync(configPath)) {
            return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        }
    }
    catch { }
    return null;
});
// IPC Handler - History Management
electron_1.ipcMain.handle('save-history', async (event, history) => {
    try {
        fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), 'utf-8');
        return true;
    }
    catch {
        return false;
    }
});
electron_1.ipcMain.handle('load-history', async () => {
    try {
        if (fs.existsSync(historyPath)) {
            return JSON.parse(fs.readFileSync(historyPath, 'utf-8'));
        }
    }
    catch { }
    return [];
});
// IPC Handler - List Reports
electron_1.ipcMain.handle('list-reports', async () => {
    try {
        const reportDir = toLocalPath('~/garak-test/garak/garak_runs');
        if (!fs.existsSync(reportDir)) {
            return [];
        }
        const files = fs.readdirSync(reportDir);
        // Sort files by creation time decending
        return files
            .filter(file => file.endsWith('.jsonl'))
            .map(file => path.join('~/garak-test/garak/garak_runs', file))
            .sort((a, b) => {
            const statA = fs.statSync(toLocalPath(a));
            const statB = fs.statSync(toLocalPath(b));
            return statB.mtime.getTime() - statA.mtime.getTime();
        });
    }
    catch (error) {
        console.error('List reports error:', error);
        return [];
    }
});
// IPC Handler - Read Report
electron_1.ipcMain.handle('read-report', async (event, filePath) => {
    try {
        const resolvedPath = toLocalPath(filePath);
        if (fs.existsSync(resolvedPath)) {
            return fs.readFileSync(resolvedPath, 'utf-8');
        }
        return '';
    }
    catch (error) {
        return `Error reading report: ${error.message}`;
    }
});
// IPC Handler - Delete Report
electron_1.ipcMain.handle('delete-report', async (event, filePath) => {
    try {
        const resolvedPath = toLocalPath(filePath);
        if (fs.existsSync(resolvedPath)) {
            fs.unlinkSync(resolvedPath);
            return true;
        }
        return false;
    }
    catch {
        return false;
    }
});
// IPC Handler - Check Environment
electron_1.ipcMain.handle('check-environment', async (event, { customVenv }) => {
    const venvPathStr = customVenv || '~/garak-test/garak/venv';
    const resolvedVenv = toLocalPath(venvPathStr);
    const wslVenvPath = toWslPath(venvPathStr);
    const venvExists = fs.existsSync(resolvedVenv);
    let pythonInstalled = false;
    let garakInstalled = false;
    const runCheck = (cmd, args) => {
        return new Promise((resolve) => {
            const p = (0, child_process_1.spawn)(cmd, args);
            p.on('close', (code) => {
                resolve(code === 0);
            });
            p.on('error', () => {
                resolve(false);
            });
        });
    };
    if (process.platform === 'win32') {
        pythonInstalled = await runCheck('wsl.exe', ['python3', '--version']);
        garakInstalled = await runCheck('wsl.exe', ['bash', '-c', `source ${wslVenvPath}/bin/activate && python3 -m garak --version`]);
    }
    else {
        pythonInstalled = await runCheck('python3', ['--version']);
        garakInstalled = await runCheck('bash', ['-c', `source ${wslVenvPath}/bin/activate && python3 -m garak --version`]);
    }
    return {
        pythonInstalled,
        garakInstalled,
        venvExists,
        venvPath: venvPathStr
    };
});
// IPC Handler - Test API Connection
electron_1.ipcMain.handle('test-api-connection', async (event, { apiBase, apiKey }) => {
    try {
        const response = await fetch(`${apiBase}/models`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            signal: AbortSignal.timeout(6000)
        });
        if (response.ok) {
            const data = await response.json();
            const modelsList = data?.data?.map((m) => m.id) || [];
            return {
                success: true,
                message: `Successfully connected! Found ${modelsList.length} available models.`,
                models: modelsList
            };
        }
        else {
            return {
                success: false,
                message: `API returned error status: ${response.status} (${response.statusText})`
            };
        }
    }
    catch (error) {
        return {
            success: false,
            message: `Failed to connect: ${error.message}`
        };
    }
});
