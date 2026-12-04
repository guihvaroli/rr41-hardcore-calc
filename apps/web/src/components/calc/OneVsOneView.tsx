import { useMemo } from 'react';
import { Gauge } from 'lucide-react';
import type {
  BoostableStat,
  HardcoreFieldCondition,
  PokemonInstance,
  StatusCondition,
  TrainerBattle,
} from '@rr41/shared';
import { calculateOneVsOne } from '../../engine/damageEngine';
import {
  applyFighterOverride,
  type FighterOverride,
} from '../../hooks/useBattleState';
import { getPokemonSpriteCandidates } from '../../utils/sprites';
import { SpriteImage } from '../common/SpriteImage';
import { PokemonFighterCard } from './PokemonFighterCard';

interface OneVsOneViewProps {
  playerMon: PokemonInstance;
  boss: TrainerBattle;
  selectedBossIndex: number;
  onSelectBossIndex: (idx: number) => void;
  field: HardcoreFieldCondition;
  playerOverride?: FighterOverride;
  bossOverride?: FighterOverride;
  onChangeHpPercent: (side: 'player' | 'boss', monId: string, pct: number) => void;
  onChangeStatus: (
    side: 'player' | 'boss',
    monId: string,
    status: StatusCondition,
  ) => void;
  onChangeBoost: (
    side: 'player' | 'boss',
    monId: string,
    stat: BoostableStat,
    stage: number,
    baseBoosts?: PokemonInstance['boosts'],
  ) => void;
  onResetOverride: (side: 'player' | 'boss', monId: string) => void;
}

