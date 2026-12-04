import {
  createDefaultBoosts,
  createDefaultEvs,
  createDefaultIvs,
  type PartySyncEvent,
  type PokemonInstance,
} from '@rr41/shared';
import { loadBridgeConfig } from '../config.js';

const config = loadBridgeConfig();
const BASE_URL = `http://${config.host}:${config.port}`;

function buildBaseParty(): PokemonInstance[] {
  return [
    {
      id: 'sim-0-meowscarada',
      slot: 0,
      species: 'Floragato',
      nickname: 'Zorro',
      level: 27,
      gender: 'M',
      ability: 'Protean',
      item: 'Miracle Seed',
      nature: 'Jolly',
      ivs: createDefaultIvs(),
      evs: createDefaultEvs(),
      moves: ['Magical Leaf', 'Bite', 'Quick Attack', 'U-turn'],
      currentHp: 74,
      maxHp: 74,
      status: null,
      boosts: createDefaultBoosts(),
      rrFlags: { minimalGrindingMode: true },
    },
    {
      id: 'sim-1-luxray',
      slot: 1,
      species: 'Luxio',
      nickname: 'Volt',
      level: 27,
      gender: 'F',
      ability: 'Intimidate',
      item: 'Magnet',
      nature: 'Adamant',
      ivs: createDefaultIvs(),
      evs: createDefaultEvs(),
      moves: ['Spark', 'Bite', 'Ice Fang', 'Volt Switch'],
      currentHp: 73,
      maxHp: 73,
      status: null,
      boosts: createDefaultBoosts(),
      rrFlags: { minimalGrindingMode: true },
    },
    {
      id: 'sim-2-gyarados',
      slot: 2,
      species: 'Gyarados',
      nickname: 'Leviathan',
      level: 27,
      gender: 'M',
      ability: 'Intimidate',
      item: 'Oran Berry',
      nature: 'Adamant',
      ivs: createDefaultIvs(),
      evs: createDefaultEvs(),
      moves: ['Waterfall', 'Bite', 'Ice Fang', 'Dragon Dance'],
      currentHp: 93,
      maxHp: 93,
      status: null,
      boosts: createDefaultBoosts(),
      rrFlags: { minimalGrindingMode: true },
    },
    {
      id: 'sim-3-lanturn',
      slot: 3,
      species: 'Lanturn',
      nickname: 'Farol',
      level: 27,
      gender: 'F',
      ability: 'Volt Absorb',
      item: 'Sitrus Berry',
      nature: 'Modest',
      ivs: createDefaultIvs(),
      evs: createDefaultEvs(),
      moves: ['Volt Switch', 'Scald', 'Ice Beam', 'Thunder Wave'],
      currentHp: 109,
      maxHp: 109,
      status: null,
      boosts: createDefaultBoosts(),
      rrFlags: { minimalGrindingMode: true },
    },
    {
      id: 'sim-4-clodsire',
      slot: 4,
      species: 'Clodsire',
      nickname: 'Lama',
      level: 27,
      gender: 'M',
      ability: 'Water Absorb',
      item: 'Black Sludge',
      nature: 'Careful',
      ivs: createDefaultIvs(),
      evs: createDefaultEvs(),
      moves: ['Mud Shot', 'Poison Jab', 'Toxic', 'Recover'],
      currentHp: 112,
      maxHp: 112,
      status: null,
      boosts: createDefaultBoosts(),
      rrFlags: { minimalGrindingMode: true },
    },
    {
      id: 'sim-5-breloom',
      slot: 5,
      species: 'Breloom',
      nickname: 'Tyson',
      level: 27,
      gender: 'M',
      ability: 'Technician',
      item: 'Loaded Dice',
      nature: 'Jolly',
      ivs: createDefaultIvs(),
      evs: createDefaultEvs(),
      moves: ['Bullet Seed', 'Mach Punch', 'Rock Tomb', 'Spore'],
      currentHp: 73,
      maxHp: 73,
      status: null,
      boosts: createDefaultBoosts(),
      rrFlags: { minimalGrindingMode: true },
    },
  ];
}

const BENCH_POKEMON: PokemonInstance[] = [
  {
    id: 'sim-bench-boltund',
    slot: 5,
    species: 'Boltund',
    nickname: 'Flash',
    level: 27,
    gender: 'M',
    ability: 'Strong Jaw',
    item: 'Choice Band',
    nature: 'Jolly',
    ivs: createDefaultIvs(),
    evs: createDefaultEvs(),
    moves: ['Thunder Fang', 'Crunch', 'Fire Fang', 'Volt Switch'],
    currentHp: 78,
    maxHp: 78,
    status: null,
    boosts: createDefaultBoosts(),
    rrFlags: { minimalGrindingMode: true },
  },
  {
    id: 'sim-bench-raichu-alola',
    slot: 5,
    species: 'Raichu-Alola',
    nickname: 'Surfer',
    level: 34,
    gender: 'F',
    ability: 'Surge Surfer',
    item: 'Life Orb',
    nature: 'Timid',
    ivs: createDefaultIvs(),
    evs: createDefaultEvs(),
    moves: ['Rising Voltage', 'Psyshock', 'Grass Knot', 'Fake Out'],
    currentHp: 90,
    maxHp: 90,
    status: null,
    boosts: createDefaultBoosts(),
    rrFlags: { minimalGrindingMode: true },
  },
];

