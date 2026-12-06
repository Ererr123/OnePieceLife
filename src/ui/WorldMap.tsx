import { memo, useMemo } from 'react';
import { nextRandom } from '../engine/rng';

/*
 * An original, hand-drawn-style chart of the One Piece world for the page
 * background: the Red Line running north–south, the Grand Line east–west
 * between the two Calm Belts, and the four Blues in the quadrants
 * (North Blue top-left, East Blue top-right, West Blue bottom-left, South
 * Blue bottom-right; Paradise is the half of the Grand Line between East and
 * South Blue). It pans slowly, like the anime openings, unless the player
 * prefers reduced motion.
 */

const W = 1600;
const H = 1000;
const MID_X = 800;
const MID_Y = 500;
const GRAND_LINE = 70; // half-height of the Grand Line band
const CALM_BELT = 55;
const RED_LINE = 34; // half-width of the Red Line

/** Seeded random so the islands are the same every visit. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    const [value, next] = nextRandom(s);
    s = next;
    return value;
  };
}

/** A lumpy closed island outline around (cx, cy). */
function islandPath(rand: () => number, cx: number, cy: number, r: number): string {
  const n = 9 + Math.floor(rand() * 5);
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.6 + rand() * 0.55);
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8] as const;
  });
  // Smooth with quadratic curves through the midpoints.
  const mid = (i: number) => {
    const p = pts[i % n]!;
    const q = pts[(i + 1) % n]!;
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as const;
  };
  let d = `M${mid(0)[0].toFixed(1)},${mid(0)[1].toFixed(1)}`;
  for (let i = 1; i <= n; i++) {
    const c = pts[i % n]!;
    const m = mid(i);
    d += ` Q${c[0].toFixed(1)},${c[1].toFixed(1)} ${m[0].toFixed(1)},${m[1].toFixed(1)}`;
  }
  return `${d}Z`;
}

/** The jagged Red Line continent. */
function redLinePath(rand: () => number): string {
  const left: string[] = [];
  const right: string[] = [];
  for (let y = -20; y <= H + 20; y += 25) {
    left.push(`${(MID_X - RED_LINE + (rand() - 0.5) * 16).toFixed(1)},${y}`);
    right.push(`${(MID_X + RED_LINE + (rand() - 0.5) * 16).toFixed(1)},${y}`);
  }
  return `M${left.join(' L')} L${right.reverse().join(' L')}Z`;
}

interface Island {
  d: string;
}

function makeIslands(): Island[] {
  const rand = seeded(1522);
  const islands: Island[] = [];
  const place = (x0: number, x1: number, y0: number, y1: number, count: number, size: [number, number]) => {
    for (let i = 0; i < count; i++) {
      const x = x0 + rand() * (x1 - x0);
      const y = y0 + rand() * (y1 - y0);
      if (Math.abs(x - MID_X) < RED_LINE + 30) continue; // keep clear of the Red Line
      islands.push({ d: islandPath(rand, x, y, size[0] + rand() * (size[1] - size[0])) });
    }
  };
  // The four Blues: a few large islands and scattered small ones.
  const top = [60, MID_Y - GRAND_LINE - CALM_BELT - 40] as const;
  const bottom = [MID_Y + GRAND_LINE + CALM_BELT + 40, H - 60] as const;
  for (const [y0, y1] of [top, bottom]) {
    place(60, MID_X - 80, y0, y1, 8, [7, 20]);
    place(MID_X + 80, W - 60, y0, y1, 8, [7, 20]);
  }
  // The Grand Line: a chain of islands along the route.
  place(40, W - 40, MID_Y - GRAND_LINE + 18, MID_Y + GRAND_LINE - 18, 20, [5, 13]);
  return islands;
}

function rhumbLines(cx: number, cy: number): string {
  return Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `M${cx},${cy} L${(cx + Math.cos(a) * 2400).toFixed(0)},${(cy + Math.sin(a) * 2400).toFixed(0)}`;
  }).join(' ');
}

