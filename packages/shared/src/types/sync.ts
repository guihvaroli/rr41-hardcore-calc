import type { PokemonInstance } from './pokemon.js';

export type SyncSource = 'mgba-lua' | 'sav-watcher' | 'simulator' | 'manual';

export interface PartySyncEvent {
  timestamp: string;
  source: SyncSource;
  party: PokemonInstance[];
  meta?: {
    checksum?: string;
    savePath?: string;
    note?: string;
  };
}

export interface BridgeStatusPayload {
  watcherEnabled: boolean;
  saveFilePath: string | null;
  connectedClients: number;
  lastSyncAt: string | null;
  lastSource: SyncSource | null;
  lastError: string | null;
}

export type WsServerMessage =
  | {
      type: 'STATE_SNAPSHOT';
      payload: {
        lastEvent: PartySyncEvent | null;
        status: BridgeStatusPayload;
      };
    }
  | {
      type: 'PARTY_SYNC';
      payload: PartySyncEvent;
    }
  | {
      type: 'BRIDGE_STATUS';
      payload: BridgeStatusPayload;
    }
  | {
      type: 'PONG';
      timestamp: string;
    };

export type WsClientMessage =
  | { type: 'PING' }
  | { type: 'REQUEST_SNAPSHOT' }
  | { type: 'MANUAL_PARTY_PUSH'; payload: PartySyncEvent };
