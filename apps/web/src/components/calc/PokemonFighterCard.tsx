import { RotateCcw } from 'lucide-react';
import type {
  BoostableStat,
  PokemonInstance,
  StatsTable,
  StatusCondition,
} from '@rr41/shared';
import type { MoveCalcSummary } from '../../engine/damageEngine';
import { getPokemonSpriteCandidates } from '../../utils/sprites';
import { getTypeDotColor, STATUS_COLORS } from '../../utils/typeColors';
import { SpriteImage } from '../common/SpriteImage';
import { MoveResultRow } from './MoveResultRow';

interface PokemonFighterCardProps {
  side: 'player' | 'boss';
  opponentName: string;
  mon: PokemonInstance;
  types: string[];
  stats: StatsTable;
  realCurrentHp: number;
  realMaxHp: number;
  moves: MoveCalcSummary[];
  overrideNote?: string;
  hasManualOverride: boolean;
  onChangeHpPercent: (pct: number) => void;
  onChangeStatus: (status: StatusCondition) => void;
  onChangeBoost: (stat: BoostableStat, stage: number) => void;
  onResetOverride: () => void;
}

const BOOST_STATS: Array<[BoostableStat, string]> = [
  ['atk', 'Atk'],
  ['def', 'Def'],
  ['spa', 'SpA'],
  ['spd', 'SpD'],
  ['spe', 'Spe'],
];

const BOOST_STAGES = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];

const STATUSES: Array<{ value: StatusCondition; label: string }> = [
  { value: null, label: 'OK' },
  { value: 'brn', label: 'BRN' },
  { value: 'par', label: 'PAR' },
  { value: 'psn', label: 'PSN' },
  { value: 'tox', label: 'TOX' },
  { value: 'slp', label: 'SLP' },
  { value: 'frz', label: 'FRZ' },
];

export function PokemonFighterCard({
  side,
  opponentName,
  mon,
  types,
  stats,
  realCurrentHp,
  realMaxHp,
  moves,
  overrideNote,
  hasManualOverride,
  onChangeHpPercent,
  onChangeStatus,
  onChangeBoost,
  onResetOverride,
}: PokemonFighterCardProps) {
  const hpPct =
    realMaxHp > 0
      ? Math.max(0, Math.min(100, Math.round((realCurrentHp / realMaxHp) * 100)))
      : 100;

  return (
    <section
      className="flex flex-col overflow-hidden rounded-xl border"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-strong)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* 1. Cabeçalho do Pokémon */}
      <div
        className="border-b px-4 py-3.5"
        style={{ borderColor: 'var(--border-default)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <SpriteImage
              candidates={getPokemonSpriteCandidates(mon, true)}
              alt={mon.species}
              size={64}
              framed
              animateFallback
            />
            <div className="min-w-0 flex-1">
              <span
                className="text-[10px] font-bold tracking-wider uppercase"
                style={{
                  color: side === 'player' ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                {side === 'player'
                  ? `Seu Ataque → ${opponentName}`
                  : `Ameaça do Boss → ${opponentName}`}
              </span>

              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h3
                  className="text-lg font-bold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {mon.species}
                </h3>
                <span
                  className="font-mono text-xs font-semibold tabular-nums"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Lv.{mon.level}
                </span>
                <div className="flex items-center gap-1.5">
                  {types.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--border-default)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: getTypeDotColor(t) }}
                      />
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {mon.ability || 'Sem ability'} ·{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {mon.item || 'Sem item'}
                </strong>{' '}
                · {mon.nature}
              </p>
            </div>
          </div>

          {hasManualOverride && (
            <button
              type="button"
              onClick={onResetOverride}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition hover:opacity-80"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-default)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw className="h-3 w-3" />
              Limpar
            </button>
          )}
        </div>

        {overrideNote && (
          <p
            className="mt-2 inline-block rounded px-2 py-0.5 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-text)',
            }}
          >
            {overrideNote}
          </p>
        )}
      </div>

      {/* 2. Golpes & Dano (foco visual principal!) */}
      <div
        className="flex-1 divide-y px-4 py-2"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {moves.length === 0 ? (
          <p
            className="py-6 text-center text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            Nenhum golpe cadastrado neste Pokémon.
          </p>
        ) : (
          moves.map((mv, idx) => (
            <div
              key={`${mv.moveName}-${idx}`}
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <MoveResultRow
                move={mv}
                perspective={side === 'player' ? 'offense' : 'threat'}
              />
            </div>
          ))
        )}
      </div>

      {/* 3. Ajustes de Turno (HP%, Status e Boosts) — limpo e organizado na base */}
      <div
        className="space-y-3 border-t px-4 py-3"
        style={{
          backgroundColor: 'var(--bg-app)',
          borderColor: 'var(--border-default)',
        }}
      >
        {/* HP% + Status */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-[190px] flex-1 items-center gap-2.5">
            <span
              className="text-[11px] font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              HP
            </span>
            <input
              type="range"
              min={1}
              max={100}
              value={Math.max(1, hpPct)}
              onChange={(e) => onChangeHpPercent(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer"
              style={{ accentColor: 'var(--accent)' }}
            />
            <span
              className="w-24 text-right font-mono text-[11px] font-semibold tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            >
              {realCurrentHp}/{realMaxHp} ({hpPct}%)
            </span>
          </div>

          <div className="flex items-center gap-1">
            {STATUSES.map((st) => {
              const active = mon.status === st.value;
              const pillStyle =
                st.value && active
                  ? {
                      backgroundColor: STATUS_COLORS[st.value].bg,
                      borderColor: STATUS_COLORS[st.value].bg,
                      color: STATUS_COLORS[st.value].text,
                    }
                  : active
                    ? {
                        backgroundColor: 'var(--text-primary)',
                        borderColor: 'var(--text-primary)',
                        color: 'var(--bg-surface)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-default)',
                        color: 'var(--text-muted)',
                      };

              return (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => onChangeStatus(st.value)}
                  className="rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold transition"
                  style={pillStyle}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Boosts em uma fileira super limpa */}
        <div className="grid grid-cols-5 gap-2">
          {BOOST_STATS.map(([stat, label]) => {
            const stage = mon.boosts[stat];
            const isModified = stage !== 0;

            return (
              <label key={stat} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between text-[11px]">
                  <span
                    className="font-semibold"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {label}
                  </span>
                  <span
                    className="font-mono text-[10px] tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {stats[stat]}
                  </span>
                </div>
                <select
                  value={stage}
                  onChange={(e) => onChangeBoost(stat, Number(e.target.value))}
                  className="w-full rounded-md border px-1.5 py-1 font-mono text-xs font-semibold tabular-nums focus:outline-none"
                  style={{
                    backgroundColor: isModified
                      ? 'var(--accent-soft)'
                      : 'var(--bg-surface)',
                    borderColor: isModified
                      ? 'var(--accent)'
                      : 'var(--border-default)',
                    color: isModified
                      ? 'var(--accent-text)'
                      : 'var(--text-primary)',
                  }}
                >
                  {BOOST_STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s > 0 ? `+${s}` : s === 0 ? '0' : String(s)}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>
      </div>
    </section>
  );
}
