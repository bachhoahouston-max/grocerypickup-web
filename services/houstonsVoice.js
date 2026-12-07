import { APP_PLATFORM, ConstantsUrl } from "@/services/service";

export const HOUSTONS_VOICE_URL = "/houstons-voice";

async function getHoustonsVoiceSettings(signal = AbortSignal.timeout(5000)) {
  const response = await fetch(`${ConstantsUrl}houstonsVoice/settings?platform=${APP_PLATFORM}`, {
    cache: "no-store",
    signal,
  });
  if (!response.ok) throw new Error("Unable to load Houston's Voice.");
  const result = await response.json();
  if (!result.status || typeof result.data?.isVisible !== "boolean") {
    throw new Error("Invalid Houston's Voice settings.");
  }
  return result.data;
}

// The home tile only shows when the module is on and at least one poll is published
export async function isHoustonsVoiceVisible(signal) {
  const { isVisible, hasPolls } = await getHoustonsVoiceSettings(signal);
  return isVisible && hasPolls;
}

export async function getHoustonsVoicePageProps({ res }) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const { isVisible } = await getHoustonsVoiceSettings();
    return isVisible ? { props: {} } : { notFound: true };
  } catch {
    return { notFound: true };
  }
}

// Picks the Vietnamese text when the site is in Vietnamese and a translation exists
export const localized = (item, field, isVietnamese) =>
  (isVietnamese ? item?.[`v_${field}`] || item?.[field] : item?.[field] || item?.[`v_${field}`]) || "";
