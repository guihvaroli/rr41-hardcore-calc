import { Grid3X3, Swords } from 'lucide-react';
import { getPermanentFieldBadges, type TrainerBattle } from '@rr41/shared';
import { SpriteImage } from '../common/SpriteImage';

export type CalcViewMode = '1v1' | 'matrix';

interface WorkspaceHeaderProps {
  boss: TrainerBattle;
  viewMode: CalcViewMode;
  onChangeViewMode: (mode: CalcViewMode) => void;
}

export function WorkspaceHeader({
  boss,
  viewMode,
  onChangeViewMode,
}: WorkspaceHeaderProps) {
  const permBadges = getPermanentFieldBadges(boss.fieldConditions);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <SpriteImage
            src={boss.spriteUrl}
            alt={boss.name}
            size={56}
            framed
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                className="text-xl font-bold tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {boss.name}
              </h2>

              <span
                className="rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                }}
              >
                Cap {boss.levelCap}
              </span>

              {permBadges.map((badge) => (
                <span
                  key={badge.label}
                  className="rounded px-2 py-0.5 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-text)',
                    border: '1px solid var(--accent-border)',
                  }}
                >
                  Permanente: {badge.label}
                </span>
              ))}
            </div>

            <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              #{String(boss.order).padStart(2, '0')} · {boss.split} · {boss.location} ·{' '}
              {boss.format} ({boss.team.length} Pokémon)
            </p>
          </div>
        </div>

        {/* Alternância de Abas Clean */}
        <div
          className="inline-flex shrink-0 rounded-lg border p-1"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('1v1')}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition"
            style={{
              backgroundColor: viewMode === '1v1' ? 'var(--accent)' : 'transparent',
              color: viewMode === '1v1' ? 'var(--accent-on)' : 'var(--text-secondary)',
            }}
          >
            <Swords className="h-3.5 w-3.5" />
            1v1 Detalhado
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('matrix')}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition"
            style={{
              backgroundColor: viewMode === 'matrix' ? 'var(--accent)' : 'transparent',
              color: viewMode === 'matrix' ? 'var(--accent-on)' : 'var(--text-secondary)',
            }}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            Matriz 6v6
          </button>
        </div>
      </div>

      {/* Nota tática editorial discreta */}
      {boss.notes && (
        <div
          className="rounded-r-md border-l-[3px] px-3.5 py-2 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderLeftColor: 'var(--accent)',
            borderTop: '1px solid var(--border-subtle)',
            borderRight: '1px solid var(--border-subtle)',
            borderBottom: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          {boss.notes}
        </div>
      )}
    </div>
  );
}
