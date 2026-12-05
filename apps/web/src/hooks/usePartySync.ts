import { useCallback, useEffect, useRef, useState } from 'react';
import {
  parseRadRed41SaveBytes,
  parseShowdownTeam,
  type BridgeStatusPayload,
  type PartySyncEvent,
  type PokemonInstance,
  type SyncSource,
  type WsClientMessage,
  type WsServerMessage,
} from '@rr41/shared';

export type WsConnectionStatus = 'connected' | 'reconnecting' | 'offline';

const MANUAL_PARTY_STORAGE_KEY = 'rr41_manual_party_v1';
const DEFAULT_WS_URL =
  import.meta.env.VITE_BRIDGE_WS_URL ?? 'ws://localhost:8765';

function loadInitialParty(): PokemonInstance[] {
  try {
    const raw = localStorage.getItem(MANUAL_PARTY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PokemonInstance[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage parse error
  }
  return [];
}

export interface PartySyncState {
  party: PokemonInstance[];
  connectionStatus: WsConnectionStatus;
  source: SyncSource;
  lastSyncAt: string | null;
  lastNote: string | null;
  bridgeStatus: BridgeStatusPayload | null;
  applyShowdownParty: (
    showdownText: string,
    defaultLevel?: number,
  ) => { ok: boolean; count: number; error?: string };
  applySavFile: (
    file: File,
  ) => Promise<{ ok: boolean; count: number; error?: string }>;
  clearParty: () => void;
}

export function usePartySync(): PartySyncState {
  const [party, setParty] = useState<PokemonInstance[]>(() => loadInitialParty());
  const [connectionStatus, setConnectionStatus] =
    useState<WsConnectionStatus>('reconnecting');
  const [source, setSource] = useState<SyncSource>('manual');
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [lastNote, setLastNote] = useState<string | null>(
    'Aguardando arquivo .sav, mGBA ou importação Showdown',
  );
  const [bridgeStatus, setBridgeStatus] = useState<BridgeStatusPayload | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);

  const applyIncomingEvent = useCallback((event: PartySyncEvent) => {
    if (!Array.isArray(event.party)) return;
    setParty(event.party);
    setSource(event.source);
    setLastSyncAt(event.timestamp);
    setLastNote(event.meta?.note ?? null);
  }, []);

  useEffect(() => {
    let disposed = false;

    const connect = () => {
      if (disposed) return;

      try {
        const ws = new WebSocket(DEFAULT_WS_URL);
        wsRef.current = ws;

        ws.onopen = () => {
          if (disposed) return;
          reconnectAttemptRef.current = 0;
          setConnectionStatus('connected');
        };

        ws.onmessage = (evt) => {
          if (disposed) return;
          try {
            const msg = JSON.parse(String(evt.data)) as WsServerMessage;
            if (msg.type === 'STATE_SNAPSHOT') {
              setBridgeStatus(msg.payload.status);
              if (msg.payload.lastEvent) {
                applyIncomingEvent(msg.payload.lastEvent);
              }
            } else if (msg.type === 'PARTY_SYNC') {
              applyIncomingEvent(msg.payload);
            } else if (msg.type === 'BRIDGE_STATUS') {
              setBridgeStatus(msg.payload);
            }
          } catch {
            // ignore malformed frame
          }
        };

        ws.onerror = () => {
          // Tratado no onclose
        };

        ws.onclose = () => {
          if (disposed) return;
          wsRef.current = null;
          reconnectAttemptRef.current += 1;
          const attempt = reconnectAttemptRef.current;

          setConnectionStatus(attempt >= 3 ? 'offline' : 'reconnecting');

          const delay = Math.min(10_000, 1000 * Math.pow(2, Math.min(attempt - 1, 3)));
          reconnectTimerRef.current = window.setTimeout(() => {
            if (!disposed) {
              setConnectionStatus('reconnecting');
              connect();
            }
          }, delay);
        };
      } catch {
        setConnectionStatus('offline');
      }
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [applyIncomingEvent]);

  const applyShowdownParty = useCallback(
    (showdownText: string, defaultLevel = 27) => {
      const parsed = parseShowdownTeam(showdownText, {
        defaultLevel,
        idPrefix: 'manual',
        minimalGrindingMode: true,
      });

      if (parsed.length === 0) {
        return {
          ok: false,
          count: 0,
          error: 'Nenhum Pokémon válido encontrado no texto Showdown.',
        };
      }

      const event: PartySyncEvent = {
        timestamp: new Date().toISOString(),
        source: 'manual',
        party: parsed,
        meta: { note: `Importado manualmente via Showdown (${parsed.length} Pokémon)` },
      };

      setParty(parsed);
      setSource('manual');
      setLastSyncAt(event.timestamp);
      setLastNote(event.meta?.note ?? null);

      try {
        localStorage.setItem(MANUAL_PARTY_STORAGE_KEY, JSON.stringify(parsed));
      } catch {
        // ignore quota errors
      }

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        const msg: WsClientMessage = {
          type: 'MANUAL_PARTY_PUSH',
          payload: event,
        };
        wsRef.current.send(JSON.stringify(msg));
      }

      return { ok: true, count: parsed.length };
    },
    [],
  );

  const applySavFile = useCallback(async (file: File) => {
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseRadRed41SaveBytes(new Uint8Array(buf));
      if (!parsed.ok || parsed.party.length === 0) {
        return {
          ok: false,
          count: 0,
          error: parsed.message ?? 'Não foi possível ler a party deste .sav.',
        };
      }

      const event: PartySyncEvent = {
        timestamp: new Date().toISOString(),
        source: 'sav-watcher',
        party: parsed.party,
        meta: {
          note: `Save ${file.name} (Slot ${parsed.activeSlot}, ${parsed.party.length} Pokémon)`,
        },
      };

      setParty(parsed.party);
      setSource('sav-watcher');
      setLastSyncAt(event.timestamp);
      setLastNote(event.meta?.note ?? null);

      try {
        localStorage.setItem(MANUAL_PARTY_STORAGE_KEY, JSON.stringify(parsed.party));
      } catch {
        // ignore quota errors
      }

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        const msg: WsClientMessage = {
          type: 'MANUAL_PARTY_PUSH',
          payload: event,
        };
        wsRef.current.send(JSON.stringify(msg));
      }

      return { ok: true, count: parsed.party.length };
    } catch (err) {
      return {
        ok: false,
        count: 0,
        error: err instanceof Error ? err.message : 'Erro ao ler o arquivo .sav.',
      };
    }
  }, []);

  const clearParty = useCallback(() => {
    setParty([]);
    setLastSyncAt(null);
    setLastNote('Time limpo — aguardando .sav ou importação Showdown');
    try {
      localStorage.removeItem(MANUAL_PARTY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return {
    party,
    connectionStatus,
    source,
    lastSyncAt,
    lastNote,
    bridgeStatus,
    applyShowdownParty,
    applySavFile,
    clearParty,
  };
}
