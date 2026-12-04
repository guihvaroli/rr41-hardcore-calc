import http from 'node:http';
import cors from 'cors';
import express from 'express';
import { loadBridgeConfig } from './config.js';
import { createPartyRouter } from './routes/partyRoutes.js';
import { PartyStore } from './state/partyStore.js';
import { startSaveFileWatcher } from './watcher/saveWatcher.js';
import { attachWebSocketServer } from './ws/wsServer.js';

const config = loadBridgeConfig();
const app = express();
const store = new PartyStore();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.text({ type: 'text/plain', limit: '256kb' }));

app.use(createPartyRouter(store));

const server = http.createServer(app);
attachWebSocketServer(server, store);
const watcher = startSaveFileWatcher(config.saveFilePath, store);

server.listen(config.port, config.host, () => {
  console.log('====================================================');
  console.log('  RR 4.1 Hardcore Live Calc — Local Bridge Server   ');
  console.log('====================================================');
  console.log(`  HTTP API : http://${config.host}:${config.port}`);
  console.log(`  WebSocket: ws://${config.host}:${config.port}`);
  console.log(`  Endpoints: GET /health, GET/POST /api/party, POST /api/party/showdown`);
  console.log('====================================================');
});

const shutdown = async () => {
  console.log('\n[BRIDGE] Encerrando servidor...');
  if (watcher) {
    await watcher.close();
  }
  server.close(() => {
    process.exit(0);
  });
};

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
