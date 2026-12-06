import { useId } from 'react';

/**
 * Original wanted-poster artwork, drawn in SVG: aged paper, WANTED, an empty
 * photo frame, DEAD OR ALIVE between scroll ornaments, a Marine notice and
 * MARINE at the foot. The viewBox is 664×995; the photo, name and bounty in
 * WantedPoster.tsx are positioned over it by percentage (see index.css).
 */
export const POSTER_WIDTH = 664;
export const POSTER_HEIGHT = 995;
/** The photo frame, in viewBox units. index.css mirrors these as percentages. */
export const PHOTO_BOX = { x: 69, y: 217, width: 540, height: 415 };

const INK = '#3a2414';

/** Small deterministic generator so every poster has the same worn edges. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** A slightly wobbly outline for the paper, so it doesn't look cut by a machine. */
function paperEdge(): string {
  const r = seeded(7);
  const pts: [number, number][] = [];
  const wob = () => (r() - 0.5) * 3;
  for (let x = 4; x <= 660; x += 24) pts.push([x, 4 + wob()]);
  for (let y = 4; y <= 991; y += 24) pts.push([660 + wob(), y]);
  for (let x = 660; x >= 4; x -= 24) pts.push([x, 991 + wob()]);
  for (let y = 991; y >= 4; y -= 24) pts.push([4 + wob(), y]);
  return `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;
}

/** Short fibre ticks along the edges, like the paper was torn from a pad. */
function edgeTicks(): string {
  const r = seeded(21);
  const d: string[] = [];
  for (let y = 40; y < 960; y += 30 + r() * 60) {
    const len = 6 + r() * 10;
    d.push(`M4,${y.toFixed(0)}h${len.toFixed(1)}`, `M660,${(y + 17).toFixed(0)}h-${len.toFixed(1)}`);
  }
  for (let x = 60; x < 620; x += 40 + r() * 70) {
    const len = 4 + r() * 7;
    d.push(`M${x.toFixed(0)},4v${len.toFixed(1)}`, `M${(x + 23).toFixed(0)},991v-${len.toFixed(1)}`);
  }
  return d.join('');
}

const EDGE = paperEdge();
const TICKS = edgeTicks();

/** A tall S-shaped scroll with curled ends, drawn for the left side (mirrored on the right). */
const SCROLL =
  'M44,668 c-14,-10 -30,2 -24,16 c5,11 20,8 19,-2 ' + // top curl
  'M30,684 c-12,30 14,52 8,86 c-4,24 -22,30 -18,56 ' + // upper S
  'M20,826 c4,26 26,34 22,62 c-4,26 -24,34 -16,58 ' + // lower S
  'M26,946 c6,14 24,12 24,-2 c0,-12 -14,-14 -18,-6'; // bottom curl

export function PosterArt({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const f = (name: string) => `${name}-${id}`;
  return (
    <svg
      viewBox={`0 0 ${POSTER_WIDTH} ${POSTER_HEIGHT}`}
      className={className}
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <defs>
        {/* Paper fibre: fine noise tinted brown. */}
        <filter id={f('fibre')} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4" />
          <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.22  0 0 0 0 0.08  0 0 0 0.22 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        {/* Large soft blotches: water stains and handling marks. */}
        <filter id={f('stain')} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="11" />
          <feColorMatrix values="0 0 0 0 0.42  0 0 0 0 0.27  0 0 0 0 0.1  0 0 0 1.5 -0.55" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        {/* Hand-printed ink: slightly rough edges and uneven coverage. */}
        <filter id={f('ink')}>
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="1" seed="9" result="speck" />
          <feColorMatrix in="speck" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.55 1.12" result="mask" />
          <feComposite in="d" in2="mask" operator="in" />
        </filter>
        <filter id={f('soft')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="28" />
        </filter>
        <radialGradient id={f('age')} cx="50%" cy="48%" r="72%">
          <stop offset="55%" stopColor="#b8894a" stopOpacity="0" />
          <stop offset="88%" stopColor="#a6743a" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#7d5126" stopOpacity="0.6" />
        </radialGradient>
        <linearGradient id={f('paper')} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#ecd8aa" />
          <stop offset="55%" stopColor="#e6cf9c" />
          <stop offset="100%" stopColor="#dcc08a" />
        </linearGradient>
        <clipPath id={f('sheet')}>
          <path d={EDGE} />
        </clipPath>
      </defs>

      {/* Paper */}
      <g clipPath={`url(#${f('sheet')})`}>
        <rect width={POSTER_WIDTH} height={POSTER_HEIGHT} fill={`url(#${f('paper')})`} />
        <rect width={POSTER_WIDTH} height={POSTER_HEIGHT} fill="#fff" filter={`url(#${f('stain')})`} />
        {/* A darker smudge under DEAD OR ALIVE, where the poster gets handled. */}
        <g filter={`url(#${f('soft')})`}>
          <ellipse cx="330" cy="795" rx="220" ry="62" fill="#9a7445" opacity="0.22" />
          <ellipse cx="250" cy="770" rx="110" ry="40" fill="#8a6136" opacity="0.16" />
          <ellipse cx="450" cy="815" rx="90" ry="36" fill="#8a6136" opacity="0.12" />
        </g>
        <rect width={POSTER_WIDTH} height={POSTER_HEIGHT} fill="#fff" filter={`url(#${f('fibre')})`} />
        <rect width={POSTER_WIDTH} height={POSTER_HEIGHT} fill={`url(#${f('age')})`} />
      </g>
      <path d={EDGE} fill="none" stroke="#6e4a26" strokeWidth="2" />
      <path d={TICKS} stroke="#4a3018" strokeWidth="1.6" strokeLinecap="round" />

      {/* Ink */}
      <g fill={INK} filter={`url(#${f('ink')})`} fontFamily="'Playfair Display', Georgia, serif">
        <text x="332" y="196" fontSize="212" fontWeight="900" textAnchor="middle" textLength="612" lengthAdjust="spacingAndGlyphs">
          WANTED
        </text>

        <rect
          x={PHOTO_BOX.x}
          y={PHOTO_BOX.y}
          width={PHOTO_BOX.width}
          height={PHOTO_BOX.height}
          fill="none"
          stroke={INK}
          strokeWidth="3"
        />

        <text x="332" y="697" fontSize="58" fontWeight="700" textAnchor="middle" textLength="532" lengthAdjust="spacing">
          DEAD OR ALIVE
        </text>

        <g fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round">
          <path d={SCROLL} />
          <path d={SCROLL} transform={`translate(${POSTER_WIDTH} 0) scale(-1 1)`} />
        </g>

        {/* Small anchor mark where the issuing office would sign. */}
        <g transform="translate(92 858)" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round">
          <circle cx="0" cy="-26" r="7" />
          <path d="M0,-19 V26 M-14,-8 H14 M-22,10 C-20,26 -8,30 0,30 C8,30 20,26 22,10 M-22,10 l-6,7 M22,10 l6,7" />
        </g>

        <g fontSize="13.5" fontWeight="700" letterSpacing="0.4">
          <text x="66" y="918" textLength="350" lengthAdjust="spacing">
            BY ORDER OF MARINE HEADQUARTERS, MARINEFORD. THIS
          </text>
          <text x="66" y="936" textLength="350" lengthAdjust="spacing">
            PERSON IS WANTED FOR CRIMES AGAINST THE WORLD
          </text>
          <text x="66" y="954" textLength="350" lengthAdjust="spacing">
            GOVERNMENT. REWARD PAID ON CAPTURE, DEAD OR ALIVE.
          </text>
        </g>

        <text x="616" y="952" fontSize="58" fontWeight="900" textAnchor="end" textLength="186" lengthAdjust="spacingAndGlyphs">
          MARINE
        </text>
      </g>
    </svg>
  );
}
