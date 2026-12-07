import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  MessageCircleMore,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Users,
} from "lucide-react";
import { Api } from "@/services/service";
import { HOUSTONS_VOICE_URL, localized } from "@/services/houstonsVoice";
import { userContext } from "@/pages/_app";

const ZONE = "America/Chicago";
const DAY = 24 * 60 * 60 * 1000;

const TONE_STYLES = {
  positive: { Icon: ThumbsUp, icon: "text-[#2E7D32]", bar: "#2E7D32", text: "text-[#2E7D32]" },
  negative: { Icon: ThumbsDown, icon: "text-[#E53935]", bar: "#F97316", text: "text-[#F97316]" },
  neutral: { Icon: MessageCircleMore, icon: "text-[#F97316]", bar: "#FACC15", text: "text-[#EAB308]" },
};
const EXTRA_BARS = ["#0EA5E9", "#8B5CF6", "#EC4899", "#14B8A6", "#64748B"];

function optionStyle(option, index) {
  const style = TONE_STYLES[option.tone] || TONE_STYLES.neutral;
  // Beyond the first few neutral options, give each bar its own color so results stay readable
  if (option.tone === "neutral" && index >= 3) {
    const color = EXTRA_BARS[index % EXTRA_BARS.length];
    return { ...style, bar: color, color };
  }
  return style;
}

function useFormatDate() {
  const { i18n } = useTranslation();
  const locale = i18n.language?.toLowerCase().startsWith("vi") ? "vi-VN" : "en-US";
  return useCallback(
    (value) => new Date(value).toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric", timeZone: ZONE }),
    [locale]
  );
}

function StatusBadge({ status }) {
  const { t } = useTranslation();
  if (status === "live") {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-[#e8f6e6] px-3 py-1 text-sm font-medium text-[#1f5e22]">
        <span className="h-2.5 w-2.5 rounded-full bg-[#2E7D32]" />
        {t("Live")}
      </span>
    );
  }
  if (status === "upcoming") {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
        <CalendarDays className="h-4 w-4" />
        {t("Coming Soon")}
      </span>
    );
  }
  return <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-600">{t("Ended")}</span>;
}

