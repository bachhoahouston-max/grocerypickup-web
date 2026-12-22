import React, { useContext, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { userContext, languageContext } from "./_app";
import { PiSignOutFill } from "react-icons/pi";
import Swal from "sweetalert2";
import {
  UserRound,
  History,
  Package,
  MapPin,
  Bell,
  ShieldCheck,
  Globe,
  RefreshCcw,
  Headphones,
  ChevronRight,
  MessageCircle,
  Trophy,
  Heart,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Api } from "@/services/service";
import TierCrown from "@/components/TierCrown";
import { tierColor } from "@/components/TierBadge";


function Account(props) {
  const router = useRouter();
  const [user, setUser] = useContext(userContext);
  const { t, i18n } = useTranslation();
  const { lang, changeLang } = useContext(languageContext);
  const [rewards, setRewards] = useState(null);

  useEffect(() => {
    if (!user?.token) return;
    // Card is optional; just hide it if the summary can't be loaded
    Api("get", "rewards/summary", "", router)
      .then((res) => setRewards(res?.data || null))
      .catch(() => setRewards(null));
  }, [user?.token]);

  // Opens the AI chat widget. widget.js (loaded in _app.js) injects a
  // `.lcw-bubble` button + `.lcw-panel`; on mobile the bubble is hidden via
  // CSS, so this button on the Help Center card is how users reach the chat.
  // The widget script is lazy-loaded, so poll briefly for the bubble before
  // giving up and sending the user to the Help Center page.
  const openChat = () => {
    if (typeof document === "undefined") return;

    const tryOpen = () => {
      const bubble = document.querySelector(".lcw-bubble");
      if (!bubble) return false;
      const panel = document.querySelector(".lcw-panel");
      // toggle() flips open/closed — only click when it's not already open.
      if (!panel || !panel.classList.contains("lcw-open")) bubble.click();
      return true;
    };

    if (tryOpen()) return;

    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      if (tryOpen()) {
        clearInterval(timer);
      } else if (tries >= 20) {
        clearInterval(timer);
        router.push("/HelpCenter");
      }
    }, 150);
  };

  const toggleLanguage = () => {
    const next = lang === "vi" ? "en" : "vi";
    try {
      changeLang(next);
      i18n.changeLanguage(next);
    } catch (err) {
      console.log(err.message);
    }
  };

  const menuItems = [
    {
      key: "orders",
      title: t("My Orders"),
      subtitle: t("View order history & tracking"),
      icon: Package,
      iconColor: "text-custom-green",
      iconBg: "bg-green-50",
      onClick: () => router.push("/Mybooking"),
    },
    {
      key: "rewards",
      title: t("Rewards"),
      subtitle: t("Your points & redeem rewards"),
      icon: Trophy,
      iconColor: "text-[#0B4F8A]",
      iconBg: "bg-blue-50",
      onClick: () => router.push("/rewards"),
    },
    {
      key: "saved",
      title: t("Saved Items"),
      subtitle: t("Products you saved for later"),
      icon: Heart,
      iconColor: "text-rose-500",
      iconBg: "bg-rose-50",
      onClick: () => router.push("/Favourite"),
    },
    {
      key: "history",
      title: t("My History"),
      subtitle: t("Your past orders & reviews"),
      icon: History,
      iconColor: "text-teal-600",
      iconBg: "bg-teal-50",
      onClick: () => router.push("/Myhistory"),
    },
    {
      key: "addresses",
      title: t("My Addresses"),
      subtitle: t("Manage delivery addresses"),
      icon: MapPin,
      iconColor: "text-custom-green",
      iconBg: "bg-green-50",
      onClick: () => router.push("/editProfile"),
    },
    // {
    //   key: "notifications",
    //   title: t("Notifications"),
    //   subtitle: t("Promotions & order updates"),
    //   icon: Bell,
    //   iconColor: "text-amber-500",
    //   iconBg: "bg-amber-50",
    //   onClick: () =>
    //     props?.toaster?.({ type: "info", message: t("Coming soon") }),
    // },
    {
      key: "security",
      title: t("Security"),
      subtitle: t("Change password"),
      icon: ShieldCheck,
      iconColor: "text-blue-600",
      iconBg: "bg-blue-50",
      onClick: () => router.push("/editProfile#change-password"),
    },
    {
      key: "language",
      title: t("Language"),
      subtitle: "English / Tiếng Việt",
      icon: Globe,
      iconColor: "text-purple-600",
      iconBg: "bg-purple-50",
      value: lang === "vi" ? "Tiếng Việt" : "English",
      onClick: toggleLanguage,
    },
    {
      key: "return",
      title: t("Return & Refund Policy"),
      subtitle: t("View return policy"),
      icon: RefreshCcw,
      iconColor: "text-orange-500",
      iconBg: "bg-orange-50",
      onClick: () => router.push("/ReturnPolicy"),
    },
    {
      key: "help",
      title: t("Help Center"),
      subtitle: t("Get in touch with us"),
      icon: Headphones,
      iconColor: "text-blue-500",
      iconBg: "bg-blue-50",
      onClick: () => router.push("/HelpCenter"),
    },
  ];

  const logout = () => {
    Swal.fire({
      text: t("Are you sure you want to logout?"),
      showCancelButton: true,
      confirmButtonText: t("Yes"),
      cancelButtonText: t("No"),
      confirmButtonColor: "#2e7d32",
      cancelButtonColor: "#2e7d32",
      customClass: {
        confirmButton: "px-12 rounded-xl",
        cancelButton:
          "px-12 py-2 rounded-lg text-white border-[12px] border-custom-green hover:none",
        text: "text-[20px] text-black",
        actions: "swal2-actions-no-hover",
        popup: "rounded-[15px] shadow-custom-green",
      },
      buttonsStyling: true,
      width: "320px",
    }).then(function (result) {
      if (result.isConfirmed) {
        localStorage.removeItem("userDetail");
        localStorage.removeItem("token");
        setUser(null);   // ✅ Reset context state also
        router.push("/");
      }
    });
  };


  return (
    <div className={`w-full  md:px-6 md:mt-8 mt-10 pb-8`}>
      <div className="max-w-6xl mx-auto">
        {!user?.token ? (
          <div className="flex flex-col justify-center items-center w-full md:min-h-[550px] min-h-[680px] gap-6">
            <div className="flex flex-col items-center gap-6 text-gray-700 text-[18px] font-medium">
              <UserRound className="w-20 h-20 text-custom-green" />
              <span className="text-center w-[80%]">
                {("You are not logged in. Please sign in to view your profile")}".
              </span>
            </div>
            <button
              className="bg-custom-green rounded-[15px] px-8 py-3 text-white text-[18px] font-semibold hover:bg-custom-green/90 transition-colors shadow-lg"
              onClick={() => router.push("/signIn")}
            >
              {t("Sign In")}
            </button>
          </div>
        ) : (
          <>
            {/* Account Settings menu */}
            <div className="px-4 max-w-2xl mx-auto">
              <button
                onClick={() => router.push("/editProfile")}
                className="w-full bg-white rounded-2xl shadow-sm p-4 border border-gray-100 flex items-center gap-4 mb-6"
              >
                <div className="bg-custom-green h-16 w-16 rounded-full flex justify-center items-center shadow-md shrink-0">
                  <p className="font-bold text-white text-2xl text-center capitalize">
                    {user?.username?.charAt(0).toUpperCase()}
                  </p>
                </div>
                <div className="text-left min-w-0 flex-1">
                  <h2 className="font-bold text-xl text-gray-800 capitalize truncate">
                    {user?.username}
                  </h2>
                  <p className="text-gray-500 text-sm truncate">{user?.email}</p>
                </div>
                <ChevronRight className="w-6 h-6 text-gray-400 shrink-0" />
              </button>

              {rewards?.tier && <RewardsCard summary={rewards} t={t} onClick={() => router.push("/rewards")} />}

              <h3 className="text-lg font-bold text-gray-800 mb-3">
                {t("Account Settings")}
              </h3>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden divide-y divide-gray-100">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.key}
                      className="w-full flex items-center hover:bg-gray-50 transition-colors"
                    >
                      <button
                        onClick={item.onClick}
                        className="flex-1 min-w-0 flex items-center gap-4 px-4 py-4 text-left"
                      >
                        <div
                          className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}
                        >
                          <Icon className={`w-6 h-6 ${item.iconColor}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-gray-800">{item.title}</p>
                          <p className="text-gray-500 text-sm truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 pr-4 shrink-0">
                        {item.value && (
                          <span className="text-sm font-medium text-custom-green shrink-0">
                            {item.value}
                          </span>
                        )}
                        {item.key === "help" && (
                          <button
                            type="button"
                            onClick={openChat}
                            aria-label={t("Chat with us")}
                            title={t("Chat with us")}
                            className="h-9 w-9 rounded-full bg-custom-green flex items-center justify-center shadow-sm hover:bg-custom-green/90 transition-colors"
                          >
                            <MessageCircle className="w-5 h-5 text-white" />
                          </button>
                        )}
                        <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Logout */}
              <button
                onClick={logout}
                className="w-full mt-6 bg-white text-red-600 py-4 rounded-2xl font-bold hover:bg-red-50 transition-colors flex items-center justify-center gap-2 border border-gray-100 shadow-sm"
              >
                <PiSignOutFill className="w-5 h-5" />
                {t("Log out")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function RewardsCard({ summary, t, onClick }) {
  const tier = summary.tier;
  const c = tierColor(tier) || tierColor("gold");
  const currentMin = summary.tiers?.find((x) => x.key === tier.key)?.minPoints || 0;
  const nextMin = tier.nextTier?.minPoints;
  const progress = nextMin
    ? Math.max(Math.min(((tier.qualifyingPoints - currentMin) / (nextMin - currentMin)) * 100, 100), 0)
    : 100;

  return (
    <button
      onClick={onClick}
      className="w-full rounded-2xl shadow-sm p-4 border flex items-center gap-4 mb-6 text-left"
      style={{ backgroundColor: `${c.bg}`, borderColor: `${c.bg}` }}
    >
      <div
        className="h-14 w-14 rounded-full flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${c.base}26` }}
      >
        <TierCrown tier={tier} size={44} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-extrabold tracking-wide" style={{ color: c.dark }}>
          {t(`${tier.name.toUpperCase()} MEMBER`)}
        </p>
        <p className="text-sm font-bold text-gray-800">
          {summary.available.toLocaleString()} {t("Available Points").toLowerCase()}
        </p>
        <p className="text-gray-500 text-xs truncate">
          {tier.nextTier
            ? `${tier.pointsToNextTier.toLocaleString()} ${t("points to reach")} ${t(tier.nextTier.name)}`
            : t("You've reached our highest tier!")}
        </p>
        <div className="h-2 rounded-full bg-gray-200 overflow-hidden mt-2">
          <div className="h-full rounded-full min-w-[6%]" style={{ width: `${progress}%`, backgroundColor: c.base }} />
        </div>
        <p className="text-xs font-medium mt-1.5" style={{ color: c.dark }}>
          $1 = {tier.pointsPerDollar} {t("points")}
        </p>
      </div>
      <ChevronRight className="w-6 h-6 text-gray-400 shrink-0" />
    </button>
  );
}

export default Account;
