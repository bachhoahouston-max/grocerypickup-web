import HoustonsVoicePage from "@/components/HoustonsVoicePage";
import { getHoustonsVoicePageProps } from "@/services/houstonsVoice";

export const getServerSideProps = getHoustonsVoicePageProps;

export default function HoustonsVoice({ toaster }) {
  return <HoustonsVoicePage toaster={toaster} />;
}
