import React from "react";

/**
 * Мягкий зимний фон со снежинками и боке для шапки главной страницы.
 */
export function NewYearSnowBackground() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Боке и мягкие блики */}
      <div className="absolute -left-10 top-6 h-36 w-36 rounded-full bg-sky-200/35 blur-2xl" />
      <div className="absolute right-6 top-2 h-40 w-40 rounded-full bg-amber-100/40 blur-2xl" />
      <div className="absolute left-1/2 -translate-x-1/2 bottom-0 h-24 w-72 rounded-full bg-white/60 blur-xl" />

      {/* Снежинки по краям */}
      <svg
        className="absolute inset-0 h-full w-full opacity-55"
        viewBox="0 0 800 180"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <g fill="#ffffff">
          <circle cx="48" cy="112" r="2.2" opacity="0.85" />
          <circle cx="115" cy="138" r="1.6" opacity="0.65" />
          <circle cx="176" cy="96" r="2.5" opacity="0.7" />
          <circle cx="255" cy="148" r="1.8" opacity="0.6" />
          <circle cx="545" cy="142" r="2" opacity="0.7" />
          <circle cx="628" cy="108" r="2.4" opacity="0.75" />
          <circle cx="695" cy="144" r="1.7" opacity="0.6" />
          <circle cx="752" cy="115" r="2.3" opacity="0.85" />
          <circle cx="330" cy="40" r="1.5" opacity="0.5" />
          <circle cx="470" cy="36" r="1.6" opacity="0.55" />
        </g>

        {/* Ажурные снежинки */}
        {[
          { x: 64, y: 136, s: 0.7 },
          { x: 205, y: 145, s: 0.55 },
          { x: 605, y: 144, s: 0.6 },
          { x: 736, y: 138, s: 0.75 },
        ].map((f, idx) => (
          <g
            key={idx}
            transform={`translate(${f.x}, ${f.y}) scale(${f.s})`}
            stroke="#cbd5e1"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.75"
          >
            <line x1="0" y1="-10" x2="0" y2="10" />
            <line x1="-8.6" y1="-5" x2="8.6" y2="5" />
            <line x1="-8.6" y1="5" x2="8.6" y2="-5" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Верхняя хвойная гирлянда с огоньками и ёлочными шарами (левый и правый верхние углы).
 */
export function NewYearGarland() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 h-20 overflow-hidden select-none z-10"
      aria-hidden="true"
    >
      {/* Левая ветка с огоньками */}
      <svg
        className="absolute -left-2 -top-1 w-56 sm:w-80 h-20 opacity-95"
        viewBox="0 0 320 80"
        fill="none"
      >
        <path
          d="M-10 0 C55 24, 140 20, 290 2"
          stroke="#14532d"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.9"
        />
        <path
          d="M0 8 C65 30, 155 24, 275 6"
          stroke="#166534"
          strokeWidth="8"
          strokeLinecap="round"
          opacity="0.95"
        />
        <path
          d="M15 4 C75 26, 135 28, 220 12"
          stroke="#15803d"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="3 5"
        />
        {/* Тёплые огоньки */}
        <circle cx="28" cy="14" r="4" fill="#fde047" />
        <circle cx="28" cy="14" r="8" fill="#fef08a" opacity="0.35" />
        <circle cx="72" cy="21" r="3.5" fill="#fef08a" />
        <circle cx="72" cy="21" r="7.5" fill="#fde047" opacity="0.35" />
        <circle cx="118" cy="21" r="4" fill="#fde047" />
        <circle cx="118" cy="21" r="8" fill="#fef08a" opacity="0.35" />
        <circle cx="168" cy="16" r="3.5" fill="#fef08a" />
        <circle cx="222" cy="10" r="3" fill="#fde047" />
        {/* Золотой шарик */}
        <line x1="192" y1="12" x2="192" y2="26" stroke="#d97706" strokeWidth="1.2" />
        <circle cx="192" cy="31" r="6" fill="url(#goldOrbL)" />
        <defs>
          <radialGradient id="goldOrbL" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="65%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#92400e" />
          </radialGradient>
        </defs>
      </svg>

      {/* Правая ветка с огоньками */}
      <svg
        className="absolute -right-2 -top-1 w-56 sm:w-80 h-20 opacity-95"
        viewBox="0 0 320 80"
        fill="none"
      >
        <path
          d="M330 0 C265 24, 180 20, 30 2"
          stroke="#14532d"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.9"
        />
        <path
          d="M320 8 C255 30, 165 24, 45 6"
          stroke="#166534"
          strokeWidth="8"
          strokeLinecap="round"
          opacity="0.95"
        />
        <path
          d="M305 4 C245 26, 185 28, 100 12"
          stroke="#15803d"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="3 5"
        />
        {/* Тёплые огоньки */}
        <circle cx="292" cy="14" r="4" fill="#fde047" />
        <circle cx="292" cy="14" r="8" fill="#fef08a" opacity="0.35" />
        <circle cx="248" cy="21" r="3.5" fill="#fef08a" />
        <circle cx="248" cy="21" r="7.5" fill="#fde047" opacity="0.35" />
        <circle cx="202" cy="21" r="4" fill="#fde047" />
        <circle cx="202" cy="21" r="8" fill="#fef08a" opacity="0.35" />
        <circle cx="152" cy="16" r="3.5" fill="#fef08a" />
        <circle cx="98" cy="10" r="3" fill="#fde047" />
        {/* Красный шарик */}
        <line x1="128" y1="12" x2="128" y2="25" stroke="#d97706" strokeWidth="1.2" />
        <circle cx="128" cy="30" r="5.5" fill="url(#redOrbR)" />
        <defs>
          <radialGradient id="redOrbR" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fca5a5" />
            <stop offset="60%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
}

/**
 * Новогодняя шапка Санты на букву «E» в логотипе.
 */
export function SantaHatIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 36"
      fill="none"
      aria-hidden="true"
    >
      {/* Красный колпак */}
      <path
        d="M8 24 C10 10, 22 4, 34 8 C30 13, 27 17, 28 24 Z"
        fill="#dc2626"
      />
      <path
        d="M11 22 C13 12, 22 7, 31 9"
        stroke="#ef4444"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Белая опушка */}
      <rect x="5" y="21" width="25" height="7" rx="3.5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="0.8" />
      {/* Помпон */}
      <circle cx="34" cy="9" r="4" fill="#ffffff" stroke="#e2e8f0" strokeWidth="0.8" />
    </svg>
  );
}