function CompassRose({ x, y, r }: { x: number; y: number; r: number }) {
  const point = (angle: number, len: number, wide: number) => {
    const a = (angle * Math.PI) / 180;
    const tip = [x + Math.sin(a) * len, y - Math.cos(a) * len];
    const l = [x + Math.sin(a - Math.PI / 2) * wide, y - Math.cos(a - Math.PI / 2) * wide];
    const rt = [x + Math.sin(a + Math.PI / 2) * wide, y - Math.cos(a + Math.PI / 2) * wide];
    return `M${l.join(',')} L${tip.join(',')} L${rt.join(',')}Z`;
  };
  return (
    <g className="map-ink">
      <circle cx={x} cy={y} r={r * 1.05} fill="none" strokeWidth={1.5} />
      <circle cx={x} cy={y} r={r * 0.92} fill="none" strokeWidth={0.75} />
      {[45, 135, 225, 315].map((a) => (
        <path key={a} d={point(a, r * 0.62, r * 0.09)} className="map-rose-minor" />
      ))}
      {[0, 90, 180, 270].map((a) => (
        <path key={a} d={point(a, r, r * 0.13)} className={a === 0 ? 'map-rose-north' : 'map-rose-major'} />
      ))}
      <text x={x} y={y - r * 1.15} textAnchor="middle" className="map-label" fontSize={r * 0.32}>
        N
      </text>
    </g>
  );
}

/** A billowing square sail on a mast at x, bulging toward the bow (left). */
function squareSail(x: number, top: number, bottom: number, half: number): string {
  const mid = (top + bottom) / 2;
  return `M${x - half},${top} L${x + half},${top} Q${x + half - 3},${mid} ${x + half},${bottom} L${x - half},${bottom} Q${x - half - 6},${mid} ${x - half},${top}Z`;
}

/**
 * A three-masted pirate ship (side view, sailing left) that cruises along
 * the Grand Line, rocking gently on the waves.
 */
function Ship() {
  const FORE = -14;
  const MAIN = 3;
  const MIZZEN = 21;
  return (
    <g className="map-ship">
      <g transform={`translate(0 ${MID_Y + 4}) scale(0.95)`}>
        <g className="map-ship-bob">
          {/* Wake and bow wave */}
          <path d="M34,6 Q46,3 58,7 M36,10 Q52,8 70,12 M-32,4 Q-38,1 -42,5" className="map-ship-wake" />

          {/* Rigging (behind the sails) */}
          <path
            d={`M-47,-16 L${FORE},-47 L${MAIN},-56 L${MIZZEN},-42 L31,-13 M-47,-16 L${FORE},-20`}
            className="map-ship-rigging"
          />

          {/* Masts and bowsprit */}
          <path
            d={`M${FORE},-6 L${FORE},-48 M${MAIN},-6 L${MAIN},-57 M${MIZZEN},-13 L${MIZZEN},-43 M-29,-7 L-48,-16`}
            className="map-ship-spar"
          />

          {/* Sails */}
          <path d="M-46,-16 L-16,-44 L-17,-12Z" className="map-ship-sail" />
          <path d={squareSail(FORE, -44, -33, 9)} className="map-ship-sail" />
          <path d={squareSail(FORE, -31, -16, 11)} className="map-ship-sail" />
          <path d={squareSail(MAIN, -53, -41, 10)} className="map-ship-sail" />
          <path d={squareSail(MAIN, -39, -20, 13)} className="map-ship-sail" />
          <path d={`M${MIZZEN},-41 L${MIZZEN + 13},-17 L${MIZZEN},-17Z`} className="map-ship-sail" />
          {/* A crossbones mark on the main course */}
          <path d={`M${MAIN - 5},-34 L${MAIN + 5},-25 M${MAIN + 5},-34 L${MAIN - 5},-25`} className="map-ship-mark" />

          {/* Pirate flag at the main masthead */}
          <path d={`M${MAIN},-57 L${MAIN + 13},-59 Q${MAIN + 10},-55 ${MAIN + 14},-51 L${MAIN},-51Z`} className="map-ship-flag" />
          <circle cx={MAIN + 6} cy={-55} r={1.6} className="map-ship-flag-skull" />

          {/* Hull: beak at the bow, raised stern castle */}
          <path d="M-37,-9 L-28,-6 L17,-6 L17,-13 L32,-13 L30,2 Q23,10 4,10 Q-16,10 -24,4Z" className="map-ship-hull" />
          <path d="M-26,-1 L30,-1" className="map-ship-wale" />
          <path d="M18,-10 L31,-10" className="map-ship-wale" />
          {[-16, -8, 0, 8].map((x) => (
            <rect key={x} x={x} y={-5} width={3} height={2.5} className="map-ship-port" />
          ))}
          <path d="M-31,4 Q2,13 33,3" className="map-ship-waterline" />
        </g>
      </g>
    </g>
  );
}

