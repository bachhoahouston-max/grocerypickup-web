import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "react-i18next";
import { Roboto } from "next/font/google";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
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

// Houston's Voice uses Roboto (variable weight, with Vietnamese glyphs) instead of the site's Poppins
const roboto = Roboto({ subsets: ["latin", "vietnamese"], display: "swap" });

const ZONE = "America/Chicago";
const DAY = 24 * 60 * 60 * 1000;

const TONE_STYLES = {
  positive: { Icon: ThumbsUp, icon: "#2E7D32", bar: "#2E7D32", percent: "#2E7D32" },
  negative: { Icon: ThumbsDown, icon: "#E53935", bar: "#F97316", percent: "#F97316" },
  neutral: { Icon: MessageCircleMore, icon: "#F97316", bar: "#FACC15", percent: "#EAB308" },
};
const EXTRA_COLORS = ["#0EA5E9", "#8B5CF6", "#EC4899", "#14B8A6", "#64748B"];

function optionStyle(option, index) {
  const style = TONE_STYLES[option.tone] || TONE_STYLES.neutral;
  // Beyond the first few neutral options, give each bar its own color so results stay readable
  if (option.tone === "neutral" && index >= 3) {
    const color = EXTRA_COLORS[index % EXTRA_COLORS.length];
    return { ...style, bar: color, percent: color };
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

function useIsVietnamese() {
  const { i18n } = useTranslation();
  return i18n.language?.toLowerCase().startsWith("vi");
}

function StatusBadge({ status }) {
  const { t } = useTranslation();
  if (status === "live") {
    return (
      <span className="inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#e8f6e6] px-2 py-[3px] text-[12px] font-medium leading-4 text-[#1f5e22]">
        <span className="h-2 w-2 rounded-full bg-[#2E7D32]" />
        {t("Live")}
      </span>
    );
  }
  if (status === "upcoming") {
    return (
      <span className="inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-blue-50 px-2 py-[3px] text-[12px] font-medium leading-4 text-blue-700">
        <CalendarDays className="h-3.5 w-3.5" />
        {t("Coming Soon")}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-shrink-0 whitespace-nowrap rounded-full bg-gray-100 px-2 py-[3px] text-[12px] font-medium leading-4 text-gray-600">
      {t("Ended")}
    </span>
  );
}

function FooterItem({ Icon, title, description, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className="flex min-w-0 items-center justify-center gap-1.5 px-1 text-left"
    >
      <Icon className="h-6 w-6 flex-shrink-0 text-[#2E7D32]" strokeWidth={1.8} />
      <span className="min-w-0">
        <span className="block text-[12px] font-bold leading-4 text-gray-900">{title}</span>
        <span className="block text-[11px] font-normal leading-[14px] text-gray-500">{description}</span>
      </span>
    </Tag>
  );
}

function PollCard({ poll, onVoted, toaster }) {
  const router = useRouter();
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const isVietnamese = useIsVietnamese();
  const [user] = useContext(userContext);
  const isSignedIn = Boolean(user?.token);
  const [selected, setSelected] = useState(poll.myVote?.option || "");
  const [feedback, setFeedback] = useState(poll.myVote?.feedback || "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelected(poll.myVote?.option || "");
    setFeedback(poll.myVote?.feedback || "");
  }, [poll._id, poll.myVote?.option, poll.myVote?.feedback]);

  // Total page views. A view is counted once per browser session, so refreshing does not add to it.
  const [views, setViews] = useState(poll.views || 0);
  useEffect(() => {
    setViews(poll.views || 0);
    if (poll.status !== "live") return;
    const key = `hv-viewed-${poll._id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // storage unavailable: count this visit once for this page load
    }
    Api("post", `houstonsVoice/polls/${poll._id}/view`, {}, router)
      .then((res) => {
        if (res?.status && typeof res.data?.views === "number") setViews(res.data.views);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poll._id]);

  const isLive = poll.status === "live";
  const question = localized(poll, "question", isVietnamese);
  // The poll's own description, or the standard invitation when it has none
  const description = localized(poll, "description", isVietnamese) || t("Bách Hoá Houston wants to hear your opinion.");
  const votedOption = poll.options.find((option) => String(option._id) === String(poll.myVote?.option));
  const unchanged = Boolean(poll.myVote) && selected === poll.myVote.option && feedback.trim() === (poll.myVote.feedback || "");
  const signInHref = `/signIn?redirect=${encodeURIComponent(router.asPath)}`;
  const daysLeft = Math.max(Math.ceil((new Date(poll.endDate) - Date.now()) / DAY), 0);
  const optionColumns = poll.options.length === 3 ? "grid-cols-3" : poll.options.length >= 5 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2";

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

  let dateTitle = t("Ended");
  let dateDescription = formatDate(poll.endDate);
  if (poll.status === "live") {
    dateTitle = daysLeft <= 1 ? t("Last day") : t("{{count}} days left", { count: daysLeft });
    dateDescription = t("until {{date}}", { date: formatDate(poll.endDate) });
  } else if (poll.status === "upcoming") {
    dateTitle = t("Starts");
    dateDescription = formatDate(poll.startDate);
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="p-3">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#e8f6e6] px-2 py-[3px] text-[12px] font-bold uppercase leading-4 text-[#1f3d1f]">
            <BarChart3 className="h-3.5 w-3.5 text-[#2E7D32]" strokeWidth={3} />
            {t("Community Poll")}
          </span>
          <StatusBadge status={poll.status} />
        </div>

        <div className="flex items-start gap-2.5">
          <div className="min-w-0 flex-1">
            <h1 className="text-[20px] font-bold leading-[23px] text-[#174a1a]">{question}</h1>
            <p className="mt-1 whitespace-pre-line text-[13px] font-normal leading-[17px] text-gray-600">{description}</p>
          </div>
          <img src={poll.image} alt="" className="h-[110px] w-[110px] flex-shrink-0 rounded-xl object-cover" />
        </div>

        <div role="radiogroup" aria-label={question} className={`mt-3 grid gap-2 ${optionColumns}`}>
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
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] border px-2 py-1 text-[16px] font-semibold leading-5 text-gray-900 shadow-[0_3px_8px_rgba(0,0,0,0.14),0_1px_2px_rgba(0,0,0,0.1)] transition ${active
                  ? "border-[#2E7D32] bg-[#e8f6e6]"
                  : "border-gray-300 bg-white hover:border-[#9fd09f]"
                  } disabled:cursor-default ${!isLive && !active ? "opacity-70" : ""}`}
              >
                <Icon className="h-5 w-5 flex-shrink-0" style={{ color: icon }} strokeWidth={1.8} />
                <span className="min-w-0 break-words text-center">{localized(option, "label", isVietnamese)}</span>
              </button>
            );
          })}
        </div>

        {isLive && isSignedIn && poll.allowFeedback && (
          <label className="mt-2.5 block">
            <span className="mb-1 block text-[13px] font-medium text-gray-700">{t("Add a comment (optional)")}</span>
            <textarea
              rows={2}
              maxLength={1000}
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
              placeholder={t("Share more about your opinion...")}
              className="w-full rounded-[10px] border border-gray-300 px-3 py-2 text-[14px] text-gray-900 outline-none focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10"
            />
          </label>
        )}

        {votedOption && (
          <p className="mt-2.5 flex items-center gap-1.5 text-[13px] font-medium text-[#1f5e22]">
            <CheckCircle2 className="h-4 w-4" />
            {t("You voted: {{option}}", { option: localized(votedOption, "label", isVietnamese) })}
          </p>
        )}

        {isLive ? (
          <button
            type="button"
            onClick={submitVote}
            disabled={submitting || (isSignedIn && (!selected || unchanged))}
            className="mt-2.5 flex h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#2E7D32] text-[16px] font-semibold text-white transition hover:bg-[#256628] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!isSignedIn && <Lock className="h-[18px] w-[18px]" />}
            {submitting ? t("Saving...") : actionLabel}
          </button>
        ) : (
          <p className="mt-2.5 flex h-[42px] items-center justify-center rounded-full bg-gray-100 text-[14px] font-semibold text-gray-600">
            {poll.status === "upcoming"
              ? t("Voting opens on {{date}}", { date: formatDate(poll.startDate) })
              : t("This poll has ended")}
          </p>
        )}

        <div className="mt-3 border-t border-gray-100 pt-3">
          <div className="mb-2.5 flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-[#2E7D32]" strokeWidth={3} />
            <div>
              <h2 className="text-[18px] font-bold leading-[22px] text-gray-900">{t("Poll Results")}</h2>
              <p className="flex flex-wrap items-center gap-x-3 text-[13px] font-normal leading-4 text-gray-500">
                <span>{t("{{total}} total votes", { total: poll.totalVotes.toLocaleString() })}</span>
                <span className="flex items-center gap-1">
                  <Eye className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  {t("{{total}} total views", { total: views.toLocaleString() })}
                </span>
              </p>
            </div>
          </div>
          <div className="space-y-2">
            {poll.options.map((option, index) => {
              const style = optionStyle(option, index);
              return (
                <div key={option._id} className="grid grid-cols-[minmax(72px,34%)_1fr_42px] items-center gap-2.5">
                  <span className="break-words text-[14px] font-medium leading-[18px] text-gray-900">{localized(option, "label", isVietnamese)}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-gray-100">
                    <span className="block h-full rounded-full transition-all duration-500" style={{ width: `${option.percent}%`, backgroundColor: style.bar }} />
                  </span>
                  <span className="text-right text-[14px] font-bold" style={{ color: style.percent }}>
                    {option.percent}%
                  </span>
                </div>
              );
            })}
          </div>
          {poll.isSealed && poll.verificationCode && (
            <p className="mt-2.5 text-[12px] leading-4 text-gray-500">
              {t("Final results, sealed when the poll closed. Verification code: {{code}}", { code: poll.verificationCode })}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-gray-200 bg-[#f7f8f7] p-3">
        <FooterItem Icon={Users} title={poll.totalVotes.toLocaleString()} description={t("total votes")} />
        <FooterItem Icon={CalendarDays} title={dateTitle} description={dateDescription} />
        <FooterItem Icon={Share2} title={t("Share")} description={t("Invite others to vote")} onClick={share} />
      </div>
    </article>
  );
}

function OtherPollRow({ poll }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const isVietnamese = useIsVietnamese();
  let meta = t("{{total}} total votes", { total: poll.totalVotes.toLocaleString() });
  if (poll.status === "upcoming") meta = t("Starts on {{date}}", { date: formatDate(poll.startDate) });
  else if (poll.status === "live") meta = t("Open until {{date}}", { date: formatDate(poll.endDate) });

  return (
    <Link
      href={`${HOUSTONS_VOICE_URL}/${poll._id}`}
      className="flex items-center gap-2.5 rounded-2xl border border-gray-100 bg-white p-2.5 shadow-sm transition-shadow hover:shadow-md"
    >
      <img src={poll.image} alt="" className="h-[72px] w-[96px] flex-shrink-0 rounded-xl object-cover" />
      <div className="min-w-0 flex-1">
        <StatusBadge status={poll.status} />
        <p className="mt-1 line-clamp-2 text-[14px] font-semibold leading-[18px] text-gray-900">{localized(poll, "question", isVietnamese)}</p>
        <p className="mt-0.5 text-[12px] text-gray-500">{meta}</p>
      </div>
      <ChevronRight className="h-5 w-5 flex-shrink-0 text-gray-500" />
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
      <div className={`${roboto.className} mx-auto max-w-3xl px-[10px] pb-6 pt-2.5 md:pt-6`}>
        <div className="overflow-hidden rounded-2xl">
          <img
            src="/houstons-voice-banner.jpg"
            alt={t("Houston's Voice — Community Polls, Feedback, A Better Houston Together")}
            className="block w-full"
          />
        </div>

        <div className="my-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => (pollId ? router.push(HOUSTONS_VOICE_URL) : router.push("/"))}
            className="rounded-full p-1 text-gray-800 hover:bg-gray-100"
            aria-label={t("Back")}
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h2 className="text-[22px] font-bold leading-7 text-gray-900">{t("Houston's Voice")}</h2>
        </div>

        {error ? (
          <div role="alert" className="rounded-2xl bg-white p-4 text-center text-[14px] text-gray-700">
            {error}{" "}
            <button type="button" onClick={load} className="font-semibold text-[#2E7D32] underline">
              {t("Retry")}
            </button>
          </div>
        ) : polls === null ? (
          <div className="h-96 animate-pulse rounded-2xl bg-white" aria-label={t("Loading")} />
        ) : !featured ? (
          <div className="rounded-2xl bg-white p-6 text-center text-[14px] text-gray-600">
            {pollId ? t("This poll is not available.") : t("There are no community polls right now. Please check back soon.")}
          </div>
        ) : (
          <PollCard key={featured._id} poll={featured} onVoted={onVoted} toaster={toaster} />
        )}

        {others.length > 0 && (
          <section className="mt-3">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[20px] font-bold leading-6 text-gray-900">{t("Other Polls")}</h2>
              {others.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAll((value) => !value)}
                  className="flex items-center gap-0.5 text-[14px] font-semibold text-[#2E7D32]"
                >
                  {showAll ? t("Show Less") : t("View All")}
                  <ChevronRight className={`h-4 w-4 transition-transform ${showAll ? "rotate-90" : ""}`} />
                </button>
              )}
            </div>
            <div className="space-y-2.5">
              {visibleOthers.map((poll) => (
                <OtherPollRow key={poll._id} poll={poll} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
