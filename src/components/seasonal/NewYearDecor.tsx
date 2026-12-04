import React from "react";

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
 * Объёмная шапка Санты, плотно сидящая на верхней грани буквы «E» со свисающим влево помпоном.
 */
export function SantaHatIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 40"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hatRed" x1="36" y1="6" x2="10" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="55%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient id="furBrim" x1="14" y1="26" x2="44" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>

      {/* Мягкая тень на букву «E» под отворотом */}
      <ellipse cx="29" cy="34.5" rx="13" ry="2.6" fill="#450a0a" opacity="0.22" />

      {/* Свисающий влево кончик колпака (задний план, чуть темнее) */}
      <path
        d="M21 15 C14 12, 8 15, 8 21 L15 22 C16 19, 18 17, 21 17 Z"
        fill="#991b1b"
      />

      {/* Основной конус красного колпака */}
      <path
        d="M16 27 C16 14, 22 6, 30 6 C37 6, 42 15, 42 25 Z"
        fill="url(#hatRed)"
      />

      {/* Верхний изгиб, переходящий налево */}
      <path
        d="M31 6.5 C23 5, 13 8, 8.5 18.5 C12 16, 17 15, 22 17 C24 12, 27 8, 31 6.5 Z"
        fill="url(#hatRed)"
      />

      {/* Световой блик на складке */}
      <path
        d="M15 11 C20 7.5, 27 7.5, 33 10.5"
        stroke="#fca5a5"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Пушистый белый отворот, сидящий прямо на верхней перекладине «E» */}
      <rect
        x="14"
        y="25"
        width="30"
        height="8.5"
        rx="4.25"
        transform="rotate(-6 29 29.25)"
        fill="url(#furBrim)"
        stroke="#cbd5e1"
        strokeWidth="0.9"
      />

      {/* Помпон слева */}
      <circle
        cx="8"
        cy="21"
        r="4.5"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="0.9"
      />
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
