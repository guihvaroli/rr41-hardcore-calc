import type { StatsTable } from '@rr41/shared';

export type PokemonTypeName =
  | 'Normal'
  | 'Fire'
  | 'Water'
  | 'Electric'
  | 'Grass'
  | 'Ice'
  | 'Fighting'
  | 'Poison'
  | 'Ground'
  | 'Flying'
  | 'Psychic'
  | 'Bug'
  | 'Rock'
  | 'Ghost'
  | 'Dragon'
  | 'Dark'
  | 'Steel'
  | 'Fairy';

export interface RR41SpeciesOverride {
  types?: [PokemonTypeName] | [PokemonTypeName, PokemonTypeName];
  baseStats?: Partial<StatsTable>;
  note?: string;
}

export interface RR41CustomAbilityEffect {
  /** Ability equivalente no motor padrão do @smogon/calc (opcional). */
  calcFallbackAbility?: string;
  /** Multiplicador ofensivo determinístico aplicado sobre o dano calculado (opcional). */
  damageMultiplier?: {
    category?: 'Physical' | 'Special' | 'Any';
    moveTypes?: PokemonTypeName[];
    factor: number;
  };
  /** Multiplicador de Speed condicional (opcional). */
  speedMultiplier?: number;
  description: string;
}

/**
 * Overrides representativos do Pokémon Radical Red 4.1.
 * Estrutura declarativa pensada para receber novos buffs/retypings do RR 4.1
 * sem tocar na UI ou no núcleo do @smogon/calc.
 */
export const RR41_SPECIES_OVERRIDES: Record<string, RR41SpeciesOverride> = {
  Luxray: {
    types: ['Electric', 'Dark'],
    baseStats: { spe: 80 },
    note: 'RR 4.1: Electric/Dark, Base Speed 80',
  },
  Electivire: {
    types: ['Electric', 'Fighting'],
    baseStats: { atk: 123, spe: 100 },
    note: 'RR 4.1: Electric/Fighting, Base Speed 100',
  },
  Golduck: {
    types: ['Water', 'Psychic'],
    baseStats: { spa: 105, spe: 95 },
    note: 'RR 4.1: Water/Psychic, Base SpA 105 / Spe 95',
  },
  Sunflora: {
    types: ['Grass', 'Fire'],
    baseStats: { hp: 95, spa: 135, spe: 55 },
    note: 'RR 4.1: Grass/Fire, Base SpA 135',
  },
  Samurott: {
    types: ['Water', 'Steel'],
    baseStats: { atk: 108, spe: 85 },
    note: 'RR 4.1: Water/Steel, Base Spe 85',
  },
  Rapidash: {
    types: ['Fire', 'Fairy'],
    note: 'RR 4.1: Fire/Fairy',
  },
  Mightyena: {
    baseStats: { atk: 105, spe: 85 },
    note: 'RR 4.1: Base Atk 105 / Spe 85',
  },
  Vikavolt: {
    baseStats: { spe: 65 },
    note: 'RR 4.1: Base Speed 65',
  },
  Arbok: {
    types: ['Poison', 'Dark'],
    baseStats: { hp: 75, atk: 105, spe: 90 },
    note: 'RR 4.1: Poison/Dark, buffed stats',
  },
  Ledian: {
    types: ['Bug', 'Fighting'],
    baseStats: { atk: 90, spe: 95 },
    note: 'RR 4.1: Bug/Fighting, Base Atk 90',
  },
};

/**
 * Abilities customizadas ou modificadas do Radical Red 4.1 que não existem
 * nativamente no @smogon/calc (Gen 9 vanilla).
 */
export const RR41_CUSTOM_ABILITIES: Record<string, RR41CustomAbilityEffect> = {
  'Feline Prowess': {
    damageMultiplier: { category: 'Special', factor: 2.0 },
    description: 'RR 4.1: Dobra o Special Attack efetivo (equivalente especial de Huge Power).',
  },
  'Sage Power': {
    damageMultiplier: { category: 'Special', factor: 1.5 },
    description: 'RR 4.1: 1.5x Special Attack (equivalente especial de Gorilla Tactics).',
  },
  'Bull Rush': {
    damageMultiplier: { category: 'Physical', factor: 1.2 },
    speedMultiplier: 1.5,
    description: 'RR 4.1: +20% Atk e +50% Speed no primeiro turno em campo.',
  },
  'Fatal Precision': {
    calcFallbackAbility: 'Neuroforce',
    description: 'RR 4.1: Golpes super efetivos nunca erram e causam +20% de dano.',
  },
  'Bad Company': {
    calcFallbackAbility: 'Rock Head',
    description: 'RR 4.1: Impede recuo e quedas próprias de stats.',
  },
  Striker: {
    damageMultiplier: { category: 'Physical', factor: 1.3 },
    description: 'RR 4.1: +30% de dano em golpes de chute.',
  },
  'Blazing Soul': {
    description: 'RR 4.1: Prioridade +1 em golpes Fire com HP cheio (equivalente Fire de Gale Wings).',
  },
};

export function getSpeciesOverride(species: string): RR41SpeciesOverride | undefined {
  return RR41_SPECIES_OVERRIDES[species];
}

export function getCustomAbilityEffect(ability: string): RR41CustomAbilityEffect | undefined {
  if (!ability) return undefined;
  return RR41_CUSTOM_ABILITIES[ability];
}

export function mergeBaseStats(
  original: StatsTable,
  partial?: Partial<StatsTable>,
): StatsTable {
  if (!partial) return { ...original };
  return {
    hp: partial.hp ?? original.hp,
    atk: partial.atk ?? original.atk,
    def: partial.def ?? original.def,
    spa: partial.spa ?? original.spa,
    spd: partial.spd ?? original.spd,
    spe: partial.spe ?? original.spe,
  };
}
