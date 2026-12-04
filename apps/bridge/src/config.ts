import path from 'node:path';
import dotenv from 'dotenv';

// Carrega .env da raiz do monorepo e/ou da pasta do bridge
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export interface BridgeConfig {
  port: number;
  host: string;
  saveFilePath: string | null;
  simulatorIntervalMs: number;
}

export function loadBridgeConfig(): BridgeConfig {
  const port = Number.parseInt(process.env.BRIDGE_PORT ?? '8765', 10);
  const host = process.env.BRIDGE_HOST ?? '127.0.0.1';
  const rawSavePath = process.env.SAVE_FILE_PATH?.trim() ?? '';
  const simulatorIntervalMs = Number.parseInt(
    process.env.SIMULATOR_INTERVAL_MS ?? '5000',
    10,
  );

  return {
    port: Number.isFinite(port) ? port : 8765,
    host,
    saveFilePath: rawSavePath.length > 0 ? path.resolve(rawSavePath) : null,
    simulatorIntervalMs: Number.isFinite(simulatorIntervalMs)
      ? Math.max(1000, simulatorIntervalMs)
      : 5000,
  };
}
