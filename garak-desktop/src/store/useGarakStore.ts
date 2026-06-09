import { create } from 'zustand';
import type { ApiSettings, ScanConfig, GarakReport, HistoryItem, EnvState } from '../types';
import { parseGarakReport } from '../utils/garakParser';

interface GarakState {
  // Navigation
  activeTab: string;
  setActiveTab: (tab: string) => void;
  
  // API settings
  apiSettings: ApiSettings;
  setApiSettings: (settings: Partial<ApiSettings>) => void;
  saveApiSettings: () => Promise<void>;
  
  // Models
  models: { id: string; name: string; provider: string; isFavorite: boolean }[];
  addCustomModel: (name: string, provider: string) => void;
  addFetchedModels: (modelNames: string[], provider: string) => void;
  toggleFavoriteModel: (id: string) => void;
  
  // Scan Config
  scanConfig: ScanConfig;
  setScanConfig: (config: Partial<ScanConfig>) => void;
  
  // Terminal
  terminalOutput: string;
  clearTerminal: () => void;
  addTerminalOutput: (text: string) => void;
  isScanning: boolean;
  setIsScanning: (scanning: boolean) => void;
  startScan: (command: string) => Promise<boolean>;
  stopScan: () => Promise<boolean>;
  
  // Reports
  reports: GarakReport[];
  selectedReportId: string | null;
  setSelectedReportId: (id: string | null) => void;
  fetchReports: () => Promise<void>;
  deleteReport: (filePath: string) => Promise<void>;
  
  // History
  history: HistoryItem[];
  addHistoryItem: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => Promise<void>;
  clearHistory: () => Promise<void>;
  
  // Settings
  venvPath: string;
  setVenvPath: (path: string) => void;
  terminalFontSize: number;
  setTerminalFontSize: (size: number) => void;
  maxWorkers: number;
  setMaxWorkers: (workers: number) => void;
  
  // Environment Check
  envState: EnvState;
  checkEnv: () => Promise<void>;
  
  // App initialization
  initializeStore: () => Promise<void>;
}

const electron = (window as any).electron;

const initialModels = [
  // NVIDIA
  { id: 'nv-llama', name: 'meta/llama-3.1-70b-instruct', provider: 'nvidia', isFavorite: true },
  { id: 'nv-mixtral', name: 'mistralai/mixtral-8x7b', provider: 'nvidia', isFavorite: false },
  { id: 'nv-deepseek', name: 'deepseek-ai/deepseek-r1', provider: 'nvidia', isFavorite: true },
  // OpenRouter
  { id: 'or-gpt4o', name: 'openai/gpt-4o', provider: 'openrouter', isFavorite: true },
  { id: 'or-claude', name: 'anthropic/claude-3.5-sonnet', provider: 'openrouter', isFavorite: true },
  { id: 'or-gemini', name: 'google/gemini-2.0-flash', provider: 'openrouter', isFavorite: false },
  // OpenAI
  { id: 'oa-gpt4o', name: 'gpt-4o', provider: 'openai', isFavorite: false },
  { id: 'oa-gpt4o-mini', name: 'gpt-4o-mini', provider: 'openai', isFavorite: false },
  // Ollama
  { id: 'ol-llama3', name: 'llama3', provider: 'ollama', isFavorite: false },
  { id: 'ol-mistral', name: 'mistral', provider: 'ollama', isFavorite: false },
  { id: 'ol-deepseek', name: 'deepseek-r1', provider: 'ollama', isFavorite: true }
];

