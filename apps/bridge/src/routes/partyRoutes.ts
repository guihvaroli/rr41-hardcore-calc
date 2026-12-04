import { Router } from 'express';
import {
  createDefaultBoosts,
  createDefaultEvs,
  createDefaultIvs,
  parseShowdownTeam,
  type PartySyncEvent,
  type PokemonInstance,
  type SyncSource,
} from '@rr41/shared';
import type { PartyStore } from '../state/partyStore.js';

const VALID_SOURCES = new Set<SyncSource>([
  'mgba-lua',
  'sav-watcher',
  'simulator',
  'manual',
]);

function normalizePokemon(raw: Partial<PokemonInstance>, idx: number): PokemonInstance {
  const species = typeof raw.species === 'string' && raw.species.trim() ? raw.species.trim() : 'Pikachu';
  const level =
    typeof raw.level === 'number' && Number.isFinite(raw.level)
      ? Math.max(1, Math.min(100, Math.round(raw.level)))
      : 50;
  const maxHp =
    typeof raw.maxHp === 'number' && Number.isFinite(raw.maxHp) && raw.maxHp > 0
      ? Math.round(raw.maxHp)
      : 100;
  const currentHp =
    typeof raw.currentHp === 'number' && Number.isFinite(raw.currentHp)
      ? Math.max(0, Math.min(maxHp, Math.round(raw.currentHp)))
      : maxHp;

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `party-${idx}-${species.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    slot: idx,
    species,
    nickname: typeof raw.nickname === 'string' ? raw.nickname : undefined,
    level,
    gender: raw.gender === 'M' || raw.gender === 'F' ? raw.gender : 'N',
    ability: typeof raw.ability === 'string' ? raw.ability : '',
    item: typeof raw.item === 'string' && raw.item.trim() ? raw.item.trim() : undefined,
    nature: typeof raw.nature === 'string' && raw.nature.trim() ? raw.nature.trim() : 'Hardy',
    ivs: { ...createDefaultIvs(), ...(raw.ivs ?? {}) },
    evs: { ...createDefaultEvs(), ...(raw.evs ?? {}) },
    moves: Array.isArray(raw.moves)
      ? raw.moves.filter((m): m is string => typeof m === 'string' && m.trim().length > 0).slice(0, 4)
      : [],
    currentHp,
    maxHp,
    status: raw.status ?? null,
    boosts: { ...createDefaultBoosts(), ...(raw.boosts ?? {}) },
    rrFlags: {
      minimalGrindingMode: raw.rrFlags?.minimalGrindingMode ?? true,
      isMega: raw.rrFlags?.isMega,
      isBossGimmick: raw.rrFlags?.isBossGimmick,
      customForm: raw.rrFlags?.customForm,
    },
  };
}

export function createPartyRouter(store: PartyStore): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'rr41-hardcore-bridge',
      status: store.getStatus(),
    });
  });

  router.get('/api/party', (_req, res) => {
    const last = store.getLastEvent();
    if (!last) {
      res.status(204).end();
      return;
    }
    res.json(last);
  });

  router.post('/api/party', (req, res) => {
    const body = req.body as Partial<PartySyncEvent> | undefined;
    if (!body || !Array.isArray(body.party)) {
      res.status(400).json({
        ok: false,
        error: 'Payload inválido: esperado JSON no formato PartySyncEvent com array "party".',
      });
      return;
    }

    const source: SyncSource =
      body.source && VALID_SOURCES.has(body.source) ? body.source : 'manual';

    const party = body.party.slice(0, 6).map((mon, idx) => normalizePokemon(mon, idx));
    const { changed, event } = store.updateParty(party, source, body.meta);

    res.json({
      ok: true,
      changed,
      event,
    });
  });

  router.post('/api/party/showdown', (req, res) => {
    let showdownText = '';
    let source: SyncSource = 'manual';
    let defaultLevel = 50;

    if (typeof req.body === 'string') {
      showdownText = req.body;
    } else if (req.body && typeof req.body === 'object') {
      showdownText = typeof req.body.text === 'string' ? req.body.text : '';
      if (req.body.source && VALID_SOURCES.has(req.body.source)) {
        source = req.body.source;
      }
      if (typeof req.body.defaultLevel === 'number' && Number.isFinite(req.body.defaultLevel)) {
        defaultLevel = req.body.defaultLevel;
      }
    }

    if (!showdownText.trim()) {
      res.status(400).json({
        ok: false,
        error: 'Texto Showdown vazio. Envie text/plain ou JSON { "text": "..." }.',
      });
      return;
    }

    const party = parseShowdownTeam(showdownText, {
      defaultLevel,
      idPrefix: 'showdown',
      minimalGrindingMode: true,
    });

    if (party.length === 0) {
      res.status(422).json({
        ok: false,
        error: 'Não foi possível extrair nenhum Pokémon válido do texto Showdown fornecido.',
      });
      return;
    }

    const { changed, event } = store.updateParty(party, source, {
      note: 'Imported via POST /api/party/showdown',
    });

    res.json({
      ok: true,
      changed,
      count: party.length,
      event,
    });
  });

  return router;
}
