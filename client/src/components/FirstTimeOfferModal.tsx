import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Award, Check, Copy, Leaf, Milk, ShieldCheck, X } from "lucide-react";
import popupBgImage from "@/assets/images/bg-elements/pongal-popup.webp";
import logo from "@/assets/images/logo-christmas.gif";
import { enquiryAPI } from "@/lib/api";
import { useToastStore } from "@/store/useToastStore";

interface FirstTimeOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  couponCode?: string;
  discountPercent?: number;
  /** Coupon for returning customers, if one is live */
  returningCouponCode?: string;
  returningDiscountPercent?: number;
}

const GOLD_TEXT = "bg-gradient-to-b from-[#FBE3A0] to-[#D9A441] bg-clip-text text-transparent";
const GOLD_FILL = "bg-gradient-to-b from-[#FCE7A6] via-[#F1C75B] to-[#D9A02F] text-[#2B0A10]";

const FEATURES = [
  { icon: Leaf, label: "Artisanal & Handcrafted" },
  { icon: Milk, label: "Made from Cow Milk" },
  { icon: ShieldCheck, label: "Rich Flavours" },
  { icon: Award, label: "Premium Quality" },
];

export const FirstTimeOfferModal: React.FC<FirstTimeOfferModalProps> = ({
  isOpen,
  onClose,
  couponCode = "LPCPONGAL15",
  discountPercent = 15,
  returningCouponCode,
  returningDiscountPercent = 10,
}) => {
  const { addToast } = useToastStore();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      addToast("Please enter a valid email address", "error");
      return;
    }

    setLoading(true);
    try {
      await enquiryAPI.submitOfferLead(email, couponCode);
      sessionStorage.setItem("firstTimeOfferClaimed", "true");
      sessionStorage.setItem("firstTimeOfferDismissed", "true");
      localStorage.setItem("provisionalCoupon", couponCode);
      setClaimed(true);
      addToast(`Offer unlocked! Code ${couponCode} is ready for your first order.`, "success");
    } catch (err: any) {
      // Even if lead capture API fails or is offline, let guest enjoy the offer
      sessionStorage.setItem("firstTimeOfferClaimed", "true");
      sessionStorage.setItem("firstTimeOfferDismissed", "true");
      localStorage.setItem("provisionalCoupon", couponCode);
      setClaimed(true);
      addToast(`Offer unlocked! Use code ${couponCode} at checkout.`, "success");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(code);
    addToast(`Coupon code ${code} copied to clipboard!`, "success");
    setTimeout(() => setCopied(null), 2500);
  };

  const handleDismiss = () => {
    sessionStorage.setItem("firstTimeOfferDismissed", "true");
    onClose();
  };

  // Closes on Escape, and keeps the page behind from scrolling
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && handleDismiss();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const offers = [
    {
      title: "New Customers",
      percent: discountPercent,
      note: "A little cheesy welcome from us!",
    },
    {
      title: "Returning Customers",
      percent: returningDiscountPercent,
      note: "Thank you for being part of our cheese-loving family!",
    },
  ];

  const coupons = [
    { title: "New customers", code: couponCode, percent: discountPercent },
    ...(returningCouponCode
      ? [{ title: "Returning customers", code: returningCouponCode, percent: returningDiscountPercent }]
      : []),
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div data-offer-modal className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="festive-offer-title"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative z-10 w-full max-w-md md:max-w-5xl overflow-hidden rounded-2xl border border-[#E3B552]/60 bg-[#5A0B1C] shadow-2xl"
          >
            {/* Close Button: outside the scroll area so it is always reachable */}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close modal"
              className="absolute top-3 right-3 z-20 rounded-full bg-black/40 p-2 text-white transition-colors hover:bg-black/60"
            >
              <X size={20} />
            </button>

            <div className="grid max-h-[calc(100dvh-2rem)] grid-cols-1 overflow-y-auto md:grid-cols-2">
              {/* Left Column: festive artwork */}
              <div className="relative h-52 sm:h-64 md:h-auto">
                <img
                  src={popupBgImage}
                  alt="Le Pondicherry Cheese selection with a Pongal pot and festive lamps"
                  className="absolute inset-0 h-full w-full object-cover object-[45%_60%]"
                />
                <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#5A0B1C] to-transparent md:inset-y-0 md:left-auto md:right-0 md:h-full md:w-16 md:bg-gradient-to-l" />
              </div>

              {/* Right Column: offer details */}
              <div className="flex flex-col items-center justify-center bg-[radial-gradient(circle_at_top,#8A1530_0%,#5A0B1C_65%)] px-4 py-5 text-center text-white sm:px-6">
                <img src={logo} alt="Le Pondicherry Cheese" className="h-20 w-20 object-contain" />

                <h2
                  id="festive-offer-title"
                  className={`mt-2 text-[26px] font-semibold leading-tight sm:text-3xl ${GOLD_TEXT}`}
                  style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}
                >
                  New Year & Pongal
                  <br />
                  Celebration Offer
                </h2>

                <p className={`mt-3 rounded-full px-5 py-1 text-sm font-semibold ${GOLD_FILL}`}>
                  Artisanal Cheese, Authentic Flavours
                </p>
                <p className="mt-2 max-w-sm text-sm leading-snug text-white/90">
                  Make your Pongal more special with our handcrafted, premium cheeses from Pondicherry.
                </p>

                {!claimed ? (
                  <>
                    <div className="mt-6 grid w-full max-w-md grid-cols-2 gap-3">
                      {offers.map((offer) => (
                        <div
                          key={offer.title}
                          className="relative rounded-xl border-2 border-[#E3B552] bg-gradient-to-b from-[#FFF8E6] to-[#F9E6BF] px-2 pb-3 pt-5"
                        >
                          <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#E3B552] bg-[#6B0F2B] px-2.5 py-1 text-[9px] font-semibold uppercase leading-none tracking-wide text-white sm:text-[10px]">
                            {offer.title}
                          </span>
                          <p className="text-2xl font-black leading-none text-[#7A0C22] sm:text-3xl">
                            {offer.percent}% OFF
                          </p>
                          <p className="mt-1 text-sm font-semibold text-[#2B1B17]">Your Next Order</p>
                          <p className="mt-1 text-xs leading-snug text-[#5C4D3C]">{offer.note}</p>
                        </div>
                      ))}
                    </div>

                    <ul className="mt-4 grid w-full max-w-md grid-cols-4 gap-2">
                      {FEATURES.map(({ icon: Icon, label }) => (
                        <li key={label} className="flex flex-col items-center gap-1 text-[11px] leading-tight text-white/90">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E3B552] text-[#F1C75B]">
                            <Icon size={16} />
                          </span>
                          {label}
                        </li>
                      ))}
                    </ul>

                    <form onSubmit={handleSubmit} className="mt-4 w-full max-w-sm space-y-2.5">
                      <input
                        type="email"
                        required
                        aria-label="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email address"
                        className="w-full rounded-full border border-[#E3B552] bg-white px-5 py-2.5 text-sm text-[#2B1B17] placeholder-[#8C7D6F] focus:outline-none focus:ring-2 focus:ring-[#F1C75B]"
                      />
                      <button
                        type="submit"
                        disabled={loading}
                        className={`flex w-full items-center justify-center rounded-full px-6 py-3 text-base font-bold shadow-lg transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-60 ${GOLD_FILL}`}
                      >
                        {loading ? (
                          <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#2B0A10] border-t-transparent" />
                        ) : (
                          "Claim Your Festive Offer Now"
                        )}
                      </button>
                    </form>
                  </>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-5 w-full max-w-sm space-y-3 rounded-xl border-2 border-[#E3B552] bg-[#FFF8E6] p-5 text-[#2B1B17]"
                  >
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <Check size={20} />
                    </div>
                    <h3 className="text-lg font-bold">Your Coupon is Ready!</h3>
                    {coupons.map(({ title, code, percent }) => (
                      <div key={title} className="text-left">
                        <p className="mb-1 text-xs text-[#5C4D3C]">
                          {title}: {percent}% off at checkout
                        </p>
                        <div className="flex items-center justify-between rounded-lg border border-dashed border-[#B98A2C] bg-white px-4 py-2.5">
                          <span className="font-mono text-base font-extrabold tracking-widest">{code}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(code)}
                            className="flex items-center gap-1 text-xs font-bold text-[#7A0C22] hover:underline"
                          >
                            {copied === code ? <Check size={14} /> : <Copy size={14} />}
                            {copied === code ? "Copied" : "Copy"}
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={onClose}
                      className={`w-full rounded-full py-2.5 text-sm font-bold transition-all hover:brightness-105 ${GOLD_FILL}`}
                    >
                      Start Shopping
                    </button>
                  </motion.div>
                )}

                <p className="mt-3 text-xs leading-snug text-white/80">
                  Limited-period festive offer. Valid until 31 January. Terms & Conditions Apply.
                </p>
                {!claimed && (
                  <p className="mt-1 text-[11px] leading-snug text-white/70">
                    By signing up, you agree to receive promotional updates from us.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default FirstTimeOfferModal;