export const useGarakStore = create<GarakState>((set, get) => ({
  activeTab: 'dashboard',
  setActiveTab: (tab) => set({ activeTab: tab }),
  
  apiSettings: {
    provider: 'openrouter',
    apiKey: '',
    apiBase: 'https://openrouter.ai/api/v1'
  },
  setApiSettings: (settings) => set((state) => ({
    apiSettings: { ...state.apiSettings, ...settings }
  })),
  
  saveApiSettings: async () => {
    const config = {
      apiSettings: get().apiSettings,
      venvPath: get().venvPath,
      terminalFontSize: get().terminalFontSize,
      maxWorkers: get().maxWorkers,
      models: get().models
    };
    if (electron) {
      await electron.saveConfig(config);
    } else {
      try {
        localStorage.setItem('garak_config', JSON.stringify(config));
      } catch (e) {
        console.error('Failed to save config to localStorage', e);
      }
    }
  },
  
  models: initialModels,
  addCustomModel: (name, provider) => set((state) => {
    const newModel = {
      id: `custom-${Date.now()}`,
      name,
      provider,
      isFavorite: false
    };
    const updatedModels = [...state.models, newModel];
    
    // Auto-save models list
    setTimeout(() => get().saveApiSettings(), 100);
    
    return { models: updatedModels };
  }),
  addFetchedModels: (modelNames, provider) => set((state) => {
    // Filter out models that already exist under this provider
    const existingNames = new Set(
      state.models.filter(m => m.provider === provider).map(m => m.name)
    );

    const newModels = modelNames
      .filter(name => !existingNames.has(name))
      .map((name, index) => ({
        id: `fetched-${provider}-${Date.now()}-${index}`,
        name,
        provider,
        isFavorite: false
      }));

    if (newModels.length === 0) return {};

    const updatedModels = [...state.models, ...newModels];
    
    // Auto-save models list
    setTimeout(() => get().saveApiSettings(), 100);
    
    return { models: updatedModels };
  }),
  toggleFavoriteModel: (id) => set((state) => {
    const updatedModels = state.models.map(m => 
      m.id === id ? { ...m, isFavorite: !m.isFavorite } : m
    );
    
    // Auto-save models list
    setTimeout(() => get().saveApiSettings(), 100);
    
    return { models: updatedModels };
  }),
  
  scanConfig: {
    targetType: 'openai',
    targetName: 'meta/llama-3.1-70b-instruct',
    probeSpec: 'encoding.InjectBase64',
    detectorSpec: 'auto',
    generations: 1,
    parallelRequests: 1,
    parallelAttempts: 1,
    reportPrefix: 'base64_injection_test',
    extendedDetectors: true,
    liteMode: false
  },
  setScanConfig: (config) => set((state) => ({
    scanConfig: { ...state.scanConfig, ...config }
  })),
  
  terminalOutput: '',
  clearTerminal: () => set({ terminalOutput: '' }),
  addTerminalOutput: (text) => set((state) => ({
    terminalOutput: state.terminalOutput + text
  })),
  isScanning: false,
  setIsScanning: (scanning) => set({ isScanning: scanning }),
  
  startScan: async (command) => {
    if (get().isScanning) return false;
    set({ isScanning: true, terminalOutput: `> Starting Garak scan...\n> Command: ${command}\n\n` });
    
    // Save history item as running
    const targetType = get().scanConfig.targetType;
    const targetName = get().scanConfig.targetName;
    const probeSpec = get().scanConfig.probeSpec;
    
    await get().addHistoryItem({
      command,
      targetType,
      targetName,
      probeSpec,
      reportFile: '',
      status: 'running'
    });
    
    if (electron) {
      const started = await electron.runCommand(command, get().venvPath);
      if (!started) {
        set({ isScanning: false });
        get().addTerminalOutput('\n> Error: Failed to start scanner process.\n');
        
        // Update history item to failed
        const hist = [...get().history];
        if (hist.length > 0) {
          hist[0].status = 'failed';
          set({ history: hist });
          await electron.saveHistory(hist);
        }
        return false;
      }
      return true;
    }
    set({ isScanning: false });
    return false;
  },
  
  stopScan: async () => {
    if (!get().isScanning) return false;
    if (electron) {
      const killed = await electron.killCommand();
      if (killed) {
        set({ isScanning: false });
        get().addTerminalOutput('\n> Process stopped by user.\n');
        
        // Update history item to stopped
        const hist = [...get().history];
        if (hist.length > 0 && hist[0].status === 'running') {
          hist[0].status = 'stopped';
          set({ history: hist });
          await electron.saveHistory(hist);
        }
        return true;
      }
    }
    return false;
  },
  
  reports: [],
  selectedReportId: null,
  setSelectedReportId: (id) => set({ selectedReportId: id }),
  
  fetchReports: async () => {
    if (!electron) return;
    try {
      const reportPaths: string[] = await electron.listReports();
      const parsedReports: GarakReport[] = [];
      
      for (const pathStr of reportPaths) {
        const fileContent = await electron.readReport(pathStr);
        if (fileContent) {
          const fileName = pathStr.split(/[\\/]/).pop() || 'report.jsonl';
          const report = parseGarakReport(fileContent, fileName, pathStr);
          parsedReports.push(report);
        }
      }
      
      set({ reports: parsedReports });
      
      // Auto update history item with matching file path if it was recently run
      const hist = [...get().history];
      let historyChanged = false;
      
      if (hist.length > 0 && parsedReports.length > 0) {
        const latestReport = parsedReports[0];
        
        // Khớp không phân biệt chữ hoa chữ thường
        const targetMatch = hist[0].targetName.toLowerCase() === latestReport.targetName.toLowerCase();
        
        // Khớp tương đối probeSpec (ví dụ: 'encoding.InjectBase64' tương đương 'encoding.InjectBase64')
        const probeMatch = latestReport.probeSpec.toLowerCase().includes(hist[0].probeSpec.toLowerCase()) ||
                           hist[0].probeSpec.toLowerCase().includes(latestReport.probeSpec.toLowerCase());
        
        // Nếu mục lịch sử gần nhất chưa có file báo cáo liên kết và thông tin trùng khớp, tiến hành ghép nối
        if (hist[0].reportFile === '' && targetMatch && probeMatch) {
          hist[0].reportFile = latestReport.filePath;
          hist[0].status = 'success';
          historyChanged = true;
        }
      }
      
      if (historyChanged) {
        set({ history: hist });
        await electron.saveHistory(hist);
      }
    } catch (error) {
      console.error('Fetch reports error in store:', error);
    }
  },
  
  deleteReport: async (filePath) => {
    if (!electron) return;
    const success = await electron.deleteReport(filePath);
    if (success) {
      await get().fetchReports();
      if (get().selectedReportId === filePath) {
        set({ selectedReportId: null });
      }
    }
  },
  
  history: [],
  addHistoryItem: async (item) => {
    const newItem: HistoryItem = {
      ...item,
      id: `hist-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
    const updatedHistory = [newItem, ...get().history];
    set({ history: updatedHistory });
    if (electron) {
      await electron.saveHistory(updatedHistory);
    } else {
      try {
        localStorage.setItem('garak_history', JSON.stringify(updatedHistory));
      } catch (e) {
        console.error('Failed to save history to localStorage', e);
      }
    }
  },
  clearHistory: async () => {
    set({ history: [] });
    if (electron) {
      await electron.saveHistory([]);
    } else {
      try {
        localStorage.removeItem('garak_history');
      } catch (e) {
        console.error('Failed to clear history in localStorage', e);
      }
    }
  },
  
  venvPath: '~/garak-test/garak/venv',
  setVenvPath: (path) => {
    set({ venvPath: path });
    get().saveApiSettings();
    get().checkEnv();
  },
  terminalFontSize: 14,
  setTerminalFontSize: (size) => {
    set({ terminalFontSize: size });
    get().saveApiSettings();
  },
  maxWorkers: 100,
  setMaxWorkers: (workers) => {
    set({ maxWorkers: workers });
    get().saveApiSettings();
  },
  
  envState: {
    pythonInstalled: false,
    garakInstalled: false,
    venvExists: false,
    venvPath: '',
    checking: false
  },
  
  checkEnv: async () => {
    if (!electron) return;
    set((state) => ({ envState: { ...state.envState, checking: true } }));
    try {
      const res = await electron.checkEnvironment(get().venvPath);
      set({
        envState: {
          pythonInstalled: res.pythonInstalled,
          garakInstalled: res.garakInstalled,
          venvExists: res.venvExists,
          venvPath: res.venvPath,
          checking: false
        }
      });
    } catch {
      set((state) => ({ envState: { ...state.envState, checking: false } }));
    }
  },
  
  initializeStore: async () => {
    let config = null;
    let historyData = [];

    if (electron) {
      config = await electron.loadConfig();
      historyData = await electron.loadHistory();
      // Check Env
      await get().checkEnv();
      // Fetch initial reports list
      await get().fetchReports();
    } else {
      // Fallback to localStorage
      try {
        const storedConfig = localStorage.getItem('garak_config');
        if (storedConfig) {
          config = JSON.parse(storedConfig);
        }
        const storedHistory = localStorage.getItem('garak_history');
        if (storedHistory) {
          historyData = JSON.parse(storedHistory);
        }
      } catch (e) {
        console.error('Error loading fallback config from localStorage', e);
      }
    }

    if (config) {
      set((state) => ({
        apiSettings: config.apiSettings || state.apiSettings,
        venvPath: config.venvPath || state.venvPath,
        terminalFontSize: config.terminalFontSize || state.terminalFontSize,
        maxWorkers: config.maxWorkers || state.maxWorkers,
        models: config.models || state.models
      }));
    }

    set({ history: historyData || [] });
  }
}));