function cloneParty(party: PokemonInstance[]): PokemonInstance[] {
  return party.map((m) => ({
    ...m,
    ivs: { ...m.ivs },
    evs: { ...m.evs },
    moves: [...m.moves],
    boosts: { ...m.boosts },
    rrFlags: { ...m.rrFlags },
  }));
}

async function waitForBridge(maxAttempts = 20): Promise<boolean> {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`${BASE_URL}/health`);
      if (res.ok) return true;
    } catch {
      // bridge ainda subindo
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

async function pushParty(party: PokemonInstance[], note: string): Promise<void> {
  const payload: PartySyncEvent = {
    timestamp: new Date().toISOString(),
    source: 'simulator',
    party,
    meta: { note },
  };

  const res = await fetch(`${BASE_URL}/api/party`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }
  console.log(`[SIM] ${note}`);
}

async function main() {
  console.log(`[SIM] Aguardando bridge em ${BASE_URL}...`);
  const ready = await waitForBridge();
  if (!ready) {
    console.error(`[SIM] Não foi possível conectar ao bridge em ${BASE_URL}.`);
    process.exit(1);
  }

  let party = buildBaseParty();
  let step = 0;
  let benchIdx = 0;

  await pushParty(party, 'Tick #0 — Party inicial carregada (Level Cap 27 / Misty)');

  const intervalMs = config.simulatorIntervalMs;
  console.log(`[SIM] Enviando mutações determinísticas a cada ${intervalMs / 1000}s...`);

  setInterval(async () => {
    step += 1;
    const next = cloneParty(party);
    const phase = step % 6;
    let note = '';

    switch (phase) {
      case 1: {
        // Dano no HP do lead (Floragato)
        next[0].currentHp = Math.max(1, Math.round(next[0].maxHp * 0.54));
        note = `Tick #${step} — ${next[0].species} tomou dano (${next[0].currentHp}/${next[0].maxHp} HP)`;
        break;
      }
      case 2: {
        // Troca de item no Gyarados para Choice Scarf (impacta Speed Comparator!)
        const nextItem = next[2].item === 'Choice Scarf' ? 'Wacan Berry' : 'Choice Scarf';
        next[2].item = nextItem;
        note = `Tick #${step} — ${next[2].species} equipou ${nextItem}`;
        break;
      }
      case 3: {
        // Aplicação de status (paralisia no Luxio)
        next[1].status = next[1].status === 'par' ? 'brn' : 'par';
        note = `Tick #${step} — ${next[1].species} recebeu status ${next[1].status.toUpperCase()}`;
        break;
      }
      case 4: {
        // Level up progressivo (27 -> 34 para testar Lt. Surge, depois volta para 27)
        const targetLevel = next[0].level >= 34 ? 27 : Math.min(34, next[0].level + 2);
        for (const mon of next) {
          mon.level = targetLevel;
        }
        note = `Tick #${step} — Party subiu para Nível ${targetLevel}`;
        break;
      }
      case 5: {
        // Troca do slot 6 por um Pokémon do PC (bench)
        const incoming = BENCH_POKEMON[benchIdx % BENCH_POKEMON.length];
        benchIdx += 1;
        next[5] = {
          ...incoming,
          slot: 5,
          level: next[0].level,
          ivs: { ...incoming.ivs },
          evs: { ...incoming.evs },
          moves: [...incoming.moves],
          boosts: { ...incoming.boosts },
          rrFlags: { ...incoming.rrFlags },
        };
        note = `Tick #${step} — Slot 6 trocado no PC para ${incoming.species} (${incoming.ability})`;
        break;
      }
      case 0:
      default: {
        // Cura completa no Pokémon Center e volta Breloom no slot 6
        const reset = buildBaseParty();
        const currentLvl = next[0].level;
        for (const mon of reset) {
          mon.level = currentLvl;
        }
        party = reset;
        try {
          await pushParty(party, `Tick #${step} — Cura no Pokémon Center (HP 100%, status limpo)`);
        } catch (err) {
          console.error('[SIM] Falha ao enviar atualização:', err);
        }
        return;
      }
    }

    party = next;
    try {
      await pushParty(party, note);
    } catch (err) {
      console.error('[SIM] Falha ao enviar atualização:', err);
    }
  }, intervalMs);
}

void main();
