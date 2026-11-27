import { useT } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

export type FearGreedBandKey = "extremeFear" | "fear" | "neutral" | "greed" | "extremeGreed";

export interface FearGreedBand {
  key: FearGreedBandKey;
  from: number;
  to: number;
  color: string;
}

export const FEAR_GREED_BANDS: readonly FearGreedBand[] = [
  { key: "extremeFear", from: 0, to: 20, color: "#e0655e" },
  { key: "fear", from: 20, to: 40, color: "#e5955a" },
  { key: "neutral", from: 40, to: 60, color: "#d4bd72" },
  { key: "greed", from: 60, to: 80, color: "#a9d98f" },
  { key: "extremeGreed", from: 80, to: 100, color: "#5fd69b" },
];

export function fearGreedBand(value: number): FearGreedBand {
  if (value <= 20) return FEAR_GREED_BANDS[0];
  if (value <= 40) return FEAR_GREED_BANDS[1];
  if (value <= 60) return FEAR_GREED_BANDS[2];
  if (value <= 80) return FEAR_GREED_BANDS[3];
  return FEAR_GREED_BANDS[4];
}

const CX = 160;
const CY = 152;
const R = 118;

function polar(angle: number, radius: number) {
  const radians = (angle * Math.PI) / 180;
  return {
    x: CX + radius * Math.cos(radians),
    y: CY + radius * Math.sin(radians),
  };
}

function arcPath(from: number, to: number, radius: number) {
  const start = polar(180 + from * 1.8, radius);
  const end = polar(180 + to * 1.8, radius);
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 1 ${end.x} ${end.y}`;
}

export function FearGreedGauge({
  value,
  className,
}: {
  value: number | null;
  className?: string;
}) {
  const t = useT();
  const band = value === null ? null : fearGreedBand(value);
  const needleAngle = value === null ? -90 : -90 + value * 1.8;

  return (
    <div
      className={cn("w-full max-w-[360px]", className)}
      role="img"
      aria-label={t.pulse.scaleAria}
    >
      <svg viewBox="0 0 320 186" className="w-full overflow-visible">
        <path
          d={arcPath(0, 100, R)}
          fill="none"
          stroke="#1b2427"
          strokeWidth={16}
          strokeLinecap="round"
        />

        {FEAR_GREED_BANDS.map((segment) => (
          <path
            key={segment.key}
            d={arcPath(segment.from + 1.1, segment.to - 1.1, R)}
            fill="none"
            stroke={segment.color}
            strokeWidth={14}
            strokeLinecap="round"
            opacity={value === null ? 0.25 : 1}
            className="transition-opacity duration-500"
          />
        ))}

        {Array.from({ length: 11 }, (_, index) => {
          const angle = 180 + index * 18;
          const inner = polar(angle, R + 13);
          const outer = polar(angle, R + 18);
          return (
            <line
              key={index}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="#5f6f6b"
              strokeWidth={index % 5 === 0 ? 1.4 : 0.8}
              opacity={0.55}
            />
          );
        })}

        <text x="28" y="180" fill="#7f8d8a" fontSize="9" fontFamily="JetBrains Mono Variable, monospace">
          0
        </text>
        <text x="280" y="180" fill="#7f8d8a" fontSize="9" fontFamily="JetBrains Mono Variable, monospace">
          100
        </text>

        {value !== null && (
          <>
            <g
              style={{
                transformOrigin: `${CX}px ${CY}px`,
                transform: `rotate(${needleAngle}deg)`,
                transition: "transform 900ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <line
                x1={CX}
                y1={CY + 10}
                x2={CX}
                y2={CY - 92}
                stroke="#e8eeec"
                strokeWidth={2}
                strokeLinecap="round"
              />
              <line
                x1={CX}
                y1={CY - 70}
                x2={CX}
                y2={CY - 92}
                stroke={band?.color ?? "#e9b44c"}
                strokeWidth={3}
                strokeLinecap="round"
              />
            </g>
            <circle cx={CX} cy={CY} r={7} fill="#0c1012" stroke="#e9b44c" strokeWidth={1.5} />
            <circle cx={CX} cy={CY} r={2} fill="#e9b44c" />
          </>
        )}

        {value === null && (
          <text
            x={CX}
            y={100}
            textAnchor="middle"
            fill="#93a19e"
            fontSize="11"
            fontFamily="JetBrains Mono Variable, monospace"
          >
            {t.common.unavailable}
          </text>
        )}
      </svg>
    </div>
  );
}
