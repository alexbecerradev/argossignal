import { useT } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

const MINI_EYES = [
  { x: 50, y: 208, scale: 0.82, opacity: 0.55 },
  { x: 140, y: 91, scale: 0.9, opacity: 0.7 },
  { x: 280, y: 47, scale: 1, opacity: 0.85 },
  { x: 420, y: 91, scale: 0.9, opacity: 0.7 },
  { x: 510, y: 208, scale: 0.82, opacity: 0.55 },
];

/**
 * Motivo de Argos Panoptes: el ojo central rodeado de ojos menores.
 * Todo vectorial para mantener el trazo fino nítido en cualquier densidad.
 */
export function HeroPanopticon({ className }: { className?: string }) {
  const t = useT();

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      role="img"
      aria-label={t.home.heroAria}
      className={cn("h-auto w-full", className)}
    >
      <defs>
        <radialGradient id="argos-glow" cx="50%" cy="52%" r="52%">
          <stop offset="0%" stopColor="#e9b44c" stopOpacity="0.16" />
          <stop offset="55%" stopColor="#e9b44c" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#e9b44c" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="argos-iris" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3cd85" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#a97f2c" stopOpacity="0.12" />
        </linearGradient>

        <pattern id="argos-grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M28 0H0V28" stroke="#ffffff" strokeOpacity="0.028" strokeWidth="1" />
        </pattern>

        <clipPath id="argos-iris-clip">
          <circle cx="280" cy="292" r="84" />
        </clipPath>

        <g id="argos-mini-eye">
          <path
            d="M-25 0C-16 -10 -9 -13 0 -13S16 -10 25 0C16 10 9 13 0 13S-16 10 -25 0Z"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <circle cx="0" cy="0" r="4.6" stroke="currentColor" strokeWidth="1" />
          <circle cx="0" cy="0" r="1.5" fill="currentColor" />
        </g>
      </defs>

      <rect width="560" height="560" fill="url(#argos-grid)" />
      <circle cx="280" cy="292" r="268" fill="url(#argos-glow)" />

      {/* Órbitas */}
      <circle
        cx="280"
        cy="292"
        r="245"
        stroke="#e9b44c"
        strokeOpacity="0.12"
        strokeWidth="1"
        strokeDasharray="2 7"
      />
      <circle cx="280" cy="292" r="300" stroke="#ffffff" strokeOpacity="0.03" strokeWidth="1" />

      {/* Ojos menores sobre el arco */}
      {MINI_EYES.map((eye) => (
        <use
          key={`${eye.x}-${eye.y}`}
          href="#argos-mini-eye"
          transform={`translate(${eye.x} ${eye.y}) scale(${eye.scale})`}
          color="#e9b44c"
          opacity={eye.opacity}
        />
      ))}

      {/* Ojo central */}
      <g>
        <path
          d="M140 292C196 218 240 200 280 200s84 18 140 92c-56 74-100 92-140 92s-84-18-140-92Z"
          stroke="#e9b44c"
          strokeOpacity="0.75"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M158 292C206 232 244 218 280 218s74 14 122 74c-48 60-86 74-122 74s-74-14-122-74Z"
          stroke="#ffffff"
          strokeOpacity="0.05"
          strokeWidth="1"
        />

        <circle cx="280" cy="292" r="84" fill="url(#argos-iris)" />
        <circle cx="280" cy="292" r="84" stroke="#e9b44c" strokeOpacity="0.55" strokeWidth="1.2" />

        <g clipPath="url(#argos-iris-clip)" stroke="#0a0d0e" strokeOpacity="0.55" strokeWidth="1">
          {Array.from({ length: 24 }, (_, index) => {
            const angle = (index * 360) / 24;
            const rad = (angle * Math.PI) / 180;
            return (
              <line
                key={index}
                x1={280 + Math.cos(rad) * 40}
                y1={292 + Math.sin(rad) * 40}
                x2={280 + Math.cos(rad) * 84}
                y2={292 + Math.sin(rad) * 84}
              />
            );
          })}
        </g>

        <circle cx="280" cy="292" r="62" stroke="#e9b44c" strokeOpacity="0.35" strokeWidth="0.9" />
        <circle cx="280" cy="292" r="44" stroke="#e9b44c" strokeOpacity="0.28" strokeWidth="0.9" />

        <circle cx="280" cy="292" r="31" fill="#07090a" stroke="#e9b44c" strokeOpacity="0.7" strokeWidth="1.2" />
        <circle cx="271" cy="282" r="6" fill="#f3cd85" fillOpacity="0.85" />

        {/* Barrido del iris */}
        <path
          d="M280 292m-84 0a84 84 0 0 1 52-78"
          stroke="#f3cd85"
          strokeOpacity="0.55"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Marcas de calibración */}
      <g stroke="#e9b44c" strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round">
        <path d="M280 8v10M280 542v10M16 292h10M534 292h10" />
      </g>
    </svg>
  );
}
