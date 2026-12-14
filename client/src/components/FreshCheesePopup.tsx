import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { DELIVERY_RULES, canDeliver, locationLabel } from "@/lib/deliveryRules";
import { useCustomerLocation } from "@/lib/customerLocation";
import { useFreshNoticeStore } from "@/store/useFreshNoticeStore";
import Icon3D from "./ui/Icon3D";

export const AGED_CHEESE_PATH = "/buy-cheese-online?category=aged";
const SEEN_KEY = "lepondy_fresh_notice_seen";
// Pages that already explain delivery, or where a popup would get in the way
const QUIET_PATHS = /^\/(cart|checkout|thank-you|user\/login|admin)/;

/**
 * Friendly note that some fresh cheeses don't reach the customer's PIN code.
 * Opens by itself once per location, and from the product page when such a cheese is added.
 */
export default function FreshCheesePopup() {
  const { notice, show, close } = useFreshNoticeStore();
  const location = useCustomerLocation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const buttonRef = useRef<HTMLAnchorElement>(null);

  const place = location ? locationLabel(location) : "";
  const freshBlocked =
    !!location && Object.keys(DELIVERY_RULES).some((slug) => !canDeliver(slug, location));

  // Once per location, shortly after the page settles
  useEffect(() => {
    if (!location || !freshBlocked || QUIET_PATHS.test(pathname)) return;
    if (localStorage.getItem(SEEN_KEY) === place) return;
    const timer = setInterval(() => {
      if (document.querySelector("[data-offer-modal]") || useFreshNoticeStore.getState().notice) return;
      clearInterval(timer);
      localStorage.setItem(SEEN_KEY, place);
      show({ location });
    }, 1500);
    return () => clearInterval(timer);
  }, [location, freshBlocked, place, pathname, show]);

  useEffect(() => {
    if (!notice) return;
    const opener = document.activeElement as HTMLElement | null;
    buttonRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [notice, close]);

  // Leaving the page closes it
  useEffect(() => close, [pathname, close]);

  const noticePlace = notice ? locationLabel(notice.location) : "";

  return createPortal(
    <AnimatePresence>
      {notice && (
        <motion.div
          key="fresh-notice"
          className="fixed inset-0 z-[96] flex items-end sm:items-center justify-center bg-brand-green/30 p-3 sm:p-6"
          onClick={close}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="fresh-notice-title"
            aria-describedby="fresh-notice-text"
            onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            className="relative w-full max-w-sm rounded-3xl bg-white p-6 pt-7 text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="absolute right-3 top-3 p-2 text-text-secondary hover:bg-bg-cream-light hover:text-text-primary transition-colors"
            >
              <X size={18} />
            </button>

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-brand-gold/50 to-bg-cream">
              <Icon3D name="truck" className="h-12 w-12 drop-shadow-md" />
            </div>

            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-brand-gold-subtle">
              Delivery update
            </p>
            <h2 id="fresh-notice-title" className="mt-1 text-2xl text-text-primary">
              {notice.productName
                ? `${notice.productName} can't reach ${noticePlace} yet`
                : `Fresh cheese can't reach ${noticePlace} yet`}
            </h2>
            <p id="fresh-notice-text" className="mt-2 text-sm leading-relaxed text-text-secondary">
              Fresh cheese is highly perishable and must reach you within{" "}
              <strong className="text-text-primary">2–3 days</strong>, so we deliver it only to selected
              PIN codes for now. Our aged cheeses are better suited to longer-distance delivery.
            </p>

            <a
              ref={buttonRef}
              href={AGED_CHEESE_PATH}
              onClick={(e) => {
                e.preventDefault();
                close();
                navigate(AGED_CHEESE_PATH);
              }}
              className="btn btn-primary mt-5 w-full"
            >
              <Icon3D name="cheese" className="mr-2 h-5 w-5" />
              Explore Aged Cheese
            </a>

            {notice.onContinue ? (
              <button
                type="button"
                onClick={() => {
                  const onContinue = notice.onContinue;
                  close();
                  onContinue?.();
                }}
                className="mt-3 text-sm font-medium text-brand-green hover:underline"
              >
                Shipping somewhere else? Add it anyway
              </button>
            ) : (
              <button
                type="button"
                onClick={close}
                className="mt-3 text-sm font-medium text-text-secondary hover:text-text-primary"
              >
                Maybe later
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
