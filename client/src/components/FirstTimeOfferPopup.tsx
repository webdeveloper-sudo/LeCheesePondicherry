import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, X } from "lucide-react";
import banner from "@/assets/images/bg-elements/pongal-banner.webp";
import { orderAPI, settingsAPI } from "@/lib/api";
import { SHOP_PATH } from "@/seo/seoConfig";
import { useToastStore } from "@/store/useToastStore";
import { useUserStore } from "@/store/useUserStore";

// The festive offer is valid until the end of 31 January 2027 (IST)
export const OFFER_ENDS_AT = new Date("2027-02-01T00:00:00+05:30");
const LOGIN_PATH = `/user/login?redirect=${encodeURIComponent(SHOP_PATH)}`;
const CLOSED_KEY = "festiveOfferClosed";
/** Set when a guest clicks the banner, so it opens again right after they log in. */
const PENDING_KEY = "festiveOfferPending";
/** The cart and checkout pages apply this coupon by themselves for the session. */
const ACTIVE_COUPON_KEY = "activeCouponCode";

/**
 * Festive banner on the home and shop pages, once per session.
 * Guests who click it go to login and then the shop page, where it opens again.
 * Logged-in customers who click it get their coupon.
 */
export default function FirstTimeOfferPopup() {
  const { isAuthenticated } = useUserStore();
  const { addToast } = useToastStore();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [couponCode, setCouponCode] = useState("LPCPONGAL15");
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [offer, setOffer] = useState<{ code: string; percent: number } | null>(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    if (sessionStorage.getItem(CLOSED_KEY) || new Date() >= OFFER_ENDS_AT) return;

    let isMounted = true;
    const onScroll = () => {
      if (window.scrollY <= 180) return;
      window.removeEventListener("scroll", onScroll);
      setIsOpen(true);
    };

    // Live settings decide whether the offer is on, and its coupon code
    settingsAPI
      .getSettings()
      .then((res: any) => {
        if (!isMounted) return;
        const settings = res?.data?.data || res?.data;
        const live = res.success ? settings?.firstTimeOffer : undefined;
        if (live?.isEnabled === false) return;
        if (live?.couponCode) setCouponCode(live.couponCode);

        if (isAuthenticated() && sessionStorage.getItem(PENDING_KEY)) {
          sessionStorage.removeItem(PENDING_KEY);
          setIsOpen(true);
        } else {
          window.addEventListener("scroll", onScroll, { passive: true });
        }
      })
      .catch((err) => console.warn("Could not fetch settings for offer popup:", err));

    return () => {
      isMounted = false;
      window.removeEventListener("scroll", onScroll);
    };
  }, [isAuthenticated]);

  const close = () => {
    sessionStorage.setItem(CLOSED_KEY, "true");
    setIsOpen(false);
  };

  // Closes on Escape, and keeps the page behind from scrolling
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  const handleBannerClick = async () => {
    if (!isAuthenticated()) {
      sessionStorage.setItem(PENDING_KEY, "true");
      setIsOpen(false);
      navigate(LOGIN_PATH);
      return;
    }
    if (checking || offer) return;

    // The server knows whether this customer can still use it, and at which rate
    setChecking(true);
    setProblem("");
    const res = await orderAPI.validateCoupon(couponCode, 1000);
    const data = res.success ? res.data?.data : undefined;
    if (data) {
      sessionStorage.setItem(ACTIVE_COUPON_KEY, data.couponCode);
      setOffer({ code: data.couponCode, percent: data.discountPercent });
    } else {
      setProblem(res.message || "Could not load your offer. Please try again.");
    }
    setChecking(false);
  };

  const handleCopy = async () => {
    if (!offer) return;
    try {
      await navigator.clipboard.writeText(offer.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      addToast(`Please copy the code yourself: ${offer.code}`, "info");
    }
  };

  const hasPanel = !!offer || !!problem;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          data-offer-modal
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={close}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="New Year & Pongal Celebration Offer"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.25 }}
            className="relative overflow-hidden rounded-xl bg-[#5A0B1C] shadow-2xl"
            // As wide as fits while the whole banner (and the coupon below it) stays on screen
            style={{ width: `min(100%, 72rem, calc((100dvh - ${hasPanel ? 11 : 2}rem) * 1.953))`, minWidth: "min(100%, 20rem)" }}
          >
            <button
              type="button"
              onClick={close}
              aria-label="Close offer"
              className="absolute right-2 top-2 z-10 rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-black/80"
            >
              <X size={18} />
            </button>

            <button
              type="button"
              onClick={handleBannerClick}
              disabled={checking}
              aria-label="Claim your festive offer"
              className={`block w-full ${offer ? "cursor-default" : "cursor-pointer"} ${checking ? "opacity-70" : ""}`}
            >
              <img
                src={banner}
                width={1920}
                height={983}
                alt="New Year & Pongal Celebration Offer: new customers 15% off, returning customers 10% off. Valid until 31 January."
                className="block h-auto w-full"
              />
            </button>

            <div aria-live="polite">
              {offer && (
                <div className="flex flex-col items-center justify-center gap-3 px-4 py-4 text-center text-white sm:flex-row sm:gap-6 sm:text-left">
                  <div>
                    <p className="text-xl font-bold leading-tight text-[#F1C75B]">{offer.percent}% OFF your order</p>
                    <p className="text-sm text-white/90">Added to your cart for this visit. One use per customer.</p>
                  </div>
                  <div className="flex items-stretch overflow-hidden rounded-lg bg-white text-[#2B0A10]">
                    <span className="px-4 py-2.5 font-mono text-base font-extrabold tracking-widest">{offer.code}</span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="flex items-center gap-1.5 bg-[#F1C75B] px-4 text-sm font-bold transition-colors hover:bg-[#FCE7A6]"
                    >
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              )}
              {problem && <p className="px-4 py-4 text-center text-sm font-medium text-white">{problem}</p>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