function PollCard({ poll, onVoted, toaster }) {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const formatDate = useFormatDate();
  const [user] = useContext(userContext);
  const isSignedIn = Boolean(user?.token);
  const isVietnamese = i18n.language?.toLowerCase().startsWith("vi");
  const [selected, setSelected] = useState(poll.myVote?.option || "");
  const [feedback, setFeedback] = useState(poll.myVote?.feedback || "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelected(poll.myVote?.option || "");
    setFeedback(poll.myVote?.feedback || "");
  }, [poll._id, poll.myVote?.option, poll.myVote?.feedback]);

  const isLive = poll.status === "live";
  const question = localized(poll, "question", isVietnamese);
  const description = localized(poll, "description", isVietnamese);
  const votedOption = poll.options.find((option) => String(option._id) === String(poll.myVote?.option));
  const unchanged = Boolean(poll.myVote) && selected === poll.myVote.option && feedback.trim() === (poll.myVote.feedback || "");
  const signInHref = `/signIn?redirect=${encodeURIComponent(router.asPath)}`;
  const daysLeft = Math.max(Math.ceil((new Date(poll.endDate) - Date.now()) / DAY), 0);

  const submitVote = async () => {
    if (!isSignedIn) {
      router.push(signInHref);
      return;
    }
    if (!selected) {
      toaster?.({ type: "error", message: t("Choose an option to vote") });
      return;
    }
    setSubmitting(true);
    try {
      const res = await Api("post", `houstonsVoice/polls/${poll._id}/vote`, { option: selected, feedback: feedback.trim() }, router);
      if (!res?.status) throw new Error(res?.message);
      onVoted(res.data);
      toaster?.({ type: "success", message: poll.myVote ? t("Your vote has been updated") : t("Thank you for voting!") });
    } catch (error) {
      toaster?.({ type: "error", message: error?.message || t("Unable to save your vote. Please try again.") });
    } finally {
      setSubmitting(false);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}${HOUSTONS_VOICE_URL}/${poll._id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: question, url });
      } else {
        await navigator.clipboard.writeText(url);
        toaster?.({ type: "success", message: t("Link copied") });
      }
    } catch {
      // Closing the share sheet is not an error
    }
  };

  let actionLabel = t("Submit Vote");
  if (!isSignedIn) actionLabel = t("Sign in to Vote");
  else if (poll.myVote) actionLabel = t("Update Vote");

  return (
    <article className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
      <div className="p-4 md:p-6">
        <div className="grid grid-cols-[1fr_38%] gap-3 md:grid-cols-[1fr_320px] md:gap-6">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 rounded-full bg-[#e8f6e6] px-3 py-1 text-[12px] font-bold uppercase tracking-wide text-[#1f3d1f] md:text-sm">
                <BarChart3 className="h-4 w-4 text-[#2E7D32]" strokeWidth={3} />
                {t("Community Poll")}
              </span>
              <StatusBadge status={poll.status} />
            </div>
            <h1 className="text-[20px] font-extrabold leading-tight text-[#1f5e22] md:text-[32px]">{question}</h1>
            {description && <p className="mt-2 whitespace-pre-line text-[13px] text-gray-600 md:text-[17px]">{description}</p>}
          </div>
          <img src={poll.image} alt="" className="aspect-[4/3] w-full self-start rounded-2xl object-cover" />
        </div>

        <div
          role="radiogroup"
          aria-label={question}
          className={`mt-5 grid gap-2 md:gap-3 ${poll.options.length === 2 ? "grid-cols-2" : poll.options.length === 4 ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2 sm:grid-cols-3"}`}
        >
          {poll.options.map((option, index) => {
            const { Icon, icon } = optionStyle(option, index);
            const active = String(selected) === String(option._id);
            return (
              <button
                key={option._id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={!isLive || submitting}
                onClick={() => setSelected(String(option._id))}
                className={`flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2 text-[14px] font-semibold text-gray-900 transition md:text-[17px] ${active
                  ? "border-[#2E7D32] bg-[#e8f6e6]"
                  : "border-gray-200 bg-white hover:border-[#9fd09f]"
                  } disabled:cursor-default ${!isLive && !active ? "opacity-70" : ""}`}
              >
                <Icon className={`h-5 w-5 flex-shrink-0 md:h-6 md:w-6 ${icon}`} />
                <span className="min-w-0 break-words text-left">{localized(option, "label", isVietnamese)}</span>
              </button>
            );
          })}
        </div>

        {isLive && isSignedIn && poll.allowFeedback && (
          <label className="mt-4 block">
            <span className="mb-1 block text-sm font-medium text-gray-700">{t("Add a comment (optional)")}</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
              placeholder={t("Share more about your opinion...")}
              className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-gray-900 outline-none focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10"
            />
          </label>
        )}

        {votedOption && (
          <p className="mt-4 flex items-center gap-2 text-sm font-medium text-[#1f5e22]">
            <CheckCircle2 className="h-5 w-5" />
            {t("You voted: {{option}}", { option: localized(votedOption, "label", isVietnamese) })}
          </p>
        )}

        {isLive ? (
          <button
            type="button"
            onClick={submitVote}
            disabled={submitting || (isSignedIn && (!selected || unchanged))}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#2E7D32] py-3.5 text-[17px] font-semibold text-white transition hover:bg-[#256628] disabled:cursor-not-allowed disabled:opacity-50 md:text-[20px]"
          >
            {!isSignedIn && <Lock className="h-5 w-5" />}
            {submitting ? t("Saving...") : actionLabel}
          </button>
        ) : (
          <p className="mt-4 rounded-full bg-gray-100 py-3.5 text-center font-semibold text-gray-600">
            {poll.status === "upcoming"
              ? t("Voting opens on {{date}}", { date: formatDate(poll.startDate) })
              : t("This poll has ended")}
          </p>
        )}

        <div className="mt-6 border-t border-gray-100 pt-5">
          <div className="mb-4 flex items-center gap-3">
            <BarChart3 className="h-9 w-9 text-[#2E7D32]" strokeWidth={3} />
            <div>
              <h2 className="text-lg font-bold text-gray-900 md:text-xl">{t("Poll Results")}</h2>
              <p className="text-sm text-gray-500">{t("{{total}} total votes", { total: poll.totalVotes.toLocaleString() })}</p>
            </div>
          </div>
          <div className="space-y-3">
            {poll.options.map((option, index) => {
              const style = optionStyle(option, index);
              return (
                <div key={option._id} className="grid grid-cols-[minmax(90px,28%)_1fr_48px] items-center gap-3">
                  <span className="truncate text-[14px] font-medium text-gray-900 md:text-[16px]">{localized(option, "label", isVietnamese)}</span>
                  <span className="h-3 overflow-hidden rounded-full bg-gray-100">
                    <span className="block h-full rounded-full transition-all duration-500" style={{ width: `${option.percent}%`, backgroundColor: style.bar }} />
                  </span>
                  <span className={`text-right text-[15px] font-bold md:text-[17px] ${style.color ? "" : style.text}`} style={style.color ? { color: style.color } : undefined}>
                    {option.percent}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-gray-200 bg-[#f8faf8] px-2 py-4 text-[12px] md:text-sm">
        <div className="flex items-center justify-center gap-2 px-2">
          <Users className="h-7 w-7 flex-shrink-0 text-[#2E7D32]" />
          <div>
            <p className="font-bold text-gray-900">{poll.totalVotes.toLocaleString()}</p>
            <p className="text-gray-500">{t("total votes")}</p>
          </div>
        </div>
        <div className="flex items-center justify-center gap-2 px-2">
          <CalendarDays className="h-7 w-7 flex-shrink-0 text-[#2E7D32]" />
          <div>
            {poll.status === "live" && (
              <>
                <p className="font-bold text-gray-900">
                  {daysLeft <= 1 ? t("Last day") : t("{{count}} days left", { count: daysLeft })}
                </p>
                <p className="text-gray-500">{t("until {{date}}", { date: formatDate(poll.endDate) })}</p>
              </>
            )}
            {poll.status === "upcoming" && (
              <>
                <p className="font-bold text-gray-900">{t("Starts")}</p>
                <p className="text-gray-500">{formatDate(poll.startDate)}</p>
              </>
            )}
            {poll.status === "ended" && (
              <>
                <p className="font-bold text-gray-900">{t("Ended")}</p>
                <p className="text-gray-500">{formatDate(poll.endDate)}</p>
              </>
            )}
          </div>
        </div>
        <button type="button" onClick={share} className="flex items-center justify-center gap-2 px-2 text-left">
          <Share2 className="h-7 w-7 flex-shrink-0 text-[#2E7D32]" />
          <span>
            <span className="block font-bold text-gray-900">{t("Share")}</span>
            <span className="block text-gray-500">{t("Invite others to vote")}</span>
          </span>
        </button>
      </div>
    </article>
  );
}

function OtherPollRow({ poll }) {
  const { t, i18n } = useTranslation();
  const formatDate = useFormatDate();
  const isVietnamese = i18n.language?.toLowerCase().startsWith("vi");
  let meta = t("{{total}} total votes", { total: poll.totalVotes.toLocaleString() });
  if (poll.status === "upcoming") meta = t("Starts on {{date}}", { date: formatDate(poll.startDate) });
  else if (poll.status === "live") meta = t("Open until {{date}}", { date: formatDate(poll.endDate) });

  return (
    <Link
      href={`${HOUSTONS_VOICE_URL}/${poll._id}`}
      className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm transition-shadow hover:shadow-md md:gap-5 md:p-4"
    >
      <img src={poll.image} alt="" className="h-20 w-28 flex-shrink-0 rounded-xl object-cover md:h-24 md:w-36" />
      <div className="min-w-0 flex-1">
        <div className="mb-1">
          <StatusBadge status={poll.status} />
        </div>
        <p className="line-clamp-2 text-[15px] font-bold leading-snug text-gray-900 md:text-lg">{localized(poll, "question", isVietnamese)}</p>
        <p className="mt-0.5 text-[13px] text-gray-500">{meta}</p>
      </div>
      <ChevronRight className="h-6 w-6 flex-shrink-0 text-gray-500" />
    </Link>
  );
}

// Houston's Voice: the featured poll (or the one in the URL) and the other published polls
export default function HoustonsVoicePage({ pollId, toaster }) {
  const router = useRouter();
  const { t } = useTranslation();
  const [polls, setPolls] = useState(null);
  const [single, setSingle] = useState(null);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(() => {
    setError("");
    const requests = [Api("get", "houstonsVoice/polls", null, router)];
    // A poll that is hidden or missing shows a message instead of failing the whole page
    if (pollId) requests.push(Api("get", `houstonsVoice/polls/${pollId}`, null, router).catch(() => null));
    Promise.all(requests)
      .then(([list, one]) => {
        setPolls(Array.isArray(list?.data) ? list.data : []);
        setSingle(one?.data || null);
      })
      .catch((err) => setError(err?.message || t("Unable to load polls")));
  }, [pollId, router, t]);

  useEffect(() => {
    load();
  }, [load]);

  const featured = useMemo(() => {
    if (pollId) return single;
    return polls?.[0] || null;
  }, [pollId, single, polls]);

  const others = (polls || []).filter((poll) => poll._id !== featured?._id);
  const visibleOthers = showAll ? others : others.slice(0, 3);

  const onVoted = (updated) => {
    setPolls((current) => current?.map((poll) => (poll._id === updated._id ? updated : poll)) || current);
    if (single?._id === updated._id) setSingle(updated);
  };

  return (
    <>
      <Head>
        <title>{`${t("Houston's Voice")} | Bách Hóa Houston`}</title>
        <meta name="description" content={t("Community polls and feedback for a better Houston together.")} />
      </Head>
      <div className="mx-auto max-w-5xl px-0 pb-10 md:px-4 md:pt-4">
        <img
          src="/houstons-voice-banner.jpg"
          alt={t("Houston's Voice — Community Polls, Feedback, A Better Houston Together")}
          className="w-full md:rounded-3xl"
        />

        <div className="px-4 md:px-0">
          <div className="my-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => (pollId ? router.push(HOUSTONS_VOICE_URL) : router.push("/"))}
              className="rounded-full p-1 text-gray-800 hover:bg-gray-100"
              aria-label={t("Back")}
            >
              <ChevronLeft className="h-7 w-7" />
            </button>
            <h2 className="text-2xl font-bold text-gray-900 md:text-3xl">{t("Houston's Voice")}</h2>
          </div>

          {error ? (
            <div role="alert" className="rounded-2xl bg-white p-6 text-center text-gray-700">
              {error}{" "}
              <button type="button" onClick={load} className="font-semibold text-[#2E7D32] underline">
                {t("Retry")}
              </button>
            </div>
          ) : polls === null ? (
            <div className="h-96 animate-pulse rounded-3xl bg-white" aria-label={t("Loading")} />
          ) : !featured ? (
            <div className="rounded-3xl bg-white p-8 text-center text-gray-600">
              {pollId ? t("This poll is not available.") : t("There are no community polls right now. Please check back soon.")}
            </div>
          ) : (
            <PollCard key={featured._id} poll={featured} onVoted={onVoted} toaster={toaster} />
          )}

          {others.length > 0 && (
            <section className="mt-8">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">{t("Other Polls")}</h2>
                {others.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAll((value) => !value)}
                    className="flex items-center gap-1 text-lg font-semibold text-[#2E7D32]"
                  >
                    {showAll ? t("Show Less") : t("View All")}
                    <ChevronRight className={`h-5 w-5 transition-transform ${showAll ? "rotate-90" : ""}`} />
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {visibleOthers.map((poll) => (
                  <OtherPollRow key={poll._id} poll={poll} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
