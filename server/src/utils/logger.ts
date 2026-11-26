/**
 * @file logger.ts
 * @module server/utils/logger
 * @description Centralized logging facility with in-memory buffer, file persistence,
 * and structured metadata for frontend diagnostics and debugging.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logDir = path.resolve(__dirname, '../../logs');
const logFilePath = path.join(logDir, 'bazarai.log');

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  module: string;
  message: string;
  details?: any;
}

const MAX_BUFFER_SIZE = 300;
const memoryLogs: LogEntry[] = [];

// Ensure logs directory exists
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

function appendToFile(entry: LogEntry) {
  try {
    const formatted = `[${entry.timestamp}] [${entry.level.toUpperCase()}] [${entry.module}] ${entry.message}${
      entry.details ? ' ' + JSON.stringify(entry.details) : ''
    }\n`;
    fs.appendFileSync(logFilePath, formatted, 'utf8');
  } catch (err) {
    console.error('Nepodařilo se zapsat do bazarai.log:', err);
  }
}

function createLog(
  level: 'info' | 'warn' | 'error' | 'debug',
  module: string,
  message: string,
  details?: any
): LogEntry {
  const entry: LogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    timestamp: new Date().toISOString(),
    level,
    module,
    message,
    details
  };

  memoryLogs.push(entry);
  if (memoryLogs.length > MAX_BUFFER_SIZE) {
    memoryLogs.shift();
  }

  appendToFile(entry);

  const consoleColor =
    level === 'error'
      ? '\x1b[31m'
      : level === 'warn'
      ? '\x1b[33m'
      : level === 'debug'
      ? '\x1b[90m'
      : '\x1b[36m';
  const resetColor = '\x1b[0m';

  console.log(
    `${consoleColor}[${entry.level.toUpperCase()}] [${entry.module}]${resetColor} ${entry.message}`,
    details ? details : ''
  );

  return entry;
}

export const logger = {
  info: (module: string, message: string, details?: any) =>
    createLog('info', module, message, details),
  warn: (module: string, message: string, details?: any) =>
    createLog('warn', module, message, details),
  error: (module: string, message: string, details?: any) =>
    createLog('error', module, message, details),
  debug: (module: string, message: string, details?: any) =>
    createLog('debug', module, message, details),
  getLogs: (limit = 100) => memoryLogs.slice(-limit),
  clearLogs: () => {
    memoryLogs.length = 0;
  }
};
