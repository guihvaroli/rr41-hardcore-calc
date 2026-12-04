import type http from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import type { WsClientMessage, WsServerMessage } from '@rr41/shared';
import type { PartyStore } from '../state/partyStore.js';

export function attachWebSocketServer(
  httpServer: http.Server,
  store: PartyStore,
): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer });

  const send = (ws: WebSocket, msg: WsServerMessage) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  };

  const broadcast = (msg: WsServerMessage) => {
    const encoded = JSON.stringify(msg);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    }
  };

  store.on('partyChanged', (event) => {
    broadcast({ type: 'PARTY_SYNC', payload: event });
  });

  store.on('statusChanged', (status) => {
    broadcast({ type: 'BRIDGE_STATUS', payload: status });
  });

  wss.on('connection', (ws, req) => {
    const remote = req.socket.remoteAddress ?? 'unknown';
    console.log(`[WS] Cliente conectado (${remote}). Total: ${wss.clients.size}`);
    store.setConnectedClients(wss.clients.size);

    send(ws, {
      type: 'STATE_SNAPSHOT',
      payload: {
        lastEvent: store.getLastEvent(),
        status: store.getStatus(),
      },
    });

    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(raw.toString('utf8')) as WsClientMessage;
        if (!parsed || typeof parsed !== 'object' || !('type' in parsed)) return;

        switch (parsed.type) {
          case 'PING':
            send(ws, { type: 'PONG', timestamp: new Date().toISOString() });
            break;
          case 'REQUEST_SNAPSHOT':
            send(ws, {
              type: 'STATE_SNAPSHOT',
              payload: {
                lastEvent: store.getLastEvent(),
                status: store.getStatus(),
              },
            });
            break;
          case 'MANUAL_PARTY_PUSH':
            if (Array.isArray(parsed.payload?.party)) {
              store.updateParty(
                parsed.payload.party,
                parsed.payload.source ?? 'manual',
                parsed.payload.meta,
              );
            }
            break;
        }
      } catch (err) {
        console.warn('[WS] Frame inválido recebido:', err);
      }
    });

    ws.on('close', () => {
      console.log(`[WS] Cliente desconectado. Restantes: ${wss.clients.size}`);
      store.setConnectedClients(wss.clients.size);
    });
  });

  return wss;
}
