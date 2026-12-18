import type { CSSProperties } from "react";

// Hero illustration: a paper plane folded from an RM100-style banknote, flying along a dashed path,
// with coins around it. Pure SVG.
//
// The note artwork is drawn once (#mskm-note, 400 x 180) in the purple of the real RM100, with a
// bunga raya, guilloche patterns, a security thread and the Mount Kinabalu landscape theme. It is
// mapped onto each fold with an affine matrix so it reads as one folded note. The portrait and the
// issuer name are deliberately left out: reproducing actual banknotes needs Bank Negara Malaysia approval.
//
// Motion (globals.css): the path draws itself, the plane flies in along it, coins pop in, and every
// layer moves at its own depth with scroll (--sy) and pointer (--mx/--my).

const FLIGHT = "M30 440 C 90 380, 40 300, 120 300 C 200 300, 190 380, 140 370 C 90 360, 150 250, 250 205";

const delay = (ms: number) => ({ "--cd": `${ms}ms` }) as CSSProperties;

// Fine wavy guilloche lines across the note.
const WAVES = Array.from({ length: 31 }, (_, k) => {
  const y = k * 6;
  const amp = 2.5 + (k % 3);
  let d = `M0 ${y} Q 12.5 ${y - amp} 25 ${y}`;
  for (let x = 50; x <= 400; x += 25) d += ` T ${x} ${y}`;
  return d;
});

// Rosette (security pattern) made of rotated ellipses.
const ROSETTE = Array.from({ length: 18 }, (_, i) => i * 10);

// Five-petal hibiscus (bunga raya), the national flower.
function Hibiscus({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path
          key={a}
          transform={`rotate(${a})`}
          d={`M0 0 C ${-r * 0.55} ${-r * 0.35}, ${-r * 0.6} ${-r * 1.05}, 0 ${-r} C ${r * 0.6} ${-r * 1.05}, ${r * 0.55} ${-r * 0.35}, 0 0 Z`}
          fill={fill}
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="0.8"
        />
      ))}
      <path d={`M0 0 L ${r * 0.55} ${-r * 0.75}`} stroke="#ffe08a" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx={r * 0.55} cy={-r * 0.75} r={r * 0.09} fill="#ffcc00" />
      <circle r={r * 0.14} fill="#7a0b3a" />
    </g>
  );
}

function NoteArt() {
  return (
    <g id="mskm-note">
      <rect width="400" height="180" rx="6" fill="url(#note-base)" />
      {/* watermark window on the left */}
      <ellipse cx="48" cy="80" rx="34" ry="44" fill="#e9d6f2" opacity="0.55" />
      <g fill="none" stroke="#fff" strokeOpacity="0.13" strokeWidth="0.8">
        {WAVES.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g fill="none" stroke="#f6e7ff" strokeOpacity="0.28" strokeWidth="0.9">
        {ROSETTE.map((a) => (
          <ellipse key={a} cx="330" cy="100" rx="58" ry="17" transform={`rotate(${a} 330 100)`} />
        ))}
      </g>
      {/* Mount Kinabalu landscape theme */}
      <path
        d="M90 180 L150 150 L180 158 L215 118 L232 128 L250 104 L268 126 L290 116 L320 146 L360 140 L400 160 L400 180 Z"
        fill="#3f0f5c"
        opacity="0.55"
      />
      <path d="M215 118 L232 128 L250 104 L268 126" fill="none" stroke="#f3e6f8" strokeOpacity="0.5" strokeWidth="1.2" />
      <Hibiscus x={170} y={70} r={24} fill="#d94f9a" />
      <Hibiscus x={48} y={84} r={14} fill="#c98ad9" />
      {/* security thread */}
      <rect x="208" y="0" width="7" height="180" fill="url(#note-thread)" />
      <g fill="#fff" opacity="0.7">
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x="209.5" y={6 + i * 15} width="4" height="7" rx="1" />
        ))}
      </g>
      {/* frame + text */}
      <rect x="6" y="6" width="388" height="168" rx="4" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" />
      <text x="100" y="34" fontSize="13" fontWeight="800" letterSpacing="4" fill="#fbeaff">MALAYSIA</text>
      <text x="236" y="60" fontSize="52" fontWeight="800" fill="#f7ecfb" stroke="#4a1466" strokeWidth="1.2">100</text>
      <text x="300" y="164" fontSize="11" fontWeight="700" letterSpacing="2" fill="#fbeaff">SERATUS RINGGIT</text>
      <text x="16" y="166" fontSize="22" fontWeight="800" fill="#f7ecfb" opacity="0.85">100</text>
    </g>
  );
}

// Each fold: triangle in scene coordinates + affine matrix placing the note on it.
const FACES = {
  wing: { points: "500,70 236,150 352,184", matrix: "matrix(0.66 -0.2 0.25 0.55 236 150)", shade: "url(#shade-wing)" },
  keel: { points: "500,70 352,184 312,268", matrix: "matrix(0.47 -0.495 -0.35 -0.3 312 268)", shade: "rgba(30,0,50,0.42)" },
  low: { points: "352,184 312,268 290,210", matrix: "matrix(0.61 -0.26 0.21 0.56 290 210)", shade: "rgba(30,0,50,0.22)" },
};

