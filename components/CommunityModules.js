import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, Megaphone, Store } from "lucide-react";
import ExploreHoustonBanner, { EXPLORE_HOUSTON_URL } from "@/components/ExploreHoustonBanner";
import { isStoreModuleVisible } from "@/services/storeModule";
import { HOUSTONS_VOICE_URL, isHoustonsVoiceVisible } from "@/services/houstonsVoice";

const TILES = {
  explore: {
    href: EXPLORE_HOUSTON_URL,
    Icon: Store,
    title: "Explore Houston",
    subtitle: "Discover local businesses",
    box: "border-[#cfe8cf] bg-[#e8f6e6]",
    icon: "text-[#2E7D32]",
    divider: "bg-[#bcdcbc]",
    heading: "text-[#1f5e22]",
    body: "text-[#2E7D32]",
  },
  voice: {
    href: HOUSTONS_VOICE_URL,
    Icon: Megaphone,
    title: "Houston's Voice",
    subtitle: "Community polls & feedback",
    box: "border-[#fadcc0] bg-[#fff1e4]",
    icon: "text-[#F97316]",
    divider: "bg-[#f6d2b0]",
    heading: "text-[#6b2e0e]",
    body: "text-[#8a4a1f]",
  },
};

function ModuleTile({ tile }) {
  const { t } = useTranslation();
  const { Icon } = tile;
  return (
    <Link
      href={tile.href}
      className={`group relative flex min-w-0 items-center gap-2.5 overflow-hidden rounded-2xl border px-3 py-2.5 shadow-sm transition-shadow hover:shadow-md md:gap-4 md:px-5 md:py-4 ${tile.box}`}
    >
      <Icon className={`h-7 w-7 flex-shrink-0 md:h-11 md:w-11 ${tile.icon}`} strokeWidth={2} aria-hidden="true" />
      <span className={`h-8 w-px flex-shrink-0 md:h-12 ${tile.divider}`} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[14px] font-bold leading-tight md:text-[22px] ${tile.heading}`}>{t(tile.title)}</span>
        <span className={`block truncate text-[11px] leading-snug md:text-[15px] ${tile.body}`}>{t(tile.subtitle)}</span>
      </span>
      <ChevronRight
        className={`h-4 w-4 flex-shrink-0 transition-transform group-hover:translate-x-0.5 md:h-6 md:w-6 ${tile.icon}`}
        aria-hidden="true"
      />
    </Link>
  );
}

// Explore Houston and Houston's Voice entry points on the home page.
// With both modules on they sit side by side; Explore Houston alone keeps its full banner.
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

  if (visible.explore && !visible.voice) return <ExploreHoustonBanner />;

  const tiles = [visible.explore && TILES.explore, visible.voice && TILES.voice].filter(Boolean);
  if (!tiles.length) return null;

  return (
    <div className={`-mx-2 my-3 grid gap-2.5 md:-mx-4 md:my-6 md:gap-4 ${tiles.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
      {tiles.map((tile) => (
        <ModuleTile key={tile.href} tile={tile} />
      ))}
    </div>
  );
}
