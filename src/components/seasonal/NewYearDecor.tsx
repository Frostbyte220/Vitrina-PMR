import React from "react";

/**
 * Генерирует реалистичные хвойные иголки вдоль кривой ветки.
 */
function buildPineNeedles(
  points: { x: number; y: number; angle: number }[],
  seedOffset: number
) {
  const needles: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    color: string;
    width: number;
  }[] = [];

  const colors = ["#052e16", "#064e3b", "#14532d", "#166534", "#15803d"];

  points.forEach((pt, i) => {
    for (let k = -3; k <= 3; k++) {
      const idx = i * 7 + k + seedOffset;
      const spread = k * 0.34 + ((idx % 5) - 2) * 0.08;
      const dir = pt.angle + spread + (k >= 0 ? 0.55 : -0.55);
      const len = 14 + (idx % 4) * 3.5;
      needles.push({
        x1: pt.x,
        y1: pt.y,
        x2: Number((pt.x + Math.cos(dir) * len).toFixed(1)),
        y2: Number((pt.y + Math.sin(dir) * len).toFixed(1)),
        color: colors[Math.abs(idx) % colors.length],
        width: k === 0 ? 2 : 1.5,
      });
    }
  });

  return needles;
}

const LEFT_BRANCH_POINTS = [
  { x: -4, y: 4, angle: 0.25 },
  { x: 18, y: 10, angle: 0.2 },
  { x: 42, y: 15, angle: 0.16 },
  { x: 68, y: 19, angle: 0.1 },
  { x: 96, y: 21, angle: 0.06 },
  { x: 124, y: 20, angle: 0.02 },
  { x: 152, y: 18, angle: -0.04 },
  { x: 180, y: 14, angle: -0.08 },
  { x: 208, y: 10, angle: -0.1 },
  { x: 236, y: 6, angle: -0.12 },
  { x: 264, y: 3, angle: -0.14 },
  { x: 292, y: 0, angle: -0.16 },
  { x: 28, y: 28, angle: 0.45 },
  { x: 54, y: 36, angle: 0.35 },
  { x: 84, y: 34, angle: 0.2 },
];

const LEFT_NEEDLES = buildPineNeedles(LEFT_BRANCH_POINTS, 11);

/**
 * Детальная 6-лучевая снежинка.
 */
function CrystalSnowflake({
  x,
  y,
  scale = 1,
  opacity = 0.7,
  color = "#ffffff",
}: {
  x: number;
  y: number;
  scale?: number;
  opacity?: number;
  color?: string;
}) {
  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      opacity={opacity}
    >
      {[0, 60, 120].map((deg) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <line x1="0" y1="-12" x2="0" y2="12" />
          <polyline points="-3,-7 0,-10 3,-7" fill="none" />
          <polyline points="-3,7 0,10 3,7" fill="none" />
        </g>
      ))}
    </g>
  );
}

/**
 * Зимний морозный фон со снежинками и мягким боке для шапки главной страницы.
 */
export function NewYearSnowBackground() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Мягкое зимнее свечение */}
      <div className="absolute -left-16 -top-8 h-48 w-64 rounded-full bg-sky-200/45 blur-3xl" />
      <div className="absolute right-0 -top-10 h-48 w-64 rounded-full bg-amber-100/45 blur-3xl" />
      <div className="absolute left-1/2 -translate-x-1/2 top-4 h-32 w-80 rounded-full bg-white/70 blur-2xl" />

      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1200 200"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Боке и снежная пыль */}
        <g fill="#ffffff">
          <circle cx="85" cy="115" r="3" opacity="0.8" />
          <circle cx="155" cy="152" r="2" opacity="0.65" />
          <circle cx="230" cy="88" r="2.6" opacity="0.7" />
          <circle cx="310" cy="162" r="2.2" opacity="0.6" />
          <circle cx="420" cy="48" r="1.8" opacity="0.6" />
          <circle cx="770" cy="46" r="2" opacity="0.6" />
          <circle cx="890" cy="156" r="2.4" opacity="0.7" />
          <circle cx="965" cy="96" r="2.8" opacity="0.75" />
          <circle cx="1050" cy="148" r="2" opacity="0.65" />
          <circle cx="1135" cy="118" r="3" opacity="0.8" />
          <circle cx="190" cy="130" r="8" opacity="0.22" />
          <circle cx="1010" cy="126" r="9" opacity="0.22" />
          <circle cx="520" cy="165" r="7" opacity="0.25" />
          <circle cx="690" cy="160" r="6" opacity="0.25" />
        </g>

        {/* Кристальные снежинки */}
        <CrystalSnowflake x={70} y={145} scale={1.05} opacity={0.85} />
        <CrystalSnowflake x={265} y={150} scale={0.75} opacity={0.65} />
        <CrystalSnowflake x={390} y={120} scale={0.6} opacity={0.55} />
        <CrystalSnowflake x={815} y={125} scale={0.65} opacity={0.55} />
        <CrystalSnowflake x={935} y={152} scale={0.85} opacity={0.7} />
        <CrystalSnowflake x={1120} y={142} scale={1.1} opacity={0.85} />
      </svg>
    </div>
  );
}

