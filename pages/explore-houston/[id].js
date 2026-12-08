import React, { useEffect, useMemo, useRef, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  SendHorizonal,
  Star,
  Tag,
  X,
} from "lucide-react";
import { Api } from "@/services/service";
import { getStoreOpenStatus, formatTime } from "@/services/storeHours";
import { getStoreModulePageProps } from "@/services/storeModule";
import { StoreBookmarkButton, StoreBookmarksError, useStoreBookmarks } from "@/components/StoreBookmarks";

export const getServerSideProps = getStoreModulePageProps;

const DAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const timeAgo = (value) => {
  if (!value) return "";
  const date = new Date(value);
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (!Number.isFinite(minutes)) return "";
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return date.toLocaleDateString();
};

export default function StoreDetails({ loader, toaster }) {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const { isSignedIn, signInHref } = useStoreBookmarks();
  const [store, setStore] = useState(null);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [comments, setComments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewFeedback, setReviewFeedback] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const chatListRef = useRef(null);
  const [commentText, setCommentText] = useState("");
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const viewRecordedRef = useRef("");

  const isVietnamese = i18n.language?.toLowerCase().startsWith("vi");
  const getText = (englishKey, vietnameseKey) =>
    isVietnamese
      ? store?.[vietnameseKey] || store?.[englishKey]
      : store?.[englishKey] || store?.[vietnameseKey];
  const category = useMemo(
    () => (typeof store?.category === "object" ? store.category : null),
    [store]
  );
  const categoryName = isVietnamese
    ? category?.v_name || category?.name
    : category?.name || category?.v_name;
  const title = getText("title", "title_v") || t("Store details");
  const additionalImages = Array.isArray(store?.additionalImages) ? store.additionalImages : [];
  const storePhotos = [store?.image, ...additionalImages].filter(Boolean);
  const mainPhoto = storePhotos[selectedPhotoIndex] || storePhotos[0];
  const ownReview = reviews.find((review) => review.isMine);
  const openStatus = getStoreOpenStatus(store);
  const hasHours = Array.isArray(store?.openingHours) && store.openingHours.length > 0;

  const loadComments = (storeId) => {
    setCommentsLoading(true);
    return Api("get", `getStoreComments/${storeId}`, null, router)
      .then((response) => {
        if (response?.status) setComments(Array.isArray(response.data) ? response.data : []);
      })
      .catch((error) => {
        toaster?.({ type: "error", message: error?.message || t("Unable to load live chat") });
      })
      .finally(() => setCommentsLoading(false));
  };

  const loadReviews = (storeId) => {
    return Api("get", `getStoreReviews/${storeId}`, null, router)
      .then((response) => {
        if (response?.status) setReviews(Array.isArray(response.data) ? response.data : []);
      })
      .catch((error) => {
        toaster?.({ type: "error", message: error?.message || t("Unable to load store reviews") });
      });
  };

  useEffect(() => {
    if (!router.isReady || !router.query.id) return;

    let active = true;
    loader?.(true);
    Api("get", `getStoreById/${router.query.id}`, null, router)
      .then((response) => {
        if (!active) return;
        if (response?.status && response?.data) {
          setStore(response.data);
          setSelectedPhotoIndex(0);
          loadComments(router.query.id);
          loadReviews(router.query.id);
          if (viewRecordedRef.current !== router.query.id) {
            viewRecordedRef.current = router.query.id;
            Api("post", `recordStoreView/${router.query.id}`, null, router)
              .then((viewResponse) => {
                if (active && viewResponse?.status && viewResponse?.data) {
                  setStore((current) => ({
                    ...current,
                    viewCount: viewResponse.data.viewCount,
                  }));
                }
              })
              .catch((error) => {
                if (active) {
                  toaster?.({
                    type: "error",
                    message: error?.message || t("Unable to record store view"),
                  });
                }
              });
          }
        } else {
          throw new Error(response?.message || t("Store not found"));
        }
      })
      .catch((error) => {
        if (active) {
          toaster?.({
            type: "error",
            message: error?.message || t("Unable to load store"),
          });
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          loader?.(false);
        }
      });

    return () => {
      active = false;
    };
  }, [router.isReady, router.query.id]);

  const submitComment = (event) => {
    event.preventDefault();
    const comment = commentText.trim();
    if (!isSignedIn || !comment) return;

    setCommentSubmitting(true);
    Api("post", `createStoreComment/${router.query.id}`, { comment }, router)
      .then((response) => {
        if (!response?.status) throw new Error(response?.message || t("Unable to send message"));
        setCommentText("");
        return loadComments(router.query.id);
      })
      .then(() => {
        if (chatListRef.current) chatListRef.current.scrollTop = 0;
      })
      .then(() => toaster?.({ type: "success", message: t("Message sent successfully") }))
      .catch((error) => toaster?.({ type: "error", message: error?.message || t("Unable to send message") }))
      .finally(() => setCommentSubmitting(false));
  };

  const submitReview = (event) => {
    event.preventDefault();
    if (!isSignedIn || !selectedRating) return;
    setReviewSubmitting(true);
    Api(
      "post",
      `createStoreReview/${router.query.id}`,
      { rating: selectedRating, feedback: reviewFeedback.trim() },
      router
    )
      .then((response) => {
        if (!response?.status) throw new Error(response?.message || t("Unable to submit review"));
        setStore((current) => ({
          ...current,
          averageRating: response.data.averageRating,
          reviewCount: response.data.reviewCount,
        }));
        setSelectedRating(0);
        setReviewModalOpen(false);
        return loadReviews(router.query.id);
      })
      .then(() => toaster?.({ type: "success", message: t("Review submitted successfully") }))
      .catch((error) => toaster?.({ type: "error", message: error?.message || t("Unable to submit review") }))
      .finally(() => setReviewSubmitting(false));
  };

  const openReviewModal = () => {
    if (!isSignedIn) {
      router.push(signInHref);
      return;
    }
    setSelectedRating(ownReview?.rating || 0);
    setReviewFeedback(ownReview?.feedback || "");
    setReviewModalOpen(true);
  };

  const deleteReview = () => {
    if (!isSignedIn || !ownReview?._id || !window.confirm(t("Delete your review?"))) return;
    setReviewSubmitting(true);
    Api("delete", `deleteStoreReview/${ownReview._id}`, null, router)
      .then((response) => {
        if (!response?.status) throw new Error(response?.message || t("Unable to delete review"));
        setSelectedRating(0);
        setReviewModalOpen(false);
        setStore((current) => ({
          ...current,
          averageRating: response.data.averageRating,
          reviewCount: response.data.reviewCount,
        }));
        return loadReviews(router.query.id);
      })
      .then(() => toaster?.({ type: "success", message: t("Review deleted successfully") }))
      .catch((error) => toaster?.({ type: "error", message: error?.message || t("Unable to delete review") }))
      .finally(() => setReviewSubmitting(false));
  };

  const specialty = getText("specialty", "specialty_v");
  const details = [
    { label: t("Address"), value: store?.address, icon: MapPin },
    { label: t("Phone"), value: store?.phone, icon: Phone, href: `tel:${store?.phone}` },
    { label: t("Email"), value: store?.email, icon: Mail, href: `mailto:${store?.email}` },
    { label: t("Website"), value: store?.website, icon: Globe, href: store?.website },
    { label: t("City"), value: store?.city, icon: Building2 },
    { label: t("Company"), value: store?.companyName, icon: Building2 },
  ].filter((detail) => detail.value);

  return (
    <>
      <Head>
        <title>{title} | Bach Hoa Houston</title>
        <meta
          name="description"
          content={getText("shortDescription", "shortDescription_v") || title}
        />
      </Head>
      <main className="min-h-screen bg-[var(--theme-var)] px-4 pb-8 pt-3 md:px-10 md:py-12">
        <div className="mx-auto max-w-5xl">
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-[#206B3A] hover:underline md:mb-6"
          >
            <ArrowLeft size={18} />
            {t("Back to stores")}
          </button>

          {loading ? (
            <div className="rounded-2xl bg-white px-6 py-20 text-center shadow-sm">
              <p className="text-gray-600">{t("Loading...")}</p>
            </div>
          ) : store ? (
            <div>
              <article className="overflow-hidden rounded-3xl bg-white shadow-sm">
                <div id="store-main-photo" className="relative h-64 bg-[#edf6ef] md:h-96">
                  {mainPhoto ? (
                    <img src={mainPhoto} alt={title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#206B3A]">
                      <Tag size={88} strokeWidth={1.2} />
                    </div>
                  )}
                  {categoryName && (
                    <span className="absolute left-5 top-5 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-[#206B3A] shadow-sm">
                      {categoryName}
                    </span>
                  )}
                </div>
                <div className={`px-6 pb-6 md:px-10 md:pb-10 ${storePhotos.length > 1 ? "pt-4" : "pt-6 md:pt-10"}`}>
                  {storePhotos.length > 1 && (
                    <div role="group" aria-label={t("Store photos")} className="mb-4 grid max-w-[28rem] grid-cols-5 gap-1.5 sm:gap-3">
                      {storePhotos.map((photo, index) => (
                        <button
                          key={`${photo}-${index}`}
                          type="button"
                          aria-label={t("Show photo {{number}}", { number: index + 1 })}
                          aria-controls="store-main-photo"
                          aria-pressed={index === selectedPhotoIndex}
                          onClick={() => setSelectedPhotoIndex(index)}
                          className="h-11 overflow-hidden rounded-lg border border-gray-200 bg-white p-0.5 transition hover:border-[#206B3A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#206B3A] aria-pressed:border-[#206B3A] aria-pressed:ring-1 aria-pressed:ring-[#206B3A] sm:h-14"
                        >
                          <img src={photo} alt="" className="h-full w-full rounded-md object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                  <StoreBookmarksError />
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h1 className="text-3xl font-bold text-gray-900 md:text-4xl">{title}</h1>
                      {/* {store.verification && (
                      <p className="mt-3 inline-flex items-center gap-2 text-sm text-[#206B3A]">
                        <CheckCircle2 size={17} />
                        {store.verification}
                      </p>
                    )} */}
                    </div>
                    <StoreBookmarkButton storeId={store._id} storeName={title} showLabel className="px-3 text-sm font-semibold" />
                  </div>
                  <p className="mt-6 max-w-3xl text-base leading-7 text-gray-600">
                    {getText("shortDescription", "shortDescription_v")}
                  </p>
                  {specialty && (
                    <p className="mt-3 w-fit max-w-full rounded-md bg-amber-100 px-3 py-2 text-sm break-words text-amber-950">
                      <span className="font-semibold">{t("Specialty")}:</span> {specialty}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <p className="inline-flex items-center gap-2 text-sm font-medium text-gray-600">
                      <Eye size={18} className="text-[#206B3A]" />
                      {store.viewCount || 0} {t("views")}
                    </p>
                    <p className="inline-flex items-center gap-2 text-sm font-semibold text-amber-500">
                      <Star size={18} fill="currentColor" />
                      {Number(store.averageRating || 0).toFixed(1)} ({store.reviewCount || 0} {t("reviews")})
                    </p>
                    {openStatus && (
                      <p
                        className={`inline-flex items-center gap-2 text-sm font-semibold ${openStatus.isOpen ? "text-green-600" : "text-red-500"}`}
                      >
                        <Clock size={18} />
                        {openStatus.isOpen ? t("Open") : t("Closed")}
                      </p>
                    )}
                  </div>
                  {hasHours && (
                    <div className="mt-6 max-w-md rounded-xl border border-gray-100 bg-gray-50 p-4">
                      <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        <Clock size={16} className="text-[#206B3A]" />
                        {t("Opening hours")}
                      </p>
                      <ul className="space-y-1 text-sm">
                        {[1, 2, 3, 4, 5, 6, 0].map((day) => {
                          const entry = store.openingHours.find((item) => item.day === day);
                          const isToday = openStatus?.todayHours?.day === day;
                          return (
                            <li
                              key={day}
                              className={`flex justify-between gap-4 ${isToday ? "font-semibold text-gray-900" : "text-gray-600"}`}
                            >
                              <span>{t(DAY_LABELS[day])}</span>
                              <span>
                                {!entry || entry.isClosed
                                  ? t("Closed")
                                  : `${formatTime(entry.open)} - ${formatTime(entry.close)}`}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                  {details.length > 0 && (
                    <div className="mt-8 grid gap-4 sm:grid-cols-2">
                      {details.map(({ label, value, icon: Icon, href }) => (
                        <div key={label} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                            <Icon size={16} className="text-[#206B3A]" />
                            {label}
                          </p>
                          {href ? (
                            <a
                              href={href}
                              target={href.startsWith("http") ? "_blank" : undefined}
                              rel={href.startsWith("http") ? "noreferrer" : undefined}
                              className="mt-2 block break-words text-sm text-gray-800 hover:text-[#206B3A] hover:underline"
                            >
                              {value}
                            </a>
                          ) : (
                            <p className="mt-2 text-sm text-gray-800">{value}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>

              <section aria-labelledby="store-chat-title" className="my-6 overflow-hidden rounded-3xl border border-[#b7c8ae] bg-[#fffcf6] shadow-md shadow-green-950/10">
                <div className="relative isolate overflow-hidden bg-linear-to-r from-[#163a20] to-[#24502a] px-5 py-4 text-white sm:px-7 md:px-10 md:py-5">
                  <div aria-hidden="true" className="pointer-events-none absolute -right-10 -bottom-12 -z-10 h-20 w-44 -rotate-18 rounded-[50%] border-t-[7px] border-[#b4cf64]/35 shadow-[0_-6px_0_#a3c45133]" />
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h2 id="store-chat-title" className="text-2xl font-bold tracking-tight md:text-4xl">{t("Live chat")}</h2>
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#ffdc8d] px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[#173c23] md:text-sm">
                        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-current" />
                        {t("Live")}
                      </span>
                      <span className="text-sm tabular-nums text-white/90">({comments.length})</span>
                    </div>
                  </div>
                </div>
                <div className="px-5 pt-3 pb-5 sm:px-7 md:px-10 md:pb-7">
                  <p className="text-base font-medium text-gray-600">{t("Join the Conversation")}</p>
                  <div ref={chatListRef} className="mt-4 max-h-[420px] space-y-4 overflow-y-auto pr-1" aria-busy={commentsLoading}>
                    {commentsLoading ? (
                      <p className="text-sm text-gray-500">{t("Loading live chat...")}</p>
                    ) : comments.length ? (
                      comments.map((item) => {
                        const name =
                          [item.posted_by?.username, item.posted_by?.lastname].filter(Boolean).join(" ") ||
                          t("Customer");
                        const createdAt = new Date(item.createdAt ?? "");
                        const hasTimestamp = Number.isFinite(createdAt.getTime());
                        return (
                          <div key={item._id} className="flex items-start gap-3">
                            <div aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#2f7846] to-[#194b2b] text-base font-semibold text-white md:size-12">
                              {name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#1f3d1f] [overflow-wrap:anywhere] md:text-base">{name}</p>
                              {hasTimestamp && (
                                <time dateTime={createdAt.toISOString()} className="block text-xs text-gray-600">
                                  {createdAt.toLocaleString(isVietnamese ? "vi-VN" : "en-US", {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                    timeZone: "America/Chicago",
                                  })}
                                </time>
                              )}
                              <p className="mt-1 inline-block max-w-full rounded-2xl rounded-tl-sm bg-[#e9f5e8] px-3.5 py-1.5 text-sm leading-relaxed whitespace-pre-wrap text-[#203729] [overflow-wrap:anywhere] md:text-base">
                                {item.comment}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="rounded-xl border border-dashed border-[#c8d8c2] bg-[#f3f8ee] p-5 text-center text-sm text-gray-600">
                        {t("No messages yet")}
                      </p>
                    )}
                  </div>
                  {isSignedIn ? (
                    <form onSubmit={submitComment} className="mt-5 flex items-center gap-2.5 sm:gap-3">
                      <input
                        type="text"
                        value={commentText}
                        onChange={(event) => setCommentText(event.target.value)}
                        placeholder={t("Add a comment...")}
                        aria-label={t("Write a message")}
                        disabled={commentSubmitting}
                        maxLength={2000}
                        className="h-12 min-w-0 flex-1 rounded-2xl border border-gray-300 bg-white px-4 text-base text-gray-800 shadow-sm placeholder:text-gray-500 focus:border-[#206B3A] focus:ring-2 focus:ring-[#206B3A]/25 focus:outline-none disabled:bg-gray-100 md:h-14"
                      />
                      <button
                        type="submit"
                        disabled={commentSubmitting || !commentText.trim()}
                        aria-label={t("Send live chat")}
                        className="inline-flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#194b2b] text-white shadow-sm transition enabled:hover:bg-[#206B3A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#206B3A] disabled:cursor-not-allowed disabled:bg-[#4d7056] md:size-14"
                      >
                        <SendHorizonal aria-hidden="true" size={24} strokeWidth={1.8} />
                      </button>
                    </form>
                  ) : (
                    <Link href={signInHref} className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#194b2b] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#206B3A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#206B3A]">
                      {t("Sign in to live chat")}
                    </Link>
                  )}
                </div>
              </section>

              <section className="mt-1 rounded-3xl bg-white p-6 shadow-sm md:p-10">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-3xl font-bold text-[#1f3d1f] md:text-4xl">{t("Store reviews")}</h2>
                    <span className="text-sm font-semibold text-amber-500">
                      {Number(store.averageRating || 0).toFixed(1)} / 5 ({store.reviewCount || 0})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={openReviewModal}
                    className="rounded-lg bg-[#206B3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#18532d]"
                  >
                    {isSignedIn ? (ownReview ? t("Edit your review") : t("Add Review")) : t("Sign in to review")}
                  </button>
                </div>
                <div className="mt-1 space-y-1">
                  {reviews.length ? reviews.map((review) => {
                    const name = [review.posted_by?.username, review.posted_by?.lastname].filter(Boolean).join(" ") || t("Customer");
                    return (
                      <article key={review._id} className="border-t border-gray-100 pt-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="flex flex-wrap items-center gap-2 font-semibold text-gray-800">
                            {name}
                            {review.isMine && (
                              <span className="rounded-full bg-[#dff1df] px-2 py-0.5 text-xs font-semibold text-[#206B3A]">
                                {t("Your review")}
                              </span>
                            )}
                          </span>
                          <span className="flex items-center gap-1 text-amber-500">
                            <Star size={15} fill="currentColor" /> {review.rating}/5
                          </span>
                        </div>
                        {/* {review.feedback && (
                          <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-600">{review.feedback}</p>
                        )} */}
                        <p className="mt-1 text-xs text-gray-400">{timeAgo(review.createdAt)}</p>
                      </article>
                    );
                  }) : <p className="text-sm text-gray-500">{t("No reviews yet")}</p>}
                </div>
              </section>
              {isSignedIn && reviewModalOpen && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6"
                  role="presentation"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget) setReviewModalOpen(false);
                  }}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="store-review-title"
                    className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <h2 id="store-review-title" className="text-xl font-bold text-[#1f3d1f]">
                        {ownReview ? t("Edit your review") : t("Add Review")}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setReviewModalOpen(false)}
                        aria-label={t("Close")}
                        className="rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                      >
                        <X size={20} />
                      </button>
                    </div>
                    <p className="mt-5 text-sm font-medium text-gray-600">
                      {t("Rate this store")}
                    </p>
                    <form onSubmit={submitReview}>
                      <div className="mt-3 flex items-center justify-center gap-2" role="radiogroup" aria-label={t("Store rating")}>
                        {[1, 2, 3, 4, 5].map((rating) => (
                          <button
                            key={rating}
                            type="button"
                            onClick={() => setSelectedRating(rating)}
                            disabled={reviewSubmitting}
                            aria-label={`${rating} ${t("stars")}`}
                            className="rounded p-1 text-amber-400 transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Star size={32} fill={rating <= selectedRating ? "currentColor" : "none"} />
                          </button>
                        ))}
                      </div>
                      <label htmlFor="store-review-feedback" className="mt-5 block text-sm font-medium text-gray-600">
                        {t("Feedback")} <span className="font-normal text-gray-400">({t("optional")})</span>
                      </label>
                      <textarea
                        id="store-review-feedback"
                        value={reviewFeedback}
                        onChange={(event) => setReviewFeedback(event.target.value)}
                        maxLength={2000}
                        rows={4}
                        placeholder={t("Share your feedback")}
                        disabled={reviewSubmitting}
                        className="mt-2 w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 outline-none focus:border-[#206B3A] disabled:bg-gray-100"
                      />
                      <button
                        type="submit"
                        disabled={reviewSubmitting}
                        className="mt-6 w-full rounded-lg bg-[#206B3A] px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {ownReview ? t("Update review") : t("Submit review")}
                      </button>
                      {ownReview && (
                        <button
                          type="button"
                          onClick={deleteReview}
                          disabled={reviewSubmitting}
                          className="mt-3 w-full rounded-lg border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {t("Delete review")}
                        </button>
                      )}
                    </form>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-white px-6 py-20 text-center shadow-sm">
              <h1 className="text-xl font-semibold text-gray-800">{t("Store not found")}</h1>
              <p className="mt-2 text-sm text-gray-500">{t("Please return to the store list")}</p>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
