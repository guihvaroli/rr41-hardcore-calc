# RR 4.1 Hardcore Live Calc

Calculadora de dano em tempo real e rastreador de progressão para **Pokémon Radical Red 4.1 (Modo Hardcore)** com ponte de sincronização local via WebSocket para o emulador **mGBA**.

## Estrutura do Monorepo

- `packages/shared` (`@rr41/shared`): Schemas TypeScript compartilhados (`PokemonInstance`, `HardcoreFieldCondition`, `TrainerBattle`, `PartySyncEvent`) e parser/serializer de Pokémon Showdown.
- `apps/web` (`@rr41/web`): Aplicação React + TypeScript + Vite + Tailwind CSS + Lucide Icons + `@smogon/calc` (Gen 9) com camada isolada `damageEngine.ts` e overrides do RR 4.1 (`rr41Overrides.ts`).
- `apps/bridge` (`@rr41/bridge`): Servidor local Express + WebSocket (`ws://localhost:8765`), file watcher `.sav` (`chokidar` + `radRed41SavParser.ts`) e simulador de party live.
- `scripts/mgba/mgba_sync.lua`: Template documentado em Lua para leitura de RAM no mGBA com marcadores `TODO(RR4.1-OFFSET)`.

## Como Rodar

### 1. Instalar dependências
```bash
npm install
```
*(No Windows PowerShell com Execution Policy restrita, utilize `npm.cmd install` ou execute pelo CMD / Git Bash.)*

### 2. Subir Web + Bridge juntos
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Bridge HTTP/WebSocket: `http://localhost:8765` / `ws://localhost:8765`

### 3. Modo Simulador (testar reatividade live sem emulador)
```bash
npm run dev:sim
```
Envia mutações determinísticas na party a cada 5 segundos (dano de HP, troca de item, status, level up, troca de Pokémon no PC e cura).

### 4. Build e Typecheck
```bash
npm run typecheck
npm run build
```

## Endpoints do Bridge Local (`:8765`)
- `GET /health` — Status do bridge, clientes WS conectados e estado do watcher `.sav`.
- `GET /api/party` — Último `PartySyncEvent` em memória.
- `POST /api/party` — Recebe JSON `PartySyncEvent` e faz broadcast via WebSocket quando há diff.
- `POST /api/party/showdown` — Aceita texto Showdown (`text/plain` ou `{ "text": "..." }`), converte para `PokemonInstance[]` e faz broadcast.

## Configuração do File Watcher (`.sav`) e mGBA
1. Copie `.env.example` para `.env` e preencha `SAVE_FILE_PATH` com o caminho do seu arquivo `.sav`.
2. Para leitura real da ROM Radical Red 4.1, substitua os marcadores `TODO(RR4.1-OFFSET)` com os endereços verificados da versão 4.1 em:
   - `apps/bridge/src/watcher/radRed41SavParser.ts`
   - `scripts/mgba/mgba_sync.lua`