export function OneVsOneView({
  playerMon,
  boss,
  selectedBossIndex,
  onSelectBossIndex,
  field,
  playerOverride,
  bossOverride,
  onChangeHpPercent,
  onChangeStatus,
  onChangeBoost,
  onResetOverride,
}: OneVsOneViewProps) {
  const rawBossMon = boss.team[selectedBossIndex] ?? boss.team[0];

  const effectivePlayer = useMemo(
    () => applyFighterOverride(playerMon, playerOverride),
    [playerMon, playerOverride],
  );
  const effectiveBoss = useMemo(
    () => (rawBossMon ? applyFighterOverride(rawBossMon, bossOverride) : null),
    [rawBossMon, bossOverride],
  );

  const matchup = useMemo(() => {
    if (!effectiveBoss) return null;
    return calculateOneVsOne(effectivePlayer, effectiveBoss, field);
  }, [effectivePlayer, effectiveBoss, field]);

  if (!effectiveBoss || !matchup) {
    return (
      <div
        className="rounded-lg border border-dashed p-8 text-center text-sm"
        style={{
          borderColor: 'var(--border-default)',
          color: 'var(--text-muted)',
        }}
      >
        Este boss não possui Pokémon cadastrados.
      </div>
    );
  }

  const speedBadge =
    matchup.speed.relation === '>'
      ? {
          text: `${effectivePlayer.species} age primeiro`,
          symbol: '>',
          bg: 'var(--ok-bg)',
          border: 'var(--ok-border)',
          color: 'var(--ok-text)',
        }
      : matchup.speed.relation === '<'
        ? {
            text: `${effectiveBoss.species} age primeiro`,
            symbol: '<',
            bg: 'var(--danger-bg)',
            border: 'var(--danger-border)',
            color: 'var(--danger-text)',
          }
        : {
            text: 'Speed Tie (50/50)',
            symbol: '=',
            bg: 'var(--warn-bg)',
            border: 'var(--warn-border)',
            color: 'var(--warn-text)',
          };

  return (
    <div className="space-y-4">
      {/* Seletor limpo do Time do Boss */}
      <div className="space-y-1.5">
        <span
          className="text-[11px] font-bold tracking-wider uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          Oponente — Time de {boss.name}
        </span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {boss.team.map((mon, idx) => {
            const active = idx === selectedBossIndex;
            return (
              <button
                key={mon.id}
                type="button"
                onClick={() => onSelectBossIndex(idx)}
                className="flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition"
                style={{
                  backgroundColor: active
                    ? 'var(--accent-soft)'
                    : 'var(--bg-surface)',
                  borderColor: active
                    ? 'var(--accent)'
                    : 'var(--border-default)',
                  boxShadow: active
                    ? 'inset 0 2px 0 0 var(--accent)'
                    : 'var(--shadow-card)',
                }}
              >
                <SpriteImage
                  candidates={getPokemonSpriteCandidates(mon, true)}
                  alt={mon.species}
                  size={38}
                  animateFallback
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-1">
                    <span
                      className="truncate text-xs font-bold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {mon.species}
                    </span>
                    <span
                      className="font-mono text-[11px] tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Lv.{mon.level}
                    </span>
                  </div>
                  <p
                    className="mt-0.5 truncate text-[11px]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {mon.item || mon.ability || '—'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Comparador de Speed limpo */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-2.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-default)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <Gauge className="h-4 w-4" style={{ color: 'var(--accent)' }} />
          <div>
            <div className="flex items-baseline gap-2">
              <span
                className="text-xs font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                {effectivePlayer.species}
              </span>
              <span
                className="font-mono text-sm font-bold tabular-nums"
                style={{ color: 'var(--text-primary)' }}
              >
                {matchup.speed.player.effectiveSpeed} Spe
              </span>
            </div>
            {matchup.speed.player.modifiers.length > 0 && (
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {matchup.speed.player.modifiers.join(' · ')}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {matchup.speed.trickRoomActive && (
            <span
              className="rounded border px-2 py-0.5 text-[11px] font-bold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent-border)',
                color: 'var(--accent-text)',
              }}
            >
              Trick Room
            </span>
          )}
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
            style={{
              backgroundColor: speedBadge.bg,
              borderColor: speedBadge.border,
              color: speedBadge.color,
            }}
          >
            <span className="font-mono">{speedBadge.symbol}</span>
            {speedBadge.text}
          </span>
        </div>

        <div className="text-right">
          <div className="flex items-baseline justify-end gap-2">
            <span
              className="font-mono text-sm font-bold tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            >
              {matchup.speed.boss.effectiveSpeed} Spe
            </span>
            <span
              className="text-xs font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              {effectiveBoss.species}
            </span>
          </div>
          {matchup.speed.boss.modifiers.length > 0 && (
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {matchup.speed.boss.modifiers.join(' · ')}
            </p>
          )}
        </div>
      </div>

      {/* Dois cartões grandes e respiráveis lado a lado */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <PokemonFighterCard
          side="player"
          opponentName={effectiveBoss.species}
          mon={effectivePlayer}
          types={matchup.playerTypes}
          stats={matchup.playerStats}
          realCurrentHp={matchup.playerCurrentHp}
          realMaxHp={matchup.playerMaxHp}
          moves={matchup.playerMoves}
          overrideNote={matchup.playerOverrideNote}
          hasManualOverride={Boolean(playerOverride)}
          onChangeHpPercent={(pct) =>
            onChangeHpPercent('player', effectivePlayer.id, pct)
          }
          onChangeStatus={(st) => onChangeStatus('player', effectivePlayer.id, st)}
          onChangeBoost={(stat, stage) =>
            onChangeBoost(
              'player',
              effectivePlayer.id,
              stat,
              stage,
              effectivePlayer.boosts,
            )
          }
          onResetOverride={() => onResetOverride('player', effectivePlayer.id)}
        />

        <PokemonFighterCard
          side="boss"
          opponentName={effectivePlayer.species}
          mon={effectiveBoss}
          types={matchup.bossTypes}
          stats={matchup.bossStats}
          realCurrentHp={matchup.bossCurrentHp}
          realMaxHp={matchup.bossMaxHp}
          moves={matchup.bossMoves}
          overrideNote={matchup.bossOverrideNote}
          hasManualOverride={Boolean(bossOverride)}
          onChangeHpPercent={(pct) =>
            onChangeHpPercent('boss', effectiveBoss.id, pct)
          }
          onChangeStatus={(st) => onChangeStatus('boss', effectiveBoss.id, st)}
          onChangeBoost={(stat, stage) =>
            onChangeBoost('boss', effectiveBoss.id, stat, stage, effectiveBoss.boosts)
          }
          onResetOverride={() => onResetOverride('boss', effectiveBoss.id)}
        />
      </div>
    </div>
  );
}