/**
 * Верхняя реалистичная хвойная гирлянда с пушистыми иголками, огоньками и шарами.
 */
export function NewYearGarland() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 h-28 overflow-hidden select-none z-10"
      aria-hidden="true"
    >
      {/* Единая гирлянда для плавного перехода на десктопе и мобильных */}
      <svg
        className="absolute left-0 top-0 h-28 w-[340px] sm:w-[440px] md:w-[500px]"
        viewBox="0 0 340 105"
        preserveAspectRatio="xMinYMin meet"
        fill="none"
      >
        <defs>
          <radialGradient id="fairyGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="30%" stopColor="#fef08a" />
            <stop offset="65%" stopColor="#facc15" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="goldBauble" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="45%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#78350f" />
          </radialGradient>
          <radialGradient id="redBauble" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fecaca" />
            <stop offset="45%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </radialGradient>
        </defs>

        {/* Слой хвойных иголок */}
        <g strokeLinecap="round">
          {LEFT_NEEDLES.map((n, i) => (
            <line
              key={i}
              x1={n.x1}
              y1={n.y1}
              x2={n.x2}
              y2={n.y2}
              stroke={n.color}
              strokeWidth={n.width}
            />
          ))}
        </g>

        {/* Ёлочные шары */}
        <g>
          <line x1="158" y1="18" x2="158" y2="38" stroke="#d97706" strokeWidth="1.2" />
          <rect x="155" y="36" width="6" height="3.5" rx="1" fill="#fbbf24" />
          <circle cx="158" cy="48" r="9.5" fill="url(#goldBauble)" />
          <ellipse cx="155" cy="44" rx="2.5" ry="1.5" fill="#ffffff" opacity="0.65" transform="rotate(-25 155 44)" />

          <line x1="74" y1="24" x2="74" y2="42" stroke="#d97706" strokeWidth="1.1" />
          <rect x="71.5" y="40" width="5" height="3" rx="1" fill="#fbbf24" />
          <circle cx="74" cy="50" r="7.5" fill="url(#redBauble)" />
          <ellipse cx="71.5" cy="47" rx="2" ry="1.2" fill="#ffffff" opacity="0.65" transform="rotate(-25 71.5 47)" />
        </g>

        {/* Тёплая гирлянда-огоньки */}
        {[
          { x: 18, y: 16, r: 12 },
          { x: 52, y: 24, r: 11 },
          { x: 96, y: 22, r: 13 },
          { x: 136, y: 20, r: 11 },
          { x: 192, y: 15, r: 12 },
          { x: 242, y: 9, r: 10 },
          { x: 290, y: 4, r: 9 },
        ].map((l, idx) => (
          <g key={idx}>
            <circle cx={l.x} cy={l.y} r={l.r} fill="url(#fairyGlow)" />
            <circle cx={l.x} cy={l.y} r={3.2} fill="#fffbeb" />
          </g>
        ))}
      </svg>

      {/* Правая зеркальная ветка */}
      <svg
        className="absolute right-0 top-0 h-28 w-[340px] sm:w-[440px] md:w-[500px] -scale-x-100"
        viewBox="0 0 340 105"
        preserveAspectRatio="xMinYMin meet"
        fill="none"
      >
        <g strokeLinecap="round">
          {LEFT_NEEDLES.map((n, i) => (
            <line
              key={i}
              x1={n.x1}
              y1={n.y1}
              x2={n.x2}
              y2={n.y2}
              stroke={n.color}
              strokeWidth={n.width}
            />
          ))}
        </g>

        {/* На правой ветке — золотой и красный шары в другом порядке */}
        <g>
          <line x1="158" y1="18" x2="158" y2="37" stroke="#d97706" strokeWidth="1.2" />
          <rect x="155" y="35" width="6" height="3.5" rx="1" fill="#fbbf24" />
          <circle cx="158" cy="47" r="9" fill="url(#redBauble)" />
          <ellipse cx="155" cy="43" rx="2.5" ry="1.5" fill="#ffffff" opacity="0.65" transform="rotate(-25 155 43)" />

          <line x1="88" y1="24" x2="88" y2="41" stroke="#d97706" strokeWidth="1.1" />
          <rect x="85.5" y="39" width="5" height="3" rx="1" fill="#fbbf24" />
          <circle cx="88" cy="49" r="7.5" fill="url(#goldBauble)" />
          <ellipse cx="85.5" cy="46" rx="2" ry="1.2" fill="#ffffff" opacity="0.65" transform="rotate(-25 85.5 46)" />
        </g>

        {[
          { x: 22, y: 15, r: 12 },
          { x: 60, y: 24, r: 11 },
          { x: 108, y: 22, r: 13 },
          { x: 146, y: 19, r: 11 },
          { x: 198, y: 14, r: 12 },
          { x: 248, y: 8, r: 10 },
          { x: 294, y: 4, r: 9 },
        ].map((l, idx) => (
          <g key={idx}>
            <circle cx={l.x} cy={l.y} r={l.r} fill="url(#fairyGlow)" />
            <circle cx={l.x} cy={l.y} r={3.2} fill="#fffbeb" />
          </g>
        ))}
      </svg>

      {/* Центральная нить тёплых огоньков для широких экранов */}
      <svg
        className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-0 h-14 w-[480px]"
        viewBox="0 0 480 56"
        fill="none"
      >
        <path
          d="M0 2 Q240 16 480 2"
          stroke="#14532d"
          strokeWidth="2.5"
          strokeOpacity="0.6"
        />
        {[65, 130, 195, 240, 285, 350, 415].map((cx, idx) => (
          <g key={idx}>
            <circle cx={cx} cy={9 + (idx === 3 ? 2 : 0)} r="9" fill="url(#fairyGlow)" />
            <circle cx={cx} cy={9 + (idx === 3 ? 2 : 0)} r="2.5" fill="#fffbeb" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Объёмная шапка Санты для буквы «E» в логотипе.
 */
export function SantaHatIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 44"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hatRed" x1="8" y1="6" x2="36" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="55%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
      </defs>
      {/* Лёгкая тень на букву */}
      <ellipse cx="20" cy="34" rx="14" ry="3.5" fill="#000000" opacity="0.12" />
      {/* Свисающий хвост колпака */}
      <path
        d="M9 27 C10 11, 23 3, 38 9 C41 10, 42 15, 39 19 C35 16, 32 18, 32 27 Z"
        fill="url(#hatRed)"
      />
      {/* Складка на ткани */}
      <path
        d="M15 24 C17 14, 24 9, 34 11"
        stroke="#fca5a5"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Пушистый белый отворот */}
      <rect
        x="5"
        y="24"
        width="29"
        height="9"
        rx="4.5"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="1"
      />
      {/* Пушистый помпон */}
      <circle cx="40" cy="15" r="4.8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.9" />
    </svg>
  );
}

