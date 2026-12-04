import fs from 'node:fs/promises';
import chokidar, { type FSWatcher } from 'chokidar';
import type { PartyStore } from '../state/partyStore.js';
import { parseRadRed41Save } from './radRed41SavParser.js';

export function startSaveFileWatcher(
  saveFilePath: string | null,
  store: PartyStore,
): FSWatcher | null {
  if (!saveFilePath) {
    store.setWatcherState(false, null);
    console.log(
      '[WATCHER] SAVE_FILE_PATH não configurado (.env). File watcher .sav desativado.',
    );
    return null;
  }

  console.log(`[WATCHER] Monitorando arquivo .sav: ${saveFilePath}`);
  store.setWatcherState(true, saveFilePath);

  const handleSaveChange = async (filePath: string) => {
    try {
      const buffer = await fs.readFile(filePath);
      const parsed = parseRadRed41Save(buffer);

      if (!parsed.ok) {
        console.warn(`[WATCHER] ${parsed.message ?? 'Falha ao ler .sav'}`);
        store.setLastError(parsed.message ?? 'Falha ao ler arquivo .sav');
        return;
      }

      const { changed } = store.updateParty(parsed.party, 'sav-watcher', {
        savePath: filePath,
        note: `Slot ${parsed.activeSlot} (saveIndex ${parsed.saveIndex})`,
      });

      if (changed) {
        console.log(
          `[WATCHER] Party atualizada a partir do .sav (${parsed.party.length} Pokémon).`,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[WATCHER] Erro ao ler .sav (${filePath}):`, msg);
      store.setLastError(`Erro ao ler .sav: ${msg}`);
    }
  };

  const watcher = chokidar.watch(saveFilePath, {
    persistent: true,
    ignoreInitial: false,
    awaitWriteFinish: {
      stabilityThreshold: 250,
      pollInterval: 50,
    },
  });

  watcher.on('add', (p) => void handleSaveChange(p));
  watcher.on('change', (p) => void handleSaveChange(p));
  watcher.on('error', (err) => {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[WATCHER] Erro no chokidar:', msg);
    store.setLastError(`Watcher error: ${msg}`);
  });

  return watcher;
}
