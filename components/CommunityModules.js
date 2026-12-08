import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Megaphone, Store } from "lucide-react";
import { EXPLORE_HOUSTON_URL } from "@/components/ExploreHoustonBanner";
import { isStoreModuleVisible } from "@/services/storeModule";
import { HOUSTONS_VOICE_URL, isHoustonsVoiceVisible } from "@/services/houstonsVoice";

const TILES = {
  explore: {
    href: EXPLORE_HOUSTON_URL,
    Icon: Store,
    title: "Explore Houston",
    subtitle: "Discover local businesses",
    background: "#E9F5EA",
    curve: "#D3EBD5",
    icon: "#2E8B37",
    divider: "#B9DCBC",
    border: "#8FC795",
    heading: "#0F4A17",
    body: "#2E7D32",
  },
  voice: {
    href: HOUSTONS_VOICE_URL,
    Icon: Megaphone,
    title: "Houston's Voice",
    subtitle: "Community polls & feedback",
    background: "#FDEFE2",
    curve: "#FADDBF",
    icon: "#F7931E",
    divider: "#F3CFA6",
    border: "#EDB47A",
    heading: "#5A250B",
    body: "#7A3A12",
  },
};

function ModuleTile({ tile }) {
  const { t } = useTranslation();
  const { Icon } = tile;
  return (
    <Link
      href={tile.href}
      className="relative flex min-w-0 items-center gap-1.5 overflow-hidden rounded-xl px-2 py-1 shadow-[0_4px_12px_rgba(0,0,0,0.2),0_2px_4px_rgba(0,0,0,0.12)] transition-shadow hover:shadow-[0_6px_16px_rgba(0,0,0,0.26)] sm:gap-2.5 sm:px-3 sm:py-1.5 md:rounded-2xl md:px-4 md:py-2"
      style={{ backgroundColor: tile.background, border: `1px solid ${tile.border}` }}
    >
      {/* Curved shape in the bottom-right corner */}
      <svg
        className="pointer-events-none absolute bottom-0 right-0 h-full w-1/5"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 100 C 35 45, 65 25, 100 22 V100 Z" fill={tile.curve} />
      </svg>
      <Icon
        className="relative h-5 w-5 flex-shrink-0 sm:h-6 sm:w-6 md:h-8 md:w-8"
        style={{ color: tile.icon }}
        strokeWidth={2}
        aria-hidden="true"
      />
      <span className="relative h-6 w-[1.5px] flex-shrink-0 rounded-full sm:h-7 md:h-9" style={{ backgroundColor: tile.divider }} />
      <span className="relative min-w-0 flex-1">
        <span
          className="block text-[clamp(11px,3.3vw,13px)] font-bold leading-tight sm:text-[15px] md:text-[18px]"
          style={{ color: tile.heading }}
        >
          {t(tile.title)}
        </span>
        <span
          className="block text-[clamp(8.5px,2.5vw,10px)] leading-tight sm:text-[12px] md:text-[13px]"
          style={{ color: tile.body }}
        >
          {t(tile.subtitle)}
        </span>
      </span>
    </Link>
  );
}

// Explore Houston and Houston's Voice entry points on the home page, side by side
export default function CommunityModules() {
  const [visible, setVisible] = useState({ explore: false, voice: false });

  useEffect(() => {
    let active = true;
    Promise.all([
      isStoreModuleVisible().catch(() => false),
      isHoustonsVoiceVisible().catch(() => false),
    ]).then(([explore, voice]) => {
      if (active) setVisible({ explore, voice });
    });
    return () => {
      active = false;
    };
  }, []);

  const tiles = [visible.explore && TILES.explore, visible.voice && TILES.voice].filter(Boolean);
  if (!tiles.length) return null;

  return (
    <div className={`-mx-1 mt-2.5 grid gap-2 md:mt-4 md:gap-3 ${tiles.length > 1 ? "grid-cols-2" : "grid-cols-1 md:max-w-[50%]"}`}>
      {tiles.map((tile) => (
        <ModuleTile key={tile.href} tile={tile} />
      ))}
    </div>
  );
}
