import { useT } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

const LINE = [
  [68, 198],
  [88, 194],
  [106, 201],
  [124, 188],
  [142, 191],
  [160, 181],
  [178, 185],
  [198, 178],
  [212, 176],
  [232, 169],
  [252, 173],
  [272, 161],
  [292, 165],
  [312, 155],
  [332, 159],
  [352, 147],
  [372, 151],
  [392, 141],
  [412, 145],
  [432, 133],
  [452, 137],
  [472, 125],
  [496, 112],
] as const;

const PATH = LINE.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join(" ");
const AREA = `${PATH} L496 236 L68 236 Z`;

const MARKERS = [
  { x: 68, y: 198, label: "0.0%", axis: "t0", align: "start" as const },
  { x: 212, y: 176, label: "+0.8%", axis: "+1h", align: "middle" as const },
  { x: 496, y: 112, label: "+3.1%", axis: "+24h", align: "end" as const },
];

/**
 * Visual de la sección de medición: precio en t0, +1h y +24h.
 */
export function ImpactTimeline({ className }: { className?: string }) {
  const t = useT();

  return (
    <div className={cn("surface overflow-hidden rounded-xl", className)}>
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-2.5">
        <span className="micro-label">{t.home.sections.measure.cardTitle}</span>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground/60">
          BTC · 101.254 → 104.397
        </span>
      </div>

      <svg
        viewBox="0 0 520 292"
        fill="none"
        role="img"
        aria-label={t.home.sections.measure.chartAria}
        className="h-auto w-full"
      >
        <defs>
          <linearGradient id="argos-timeline-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e9b44c" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#e9b44c" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g stroke="#ffffff" strokeOpacity="0.05" strokeDasharray="3 5">
          <line x1="44" y1="236" x2="500" y2="236" />
          <line x1="44" y1="172" x2="500" y2="172" />
          <line x1="44" y1="108" x2="500" y2="108" />
        </g>

        <path d={AREA} fill="url(#argos-timeline-fill)" />

        <g stroke="#e9b44c" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 4">
          {MARKERS.map((marker) => (
            <line key={marker.axis} x1={marker.x} y1="72" x2={marker.x} y2="236" />
          ))}
        </g>

        <path
          d={PATH}
          stroke="#e9b44c"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {MARKERS.map((marker) => (
          <g key={marker.axis}>
            <circle
              cx={marker.x}
              cy={marker.y}
              r="5"
              fill="#0a0d0e"
              stroke="#e9b44c"
              strokeWidth="1.6"
            />
            <circle cx={marker.x} cy={marker.y} r="1.8" fill="#f3cd85" />
          </g>
        ))}

        {MARKERS.map((marker) => (
          <g key={`label-${marker.axis}`}>
            <text
              x={marker.x}
              y={marker.y - 16}
              textAnchor={marker.align}
              fill="#f3cd85"
              fontSize="15"
              fontFamily="JetBrains Mono Variable, monospace"
            >
              {marker.label}
            </text>
            <text
              x={marker.x}
              y="262"
              textAnchor={marker.align}
              fill="#7f8d8a"
              fontSize="12"
              letterSpacing="1.4"
              fontFamily="JetBrains Mono Variable, monospace"
            >
              {marker.axis.toUpperCase()}
            </text>
          </g>
        ))}

        <g fontFamily="JetBrains Mono Variable, monospace" fontSize="11" fill="#5f6f6b">
          <text x="68" y="283" letterSpacing="1">
            {t.home.sections.measure.publication}
          </text>
          <text x="496" y="283" textAnchor="end" letterSpacing="1">
            {t.home.sections.measure.window}
          </text>
        </g>

        <line
          x1="68"
          y1="272"
          x2="496"
          y2="272"
          stroke="#e9b44c"
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeDasharray="1 4"
        />
      </svg>
    </div>
  );
}
