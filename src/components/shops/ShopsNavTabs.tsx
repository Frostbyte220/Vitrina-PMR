"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Store as StoreIcon, Flame } from "lucide-react";

interface ShopsNavTabsProps {
  activeTab: "all" | "top";
  citiesParam?: string;
}

/**
 * Переключатель вкладок между «Все магазины» (/shops) и «Топ недели» (/top)
 * с плавной анимацией вытеснения активной плашки.
 */
export function ShopsNavTabs({ activeTab, citiesParam }: ShopsNavTabsProps) {
  const router = useRouter();
  const [visualTab, setVisualTab] = useState<"all" | "top">(activeTab);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setVisualTab(activeTab);
  }, [activeTab]);

  useEffect(() => {
    return () => {
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, []);

  const qs = citiesParam ? `?cities=${encodeURIComponent(citiesParam)}` : "";
  const allHref = `/shops${qs}`;
  const topHref = `/top${qs}`;

  const handleSwitch = (
    e: React.MouseEvent<HTMLAnchorElement>,
    target: "all" | "top",
    href: string
  ) => {
    if (target === visualTab) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    setVisualTab(target);
    if (navTimerRef.current) clearTimeout(navTimerRef.current);
    navTimerRef.current = setTimeout(() => {
      router.replace(href, { scroll: false });
    }, 220);
  };

  return (
    <div className="relative inline-flex items-center rounded-full bg-gray-100 p-1 border border-gray-200/80">
      <Link
        href={allHref}
        replace
        prefetch={true}
        onClick={(e) => handleSwitch(e, "all", allHref)}
        className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors duration-200 ${
          visualTab === "all"
            ? "text-gray-900"
            : "text-gray-600 hover:text-gray-900"
        }`}
      >
        {visualTab === "all" && (
          <motion.span
            layoutId="shops-tab-pill"
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm"
          />
        )}
        <StoreIcon className="h-4 w-4" />
        <span>Все магазины</span>
      </Link>

      <Link
        href={topHref}
        replace
        prefetch={true}
        onClick={(e) => handleSwitch(e, "top", topHref)}
        className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors duration-200 ${
          visualTab === "top"
            ? "text-white"
            : "text-amber-700 hover:text-amber-800"
        }`}
      >
        {visualTab === "top" && (
          <motion.span
            layoutId="shops-tab-pill"
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm"
          />
        )}
        <Flame
          className={`h-4 w-4 transition-colors ${
            visualTab === "top" ? "fill-current text-white" : "text-amber-500"
          }`}
        />
        <span>Топ недели</span>
      </Link>
    </div>
  );
}