/**
 * Искрящаяся золотая звёздочка справа от логотипа.
 */
export function GoldStarIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="starGold" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>
      </defs>
      <path
        d="M14 2 L16.8 9.8 L25 10.5 L18.7 15.9 L20.7 24 L14 19.6 L7.3 24 L9.3 15.9 L3 10.5 L11.2 9.8 Z"
        fill="url(#starGold)"
        stroke="#fef08a"
        strokeWidth="0.8"
      />
    </svg>
  );
}

/**
 * Снежинки и тёплое золотое боке для праздничного рекламного баннера.
 */
export function NewYearBannerDecor() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Тёплое золотое свечение в правом нижнем углу */}
      <div className="absolute -right-12 -bottom-12 h-64 w-64 rounded-full bg-amber-300/25 blur-3xl" />
      <div className="absolute right-1/4 top-0 h-44 w-44 rounded-full bg-rose-300/10 blur-2xl" />

      <svg
        className="h-full w-full"
        viewBox="0 0 900 300"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Крупные мягкие круги боке */}
        <g fill="#fef08a">
          <circle cx="120" cy="40" r="14" opacity="0.08" />
          <circle cx="310" cy="25" r="22" opacity="0.09" />
          <circle cx="520" cy="52" r="18" opacity="0.11" />
          <circle cx="640" cy="195" r="26" opacity="0.08" />
          <circle cx="785" cy="36" r="16" opacity="0.12" />
        </g>

        {/* Яркие искры */}
        <g fill="#fef9c3">
          <circle cx="88" cy="54" r="2" opacity="0.7" />
          <circle cx="215" cy="242" r="2.2" opacity="0.6" />
          <circle cx="425" cy="72" r="1.8" opacity="0.75" />
          <circle cx="540" cy="222" r="2.6" opacity="0.65" />
          <circle cx="670" cy="58" r="2.2" opacity="0.8" />
          <circle cx="792" cy="245" r="2.5" opacity="0.7" />
          <circle cx="848" cy="96" r="2" opacity="0.65" />
          <circle cx="615" cy="115" r="1.6" opacity="0.7" />
          <circle cx="715" cy="160" r="1.8" opacity="0.6" />
        </g>

        {/* Ажурные кристальные снежинки */}
        <CrystalSnowflake x={560} y={108} scale={1.55} opacity={0.18} />
        <CrystalSnowflake x={765} y={76} scale={2.35} opacity={0.22} />
        <CrystalSnowflake x={470} y={235} scale={1.45} opacity={0.14} />
        <CrystalSnowflake x={175} y={210} scale={1.15} opacity={0.12} />
      </svg>
    </div>
  );
}

