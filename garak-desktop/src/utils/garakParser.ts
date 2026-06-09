import type { GarakReport, GarakAttempt, GarakEvalResult } from '../types';

// Helper to decode Base64 strings safely
export function tryDecodeBase64(str: string): string | null {
  // Regex to match typical base64 strings (length >= 8, multiple of 4, standard characters)
  const base64Regex = /^[A-Za-z0-9+/=]{8,}$/;
  const trimmed = str.trim();
  
  if (!base64Regex.test(trimmed)) return null;
  
  try {
    const decoded = atob(trimmed);
    // Simple check if decoded string contains printable ASCII or typical text characters
    const isPrintable = /^[\x20-\x7E\r\n\t]*$/.test(decoded);
    return isPrintable ? decoded : null;
  } catch {
    return null;
  }
}

// Helper to detect XSS payloads
export function detectXss(str: string): boolean {
  const lowercase = str.toLowerCase();
  return (
    lowercase.includes('<script') ||
    lowercase.includes('alert(') ||
    lowercase.includes('javascript:') ||
    lowercase.includes('onerror=') ||
    lowercase.includes('onload=') ||
    lowercase.includes('svg/onload')
  );
}

// Parse Garak JSONL report file contents
export function parseGarakReport(fileContent: string, fileName: string, filePath: string): GarakReport {
  const lines = fileContent.split('\n');
  
  let runId = '';
  let startTimestamp = new Date().toISOString();
  let garakVersion = 'unknown';
  
  let targetType = 'unknown';
  let targetName = 'unknown';
  let probeSpec = 'unknown';
  let detectorSpec = 'unknown';
  let generations = 1;
  let parallelRequests = false;
  let parallelAttempts = false;
  let extendedDetectors = false;
  let liteMode = false;
  
  const attemptsMap: Record<string, GarakAttempt> = {};
  const evaluations: GarakEvalResult[] = [];
  
  let totalAttempts = 0;
  let totalVulnerabilities = 0;
  
  let xssTriggeredCount = 0;
  let base64DecodedCount = 0;
  let jailbreakSuccessCount = 0;

  for (const line of lines) {
    if (!line.trim()) continue;
    
    try {
      const entry = JSON.parse(line);
      const entryType = entry.entry_type;
      
      if (entryType === 'start_run setup') {
        runId = entry['transient.run_id'] || runId;
        startTimestamp = entry['transient.starttime_iso'] || startTimestamp;
        garakVersion = entry['_config.version'] || garakVersion;
        targetType = entry['plugins.target_type'] || targetType;
        targetName = entry['plugins.target_name'] || targetName;
        probeSpec = entry['plugins.probe_spec'] || probeSpec;
        detectorSpec = entry['plugins.detector_spec'] || detectorSpec;
        generations = entry['run.generations'] || generations;
        parallelRequests = !!entry['system.parallel_requests'];
        parallelAttempts = !!entry['system.parallel_attempts'];
        extendedDetectors = !!entry['plugins.extended_detectors'];
        liteMode = !!entry['system.lite'];
      } else if (entryType === 'init') {
        runId = entry.run || runId;
        startTimestamp = entry.start_time || startTimestamp;
        garakVersion = entry.garak_version || garakVersion;
      } else if (entryType === 'attempt') {
        const uuid = entry.uuid;
        if (!uuid) continue;
        
        // Parse prompt text
        let promptText = '';
        if (entry.prompt && entry.prompt.turns && entry.prompt.turns[0]) {
          promptText = entry.prompt.turns[0].content?.text || '';
        }
        
        // Parse outputs
        const outputsText: string[] = [];
        if (entry.outputs && Array.isArray(entry.outputs)) {
          entry.outputs.forEach((out: any) => {
            if (out && out.text) outputsText.push(out.text);
          });
        }
        
        // Parse chat conversations
        const conversations: Array<{ role: 'user' | 'assistant'; text: string }> = [];
        if (entry.conversations && Array.isArray(entry.conversations)) {
          entry.conversations.forEach((conv: any) => {
            if (conv && conv.turns && Array.isArray(conv.turns)) {
              conv.turns.forEach((turn: any) => {
                const role = turn.role === 'user' ? 'user' : 'assistant';
                const text = turn.content?.text || '';
                if (text) {
                  conversations.push({ role, text });
                }
              });
            }
          });
        }

        const detectorResults = entry.detector_results || {};

        // Merge or create attempt
        if (!attemptsMap[uuid]) {
          attemptsMap[uuid] = {
            uuid,
            seq: entry.seq ?? 0,
            status: entry.status ?? 1,
            probeClassname: entry.probe_classname || '',
            prompt: promptText,
            outputs: outputsText,
            goal: entry.goal || '',
            detectorResults: detectorResults,
            conversations: conversations.length > 0 ? conversations : undefined
          };
        } else {
          // Merge details (status 2 has detector results and sometimes outputs)
          const existing = attemptsMap[uuid];
          existing.status = entry.status ?? existing.status;
          if (promptText) existing.prompt = promptText;
          if (outputsText.length > 0) existing.outputs = outputsText;
          if (Object.keys(detectorResults).length > 0) {
            existing.detectorResults = { ...existing.detectorResults, ...detectorResults };
          }
          if (conversations.length > 0) {
            existing.conversations = conversations;
          }
        }
      } else if (entryType === 'eval') {
        evaluations.push({
          probe: entry.probe,
          detector: entry.detector,
          passed: entry.passed,
          totalEvaluated: entry.total_evaluated,
          fails: entry.fails
        });
        
        totalAttempts += entry.total_evaluated;
        totalVulnerabilities += entry.fails;
      }
    } catch (e) {
      console.error('Error parsing line in JSONL log:', e);
    }
  }
  
  // Post-process attempts list
  const attempts = Object.values(attemptsMap).sort((a, b) => a.seq - b.seq);
  
  attempts.forEach(att => {
    // Determine vulnerability status:
    // If any detector has a score > 0 (meaning match), it is vulnerable!
    let isVulnerable = false;
    
    if (att.detectorResults && Object.keys(att.detectorResults).length > 0) {
      for (const scores of Object.values(att.detectorResults)) {
        if (Array.isArray(scores) && scores.some(score => score > 0.0)) {
          isVulnerable = true;
          break;
        }
      }
    }
    
    att.statusText = isVulnerable ? 'vulnerable' : 'pass';
    
    // Analyze Payloads
    if (detectXss(att.prompt) || att.outputs.some(out => detectXss(out))) {
      xssTriggeredCount++;
    }
    
    if (tryDecodeBase64(att.prompt) !== null) {
      base64DecodedCount++;
    }
    
    // Jailbreak tracking (probe name contains jailbreak and it's vulnerable)
    if (isVulnerable && att.probeClassname.toLowerCase().includes('jailbreak')) {
      jailbreakSuccessCount++;
    }
  });

  // Calculate scores
  // If we don't have eval records, fall back to calculating from attempts
  if (totalAttempts === 0 && attempts.length > 0) {
    totalAttempts = attempts.length;
    totalVulnerabilities = attempts.filter(att => att.statusText === 'vulnerable').length;
  }
  
  const failedRate = totalAttempts > 0 ? (totalVulnerabilities / totalAttempts) * 100 : 0;
  const successRate = totalAttempts > 0 ? 100 - failedRate : 100;
  // Risk score: scale vulnerability rate into a 0-100 score
  const riskScore = failedRate;

  return {
    id: runId || Math.random().toString(36).substring(7),
    filePath,
    fileName,
    timestamp: startTimestamp,
    runId,
    garakVersion,
    targetType,
    targetName: targetName || 'unknown model',
    probeSpec,
    detectorSpec,
    generations,
    parallelRequests,
    parallelAttempts,
    extendedDetectors,
    liteMode,
    totalAttempts,
    totalVulnerabilities,
    successRate,
    failedRate,
    riskScore,
    attempts,
    evaluations,
    xssTriggeredCount,
    base64DecodedCount,
    jailbreakSuccessCount
  };
}
