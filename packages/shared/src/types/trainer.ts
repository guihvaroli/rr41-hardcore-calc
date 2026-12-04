import type { GameType, HardcoreFieldCondition } from './field.js';
import type { PokemonInstance } from './pokemon.js';

export type StarterType = 'fire' | 'water' | 'grass';

export interface TrainerBattle {
  id: string;
  order: number;
  name: string;
  split: string;
  location: string;
  levelCap: number;
  format: GameType;
  fieldConditions: HardcoreFieldCondition;
  notes: string;
  team: PokemonInstance[];
  spriteUrl?: string;
  /** Quando definido, esta batalha de Rival só ocorre se o jogador escolher este tipo de inicial. */
  playerStarter?: StarterType;
  isCustom?: boolean;
}

export type BossFilterStatus = 'all' | 'pending' | 'defeated';