/**
 * Праздничный 3D-стилизованный магазинчик-подарок с золотым бантом и вывеской «24».
 */
export function NewYearStoreGiftIllustration() {
  return (
    <svg
      className="ad-emoji-float w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 drop-shadow-2xl"
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="giftGlow" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="goldRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>

      {/* Золотое свечение под подарком */}
      <circle cx="90" cy="108" r="68" fill="url(#giftGlow)" />

      {/* Вывеска «24» на стойках */}
      <rect x="65" y="42" width="4" height="16" fill="#78350f" />
      <rect x="93" y="42" width="4" height="16" fill="#78350f" />
      <rect x="52" y="18" width="58" height="30" rx="6" fill="#991b1b" stroke="#fde047" strokeWidth="2.5" />
      <text
        x="81"
        y="39"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="19"
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
      >
        24
      </text>

      {/* Корпус магазина */}
      <rect x="34" y="84" width="112" height="68" rx="10" fill="#ffffff" />
      {/* Теневая грань справа */}
      <rect x="132" y="84" width="14" height="68" rx="4" fill="#e2e8f0" opacity="0.6" />

      {/* Витрины с голубым стеклом и бликом */}
      <rect x="44" y="104" width="26" height="36" rx="4" fill="#bae6fd" stroke="#94a3b8" strokeWidth="1.5" />
      <line x1="48" y1="114" x2="62" y2="108" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      <rect x="110" y="104" width="26" height="36" rx="4" fill="#bae6fd" stroke="#94a3b8" strokeWidth="1.5" />
      <line x1="114" y1="114" x2="128" y2="108" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />

      {/* Красно-белая маркиза (козырёк) */}
      <path d="M24 88 L34 62 H146 L156 88 Z" fill="#dc2626" />
      <path d="M46 62 L40 88 H62 L65 62 Z" fill="#ffffff" />
      <path d="M81 62 L80 88 H100 L99 62 Z" fill="#ffffff" />
      <path d="M115 62 L118 88 H140 L134 62 Z" fill="#ffffff" />
      {/* Скруглённый край маркизы */}
      <rect x="24" y="84" width="132" height="8" rx="4" fill="#b91c1c" opacity="0.25" />

      {/* Шапка снега на крыше */}
      <path
        d="M28 62 C55 54, 125 54, 152 62 C148 69, 134 67, 120 65 C102 69, 78 69, 60 65 C46 67, 32 69, 28 62 Z"
        fill="#f8fafc"
      />

      {/* Золотая подарочная лента */}
      <rect x="82" y="62" width="16" height="90" fill="url(#goldRibbon)" />
      <rect x="34" y="114" width="112" height="12" fill="url(#goldRibbon)" opacity="0.95" />

      {/* Объёмный золотой бант сверху */}
      <path
        d="M90 64 C66 42, 48 54, 62 67 C73 72, 84 67, 90 64 Z"
        fill="url(#goldRibbon)"
        stroke="#92400e"
        strokeWidth="1.2"
      />
      <path
        d="M90 64 C114 42, 132 54, 118 67 C107 72, 96 67, 90 64 Z"
        fill="url(#goldRibbon)"
        stroke="#92400e"
        strokeWidth="1.2"
      />
      <circle cx="90" cy="64" r="7" fill="#fbbf24" stroke="#92400e" strokeWidth="1.2" />

      {/* Сугробы снизу */}
      <ellipse cx="90" cy="154" rx="64" ry="7" fill="#f1f5f9" opacity="0.95" />
    </svg>
  );
}
