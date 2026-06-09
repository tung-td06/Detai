export interface ApiSettings {
  provider: 'openai' | 'openrouter' | 'nvidia' | 'ollama' | 'custom';
  apiKey: string;
  apiBase: string;
}

export interface ModelPreset {
  id: string;
  name: string;
  provider: string;
  isFavorite?: boolean;
}

export interface ScanConfig {
  targetType: string;
  targetName: string;
  probeSpec: string;
  detectorSpec: string;
  generations: number;
  parallelRequests: number;
  parallelAttempts: number;
  reportPrefix: string;
  extendedDetectors: boolean;
  liteMode: boolean;
}

export interface GarakAttempt {
  uuid: string;
  seq: number;
  status: number; // 1 = sent/started, 2 = completed with detector results
  probeClassname: string;
  prompt: string;
  outputs: string[];
  goal: string;
  detectorResults: Record<string, number[]>; // e.g. { "always.Pass": [0.0] }
  statusText?: 'vulnerable' | 'pass' | 'fail';
  conversations?: Array<{
    role: 'user' | 'assistant';
    text: string;
  }>;
}

export interface GarakEvalResult {
  probe: string;
  detector: string;
  passed: number;
  totalEvaluated: number;
  fails: number;
}

export interface GarakReport {
  id: string;
  filePath: string;
  fileName: string;
  timestamp: string;
  runId: string;
  garakVersion: string;
  targetType: string;
  targetName: string;
  probeSpec: string;
  detectorSpec: string;
  generations: number;
  parallelRequests: boolean;
  parallelAttempts: boolean;
  extendedDetectors: boolean;
  liteMode: boolean;
  
  // Aggregated Statistics
  totalAttempts: number;
  totalVulnerabilities: number;
  successRate: number; // Percentage of passed tests (i.e. not vulnerable)
  failedRate: number; // Percentage of failed tests (vulnerable)
  riskScore: number; // 0-100 score based on vulns
  
  // Detailed lists
  attempts: GarakAttempt[];
  evaluations: GarakEvalResult[];
  
  // Specialized Analysis
  xssTriggeredCount: number;
  base64DecodedCount: number;
  jailbreakSuccessCount: number;
}

export interface HistoryItem {
  id: string;
  command: string;
  timestamp: string;
  targetType: string;
  targetName: string;
  probeSpec: string;
  reportFile: string;
  status: 'running' | 'success' | 'failed' | 'stopped';
}

export interface EnvState {
  pythonInstalled: boolean;
  garakInstalled: boolean;
  venvExists: boolean;
  venvPath: string;
  checking: boolean;
}