function Face({ id, face }: { id: string; face: (typeof FACES)[keyof typeof FACES] }) {
  return (
    <g>
      <clipPath id={`clip-${id}`}>
        <polygon points={face.points} />
      </clipPath>
      <g clipPath={`url(#clip-${id})`}>
        <use href="#mskm-note" transform={face.matrix} />
        <polygon points={face.points} fill={face.shade} />
      </g>
    </g>
  );
}

export default function PlaneArt() {
  return (
    <svg className="plane-art" viewBox="0 0 560 460" aria-hidden="true">
      <defs>
        <linearGradient id="note-base" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a4bb0" />
          <stop offset="0.45" stopColor="#6c2a92" />
          <stop offset="1" stopColor="#4e1670" />
        </linearGradient>
        <linearGradient id="note-thread" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9aa3b5" />
          <stop offset="0.5" stopColor="#f4f6fb" />
          <stop offset="1" stopColor="#8a93a6" />
        </linearGradient>
        <linearGradient id="shade-wing" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#1e0032" stopOpacity="0.18" />
        </linearGradient>
        <radialGradient id="pa-coin" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff3a8" />
          <stop offset="0.6" stopColor="#ffcc00" />
          <stop offset="1" stopColor="#d9a300" />
        </radialGradient>
        <radialGradient id="pa-sen" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#d7dbe4" />
          <stop offset="1" stopColor="#9aa1b1" />
        </radialGradient>
        <filter id="pa-shadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#e9d3ff" floodOpacity="0.45" result="glow" />
          <feDropShadow dx="0" dy="22" stdDeviation="14" floodColor="#00003a" floodOpacity="0.45" />
        </filter>
        <mask id="pa-draw" maskUnits="userSpaceOnUse" x="0" y="0" width="560" height="460">
          <path className="path-draw" d={FLIGHT} fill="none" stroke="#fff" strokeWidth="10" pathLength={1} />
        </mask>
        <NoteArt />
      </defs>

      <g className="px px-path">
        <path
          d={FLIGHT}
          mask="url(#pa-draw)"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.6"
          strokeWidth="2.5"
          strokeDasharray="2 10"
          strokeLinecap="round"
        />
      </g>

      <g className="px px-plane">
        <g className="plane-in">
          <g className="plane" filter="url(#pa-shadow)">
            <g transform="translate(368 169) scale(1.32) translate(-368 -169)">
            <Face id="low" face={FACES.low} />
            <Face id="keel" face={FACES.keel} />
            <Face id="wing" face={FACES.wing} />
            {/* crisp fold edges */}
            <g fill="none" strokeLinejoin="round">
              <polyline points="236,150 500,70 352,184" stroke="#f3e2fb" strokeOpacity="0.7" strokeWidth="1.4" />
              <polyline points="352,184 312,268" stroke="#2a0740" strokeOpacity="0.5" strokeWidth="1.2" />
              <polyline points="236,150 352,184 290,210" stroke="#2a0740" strokeOpacity="0.35" strokeWidth="1" />
            </g>
            </g>
          </g>
        </g>
      </g>

      <g className="px px-coin-a">
        <g className="coin-pop" style={delay(1500)}>
          <g className="coin">
            <circle cx="120" cy="120" r="30" fill="url(#pa-coin)" stroke="#b98a00" strokeWidth="2" />
            <text x="120" y="131" textAnchor="middle" fontSize="30" fontWeight="800" fill="#010066">$</text>
          </g>
        </g>
      </g>
      <g className="px px-coin-b">
        <g className="coin-pop" style={delay(1700)}>
          <g className="coin">
            <circle cx="345" cy="335" r="24" fill="url(#pa-coin)" stroke="#b98a00" strokeWidth="2" />
            <text x="345" y="344" textAnchor="middle" fontSize="24" fontWeight="800" fill="#010066">€</text>
          </g>
        </g>
      </g>
      <g className="px px-coin-c">
        <g className="coin-pop" style={delay(1900)}>
          <g className="coin">
            {/* 50 sen style coin */}
            <circle cx="250" cy="60" r="24" fill="url(#pa-sen)" stroke="#8b93a5" strokeWidth="2" />
            <circle cx="250" cy="60" r="19" fill="none" stroke="#8b93a5" strokeOpacity="0.6" strokeWidth="1" />
            <text x="250" y="66" textAnchor="middle" fontSize="16" fontWeight="800" fill="#3b4256">50</text>
            <text x="250" y="75" textAnchor="middle" fontSize="6" fontWeight="700" fill="#3b4256">SEN</text>
          </g>
        </g>
      </g>
    </svg>
  );
}