export const WorldMap = memo(function WorldMap() {
  const islands = useMemo(makeIslands, []);
  const redLine = useMemo(() => redLinePath(seeded(1500)), []);
  const label = (text: string, x: number, y: number, size = 34, extra = {}) => (
    <text x={x} y={y} textAnchor="middle" className="map-label" fontSize={size} {...extra}>
      {text}
    </text>
  );

  return (
    <div className="world-map" aria-hidden="true">
      <svg className="world-map-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="ocean" cx="50%" cy="45%" r="75%">
            <stop offset="0%" stopColor="#2d6f93" />
            <stop offset="60%" stopColor="#1d4e6e" />
            <stop offset="100%" stopColor="#0e2c43" />
          </radialGradient>
          <pattern id="calm" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
            <line x1="0" y1="0" x2="0" y2="12" stroke="#cfe3ee" strokeOpacity="0.16" strokeWidth="3" />
          </pattern>
        </defs>

        <rect width={W} height={H} fill="url(#ocean)" />

        {/* Chart grid and portolan rhumb lines */}
        <g className="map-grid">
          {Array.from({ length: 17 }, (_, i) => (
            <line key={`v${i}`} x1={i * 100} y1={0} x2={i * 100} y2={H} />
          ))}
          {Array.from({ length: 11 }, (_, i) => (
            <line key={`h${i}`} x1={0} y1={i * 100} x2={W} y2={i * 100} />
          ))}
        </g>
        <path d={`${rhumbLines(260, 830)} ${rhumbLines(1360, 170)}`} className="map-rhumb" />

        {/* Calm Belts and the Grand Line */}
        <rect x={0} y={MID_Y - GRAND_LINE - CALM_BELT} width={W} height={CALM_BELT} fill="url(#calm)" />
        <rect x={0} y={MID_Y + GRAND_LINE} width={W} height={CALM_BELT} fill="url(#calm)" />
        <rect x={0} y={MID_Y - GRAND_LINE} width={W} height={GRAND_LINE * 2} className="map-grand-line" />
        <line x1={0} y1={MID_Y - GRAND_LINE} x2={W} y2={MID_Y - GRAND_LINE} className="map-edge" />
        <line x1={0} y1={MID_Y + GRAND_LINE} x2={W} y2={MID_Y + GRAND_LINE} className="map-edge" />
        <line x1={0} y1={MID_Y} x2={W} y2={MID_Y} className="map-route" />

        {islands.map((i, n) => (
          <path key={n} d={i.d} className="map-island" />
        ))}

        <Ship />

        {/* The Red Line */}
        <path d={redLine} className="map-red-line" />

        {/* Labels */}
        {label('NORTH BLUE', 400, 210, 44)}
        {label('EAST BLUE', 1200, 210, 44)}
        {label('WEST BLUE', 400, 820, 44)}
        {label('SOUTH BLUE', 1200, 820, 44)}
        {label('NEW WORLD', 400, MID_Y - 22, 26)}
        {label('PARADISE', 1200, MID_Y - 22, 26)}
        {label('GRAND LINE', 400, MID_Y + 40, 20, { letterSpacing: 8 })}
        {label('GRAND LINE', 1200, MID_Y + 40, 20, { letterSpacing: 8 })}
        {label('CALM BELT', 1200, MID_Y - GRAND_LINE - 20, 15, { letterSpacing: 6 })}
        {label('CALM BELT', 400, MID_Y + GRAND_LINE + 32, 15, { letterSpacing: 6 })}
        {label('Reverse Mountain', MID_X + 70, MID_Y + 92, 15, { textAnchor: 'start' })}
        <text
          x={MID_X}
          y={230}
          className="map-label map-label-red"
          fontSize={22}
          textAnchor="middle"
          transform={`rotate(-90 ${MID_X} 230)`}
          letterSpacing={10}
        >
          RED LINE
        </text>

        <CompassRose x={140} y={880} r={70} />
      </svg>
      <div className="world-map-shade" />
    </div>
  );
});
