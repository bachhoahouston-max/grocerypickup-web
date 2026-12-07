import { useRouter } from "next/router";
import HoustonsVoicePage from "@/components/HoustonsVoicePage";
import { getHoustonsVoicePageProps } from "@/services/houstonsVoice";

export const getServerSideProps = getHoustonsVoicePageProps;

export default function HoustonsVoicePoll({ toaster }) {
  const router = useRouter();
  const pollId = typeof router.query.id === "string" ? router.query.id : "";
  if (!pollId) return null;
  return <HoustonsVoicePage pollId={pollId} toaster={toaster} />;
}
