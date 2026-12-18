// Kuala Lumpur skyline silhouette (Petronas Twin Towers and KL Tower) for the hero background.

const BACK: [number, number, number][] = [
  [0, 60, 70], [55, 40, 95], [90, 70, 60], [155, 35, 120], [185, 60, 85], [240, 45, 140], [280, 70, 100],
  [345, 40, 75], [380, 55, 130], [430, 65, 90], [490, 40, 160], [525, 60, 110], [580, 50, 80], [625, 70, 125],
  [690, 45, 95], [850, 60, 105], [905, 40, 150], [1120, 55, 120], [1170, 70, 90], [1235, 40, 140],
  [1270, 65, 100], [1330, 50, 125], [1375, 65, 85],
];

const FRONT: [number, number, number][] = [
  [0, 90, 40], [85, 50, 55], [130, 80, 35], [205, 60, 60], [260, 90, 45], [345, 55, 65], [395, 85, 40],
  [475, 60, 58], [530, 95, 42], [620, 50, 62], [665, 80, 38], [740, 60, 50], [820, 90, 44], [905, 60, 56],
  [1110, 80, 48], [1185, 60, 60], [1240, 95, 40], [1330, 55, 55], [1380, 60, 42],
];

const G = 200; // ground line

function petronas(x: number): string {
  const p = [
    [x, G], [x, 60], [x + 4, 60], [x + 4, 48], [x + 9, 48], [x + 9, 38], [x + 14, 38], [x + 14, 30],
    [x + 21, 30], [x + 21, 2], [x + 23, 2], [x + 23, 30], [x + 30, 30], [x + 30, 38], [x + 35, 38],
    [x + 35, 48], [x + 40, 48], [x + 40, 60], [x + 44, 60], [x + 44, G],
  ];
  return p.map(([a, b]) => `${a},${b}`).join(" ");
}

// Deterministic "lit windows" so server and client render the same thing.
const LIGHTS = Array.from({ length: 46 }, (_, i) => {
  const b = FRONT[i % FRONT.length];
  const x = b[0] + 8 + ((i * 37) % Math.max(8, b[1] - 16));
  const y = G - b[2] + 8 + ((i * 23) % Math.max(6, b[2] - 16));
  return [x, y] as const;
});

/** `solid`: opaque navy silhouette (for the footer, where the city rises out of the page). */
export default function Skyline({ className = "", solid = false }: { className?: string; solid?: boolean }) {
  const fills = solid
    ? { back: "rgba(28,39,168,0.16)", mark: "#0b1488", front: "#00003a", lights: 0.85 }
    : { back: "rgba(255,255,255,0.05)", mark: "rgba(255,255,255,0.09)", front: "rgba(255,255,255,0.12)", lights: 0.55 };
  return (
    <svg className={className} viewBox="0 0 1440 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g fill={fills.back}>
        {BACK.map(([x, w, h]) => (
          <rect key={`b${x}`} x={x} y={G - h} width={w} height={h} />
        ))}
      </g>
      <g fill={fills.mark}>
        {/* KL Tower */}
        <rect x="779" y="8" width="2" height="46" />
        <rect x="772" y="50" width="16" height="7" rx="2" />
        <ellipse cx="780" cy="64" rx="20" ry="9" />
        <rect x="775" y="70" width="10" height="130" />
        {/* Petronas Twin Towers with skybridge */}
        <polygon points={petronas(960)} />
        <polygon points={petronas(1040)} />
        <rect x="1004" y="116" width="36" height="5" />
        <path d="M1004 121 L1022 140 L1040 121" stroke={fills.mark} strokeWidth="3" fill="none" />
      </g>
      <g fill={fills.front}>
        {FRONT.map(([x, w, h]) => (
          <rect key={`f${x}`} x={x} y={G - h} width={w} height={h} />
        ))}
      </g>
      <g className="sky-lights" fill="#ffcc33" opacity={fills.lights}>
        {LIGHTS.map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="3" height="4" rx="0.5" />
        ))}
      </g>
    </svg>
  );
}
