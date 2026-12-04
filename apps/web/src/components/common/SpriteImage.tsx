import { useEffect, useMemo, useState } from 'react';
import type { SpriteCandidate } from '../../utils/sprites';

// Cache de sessão para URLs que retornaram 404, evitando tentativas repetidas e flicker
const FAILED_URL_CACHE = new Set<string>();

interface SpriteImageProps {
  src?: string;
  candidates?: SpriteCandidate[];
  alt: string;
  size?: number;
  framed?: boolean;
  /** Quando true, aplica animação idle suave em CSS caso o sprite caia no fallback PNG estático */
  animateFallback?: boolean;
  className?: string;
}

export function SpriteImage({
  src,
  candidates,
  alt,
  size = 40,
  framed = false,
  animateFallback = false,
  className = '',
}: SpriteImageProps) {
  const list = useMemo<SpriteCandidate[]>(() => {
    if (candidates && candidates.length > 0) return candidates;
    if (src) return [{ url: src, isAnimatedGif: false, pixelated: true }];
    return [];
  }, [candidates, src]);

  const listKey = useMemo(() => list.map((c) => c.url).join('|'), [list]);

  const findFirstAvailable = (startFrom = 0) => {
    for (let i = startFrom; i < list.length; i++) {
      if (!FAILED_URL_CACHE.has(list[i].url)) return i;
    }
    return list.length;
  };

  const [idx, setIdx] = useState<number>(() => findFirstAvailable(0));

  useEffect(() => {
    setIdx(findFirstAvailable(0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey]);

  const active = list[idx];

  if (!active) {
    if (!framed) return null;
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold uppercase ${className}`}
        style={{
          width: size,
          height: size,
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-default)',
          color: 'var(--text-muted)',
        }}
        aria-label={alt}
      >
        {alt.slice(0, 2)}
      </div>
    );
  }

  const shouldIdleBob = animateFallback && !active.isAnimatedGif;

  const img = (
    <img
      src={active.url}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => {
        FAILED_URL_CACHE.add(active.url);
        setIdx(findFirstAvailable(idx + 1));
      }}
      className={`shrink-0 object-contain select-none ${
        shouldIdleBob ? 'pokemon-idle-bob' : ''
      } ${framed ? 'h-full w-full' : className}`}
      style={{
        width: framed ? undefined : size,
        height: framed ? undefined : size,
        imageRendering: active.pixelated ? 'pixelated' : 'auto',
      }}
    />
  );

  if (!framed) return img;

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border p-1 ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: 'var(--bg-app)',
        borderColor: 'var(--border-default)',
      }}
    >
      {img}
    </div>
  );
}
