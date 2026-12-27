export interface SpotCoord {
  x: number;
  y: number;
}

export const SPOT_MIN_BOUND = 18;
export const SPOT_MAX_BOUND = 82;
/**
 * Minimum center-to-center distance in percentage of the mining material container.
 * Buttons are 48px wide; on the smallest 224px rock container, 48px = 21.4%,
 * so 38% guarantees a crisp visible gap with zero overlap at every screen size.
 */
export const MIN_SPOT_SEPARATION_PCT = 38;

export function spotDistance(a: SpotCoord, b: SpotCoord): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function clampSpot(pos: SpotCoord): SpotCoord {
  return {
    x: Math.max(SPOT_MIN_BOUND, Math.min(SPOT_MAX_BOUND, Math.round(pos.x))),
    y: Math.max(SPOT_MIN_BOUND, Math.min(SPOT_MAX_BOUND, Math.round(pos.y))),
  };
}

export function spotsOverlap(
  a: SpotCoord,
  b: SpotCoord,
  minDistance = MIN_SPOT_SEPARATION_PCT
): boolean {
  return spotDistance(a, b) < minDistance;
}

const SAFE_CORNERS: SpotCoord[] = [
  { x: 22, y: 24 },
  { x: 78, y: 24 },
  { x: 22, y: 76 },
  { x: 78, y: 76 },
  { x: 20, y: 50 },
  { x: 80, y: 50 },
  { x: 50, y: 20 },
  { x: 50, y: 80 },
];

/**
 * Picks a safe spot inside [SPOT_MIN_BOUND, SPOT_MAX_BOUND] guaranteed not to overlap `avoid`.
 * If random samples do not satisfy `minDistance`, deterministically returns the furthest
 * safe perimeter candidate so two hit points can never collide.
 */
export function pickNonOverlappingSpot(
  avoid: SpotCoord | null,
  randFn: () => number = Math.random,
  minDistance = MIN_SPOT_SEPARATION_PCT
): SpotCoord {
  const span = SPOT_MAX_BOUND - SPOT_MIN_BOUND;
  if (!avoid) {
    return clampSpot({
      x: 24 + randFn() * 52,
      y: 24 + randFn() * 52,
    });
  }

  for (let attempt = 0; attempt < 24; attempt++) {
    const candidate = clampSpot({
      x: SPOT_MIN_BOUND + randFn() * span,
      y: SPOT_MIN_BOUND + randFn() * span,
    });
    if (spotDistance(candidate, avoid) >= minDistance) {
      return candidate;
    }
  }

  // Deterministic furthest fallback — never overlaps avoid
  let best = SAFE_CORNERS[0];
  let bestDist = spotDistance(best, avoid);
  for (const corner of SAFE_CORNERS) {
    const dist = spotDistance(corner, avoid);
    if (dist > bestDist) {
      bestDist = dist;
      best = corner;
    }
  }
  return { ...best };
}