/**
 * Золотая звёздочка справа от логотипа.
 */
export function GoldStarIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 2 L14.4 8.6 L21.4 9.2 L16 13.8 L17.6 20.6 L12 16.9 L6.4 20.6 L8 13.8 L2.6 9.2 L9.6 8.6 Z"
        fill="#f59e0b"
        stroke="#fef08a"
        strokeWidth="1"
      />
    </svg>
  );
}

/**
 * Снежинки и золотое боке для праздничного рекламного баннера.
 */
export function NewYearBannerDecor() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      <svg
        className="h-full w-full"
        viewBox="0 0 900 300"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Золотые и белые искры */}
        <g fill="#fef08a">
          <circle cx="95" cy="48" r="2.2" opacity="0.6" />
          <circle cx="215" cy="240" r="2.5" opacity="0.5" />
          <circle cx="420" cy="70" r="2" opacity="0.7" />
          <circle cx="530" cy="220" r="3" opacity="0.55" />
          <circle cx="670" cy="52" r="2.4" opacity="0.75" />
          <circle cx="790" cy="245" r="2.8" opacity="0.65" />
          <circle cx="845" cy="92" r="2" opacity="0.6" />
        </g>

        {/* Лёгкие снежинки */}
        {[
          { x: 560, y: 120, s: 1.4, o: 0.18 },
          { x: 760, y: 78, s: 2.2, o: 0.22 },
          { x: 165, y: 205, s: 1.2, o: 0.14 },
          { x: 465, y: 235, s: 1.5, o: 0.16 },
        ].map((f, idx) => (
          <g
            key={idx}
            transform={`translate(${f.x}, ${f.y}) scale(${f.s})`}
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity={f.o}
          >
            <line x1="0" y1="-16" x2="0" y2="16" />
            <line x1="-13.8" y1="-8" x2="13.8" y2="8" />
            <line x1="-13.8" y1="8" x2="13.8" y2="-8" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Праздничный магазинчик-подарок с золотым бантом и табличкой «24» для главного баннера.
 */
export function NewYearStoreGiftIllustration() {
  return (
    <svg
      className="ad-emoji-float w-24 h-24 sm:w-36 sm:h-36 md:w-40 md:h-40 drop-shadow-2xl"
      viewBox="0 0 160 160"
      fill="none"
      aria-hidden="true"
    >
      {/* Свечение позади */}
      <circle cx="80" cy="92" r="56" fill="#fde047" opacity="0.22" />

      {/* Вывеска 24 на крыше */}
      <rect x="52" y="24" width="44" height="24" rx="5" fill="#991b1b" stroke="#fef08a" strokeWidth="2" />
      <text
        x="74"
        y="41"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="15"
        fontWeight="800"
        fontFamily="system-ui, sans-serif"
      >
        24
      </text>

      {/* Корпус магазина */}
      <rect x="34" y="76" width="92" height="58" rx="8" fill="#ffffff" />
      {/* Витрины */}
      <rect x="44" y="92" width="22" height="32" rx="3" fill="#bae6fd" stroke="#cbd5e1" strokeWidth="1.5" />
      <rect x="94" y="92" width="22" height="32" rx="3" fill="#bae6fd" stroke="#cbd5e1" strokeWidth="1.5" />

      {/* Маркиза / козырёк */}
      <path d="M26 76 L34 54 H126 L134 76 Z" fill="#dc2626" />
      <path d="M48 54 L44 76 H62 L64 54 Z" fill="#ffffff" />
      <path d="M96 54 L98 76 H116 L112 54 Z" fill="#ffffff" />

      {/* Снег на козырьке */}
      <path
        d="M28 54 C48 48, 112 48, 132 54 C128 60, 118 59, 108 57 C95 60, 65 60, 52 57 C42 59, 32 60, 28 54 Z"
        fill="#f8fafc"
      />

      {/* Золотая лента вертикальная и горизонтальная */}
      <rect x="74" y="54" width="12" height="80" fill="#f59e0b" />
      <rect x="34" y="98" width="92" height="10" fill="#f59e0b" opacity="0.92" />

      {/* Золотой бант сверху */}
      <path d="M80 56 C62 38, 48 48, 60 58 C68 62, 76 58, 80 56 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="1.2" />
      <path d="M80 56 C98 38, 112 48, 100 58 C92 62, 84 58, 80 56 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="1.2" />
      <circle cx="80" cy="56" r="6" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" />

      {/* Подарочная база/снег снизу */}
      <rect x="26" y="132" width="108" height="8" rx="4" fill="#f1f5f9" opacity="0.9" />
    </svg>
  );
}
