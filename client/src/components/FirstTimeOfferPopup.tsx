import { useEffect, useState } from "react";
import FirstTimeOfferModal from "@/components/FirstTimeOfferModal";
import { settingsAPI } from "@/lib/api";
import { useUserStore } from "@/store/useUserStore";

// The festive offer is valid until the end of 31 January 2027 (IST)
export const OFFER_ENDS_AT = new Date("2027-02-01T00:00:00+05:30");
export const RETURNING_DISCOUNT_PERCENT = 10;

const alreadySeen = () =>
  !!sessionStorage.getItem("firstTimeOfferDismissed") ||
  !!sessionStorage.getItem("firstTimeOfferClaimed");

/** Opens the offer modal for guests, once per session, after they start scrolling. */
export default function FirstTimeOfferPopup() {
  const { isAuthenticated } = useUserStore();
  const [isOpen, setIsOpen] = useState(false);
  const [couponCode, setCouponCode] = useState("LPCPONGAL15");
  const [discountPercent, setDiscountPercent] = useState(15);
  const [returningCouponCode, setReturningCouponCode] = useState<string>();

  useEffect(() => {
    if (isAuthenticated() || alreadySeen() || new Date() >= OFFER_ENDS_AT) return;

    let isMounted = true;
    const onScroll = () => {
      if (window.scrollY <= 180) return;
      window.removeEventListener("scroll", onScroll);
      if (!alreadySeen()) setIsOpen(true);
    };

    // Live settings decide whether the offer is on, and its coupon code / discount
    settingsAPI
      .getSettings()
      .then((res: any) => {
        if (!isMounted) return;
        const settings = res?.data?.data || res?.data;
        const offer = res.success ? settings?.firstTimeOffer : undefined;
        if (offer?.isEnabled === false) return;
        if (offer?.couponCode) setCouponCode(offer.couponCode);
        if (offer?.discountPercent) setDiscountPercent(offer.discountPercent);

        // Returning customers use the flash sale coupon, when it matches the advertised discount
        const flashSaleLive =
          settings?.flashSaleEnabled &&
          (!settings.validTime || new Date() < new Date(settings.validTime));
        if (flashSaleLive && Number(settings.discountRate) === RETURNING_DISCOUNT_PERCENT) {
          setReturningCouponCode(settings.couponName || undefined);
        }

        window.addEventListener("scroll", onScroll, { passive: true });
      })
      .catch((err) => console.warn("Could not fetch settings for offer modal:", err));

    return () => {
      isMounted = false;
      window.removeEventListener("scroll", onScroll);
    };
  }, [isAuthenticated]);

  return (
    <FirstTimeOfferModal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      couponCode={couponCode}
      discountPercent={discountPercent}
      returningCouponCode={returningCouponCode}
      returningDiscountPercent={RETURNING_DISCOUNT_PERCENT}
    />
  );
}
