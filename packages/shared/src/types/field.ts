export type GameType = 'Singles' | 'Doubles';

export type WeatherType =
  | 'None'
  | 'Sun'
  | 'Rain'
  | 'Sand'
  | 'Snow'
  | 'Harsh Sunshine'
  | 'Heavy Rain';

export type TerrainType =
  | 'None'
  | 'Electric'
  | 'Grassy'
  | 'Misty'
  | 'Psychic';

export interface PermanentFlagged<T> {
  type: T;
  isPermanent: boolean;
}

export interface PseudoWeatherEntry {
  active: boolean;
  isPermanent: boolean;
}

export type TailwindTarget = 'boss' | 'player' | 'both';

export interface HardcorePseudoWeather {
  trickRoom: PseudoWeatherEntry;
  tailwind: PseudoWeatherEntry & {
    appliesTo: TailwindTarget;
  };
  gravity: PseudoWeatherEntry;
  wonderRoom: PseudoWeatherEntry;
}

export interface SideConditionState {
  stealthRock: boolean;
  spikes: 0 | 1 | 2 | 3;
  reflect: boolean;
  lightScreen: boolean;
  auroraVeil: boolean;
}

export interface HardcoreFieldCondition {
  gameType: GameType;
  weather: PermanentFlagged<WeatherType>;
  terrain: PermanentFlagged<TerrainType>;
  pseudoWeather: HardcorePseudoWeather;
  sideConditions: {
    player: SideConditionState;
    boss: SideConditionState;
  };
}

export function createDefaultSideCondition(): SideConditionState {
  return {
    stealthRock: false,
    spikes: 0,
    reflect: false,
    lightScreen: false,
    auroraVeil: false,
  };
}

export function createDefaultFieldCondition(
  gameType: GameType = 'Singles',
): HardcoreFieldCondition {
  return {
    gameType,
    weather: { type: 'None', isPermanent: false },
    terrain: { type: 'None', isPermanent: false },
    pseudoWeather: {
      trickRoom: { active: false, isPermanent: false },
      tailwind: { active: false, isPermanent: false, appliesTo: 'boss' },
      gravity: { active: false, isPermanent: false },
      wonderRoom: { active: false, isPermanent: false },
    },
    sideConditions: {
      player: createDefaultSideCondition(),
      boss: createDefaultSideCondition(),
    },
  };
}

export function cloneFieldCondition(
  field: HardcoreFieldCondition,
): HardcoreFieldCondition {
  return {
    gameType: field.gameType,
    weather: { ...field.weather },
    terrain: { ...field.terrain },
    pseudoWeather: {
      trickRoom: { ...field.pseudoWeather.trickRoom },
      tailwind: { ...field.pseudoWeather.tailwind },
      gravity: { ...field.pseudoWeather.gravity },
      wonderRoom: { ...field.pseudoWeather.wonderRoom },
    },
    sideConditions: {
      player: { ...field.sideConditions.player },
      boss: { ...field.sideConditions.boss },
    },
  };
}

export interface PermanentBadgeSummary {
  label: string;
  kind: 'weather' | 'terrain' | 'pseudo';
}

export function getPermanentFieldBadges(
  field: HardcoreFieldCondition,
): PermanentBadgeSummary[] {
  const badges: PermanentBadgeSummary[] = [];
  if (field.weather.type !== 'None' && field.weather.isPermanent) {
    badges.push({ label: field.weather.type, kind: 'weather' });
  }
  if (field.terrain.type !== 'None' && field.terrain.isPermanent) {
    badges.push({ label: `${field.terrain.type} Terrain`, kind: 'terrain' });
  }
  if (field.pseudoWeather.trickRoom.active && field.pseudoWeather.trickRoom.isPermanent) {
    badges.push({ label: 'Trick Room', kind: 'pseudo' });
  }
  if (field.pseudoWeather.tailwind.active && field.pseudoWeather.tailwind.isPermanent) {
    badges.push({
      label: `Tailwind (${field.pseudoWeather.tailwind.appliesTo})`,
      kind: 'pseudo',
    });
  }
  if (field.pseudoWeather.gravity.active && field.pseudoWeather.gravity.isPermanent) {
    badges.push({ label: 'Gravity', kind: 'pseudo' });
  }
  if (field.pseudoWeather.wonderRoom.active && field.pseudoWeather.wonderRoom.isPermanent) {
    badges.push({ label: 'Wonder Room', kind: 'pseudo' });
  }
  return badges;
}
