const Order = require("../models/Order");

/**
 * The festive / welcome coupon (Setting.firstTimeOffer, e.g. LPCPONGAL15).
 * Logged-in customers can use it once: new customers get the percentage from
 * Settings, customers who have ordered before get the returning rate.
 */
const RETURNING_DISCOUNT_PERCENT = 10;

// Order ids created with this coupon end in this suffix, so the use is recorded
// from our own id at payment verification and not from what the browser sends.
const WELCOME_ORDER_SUFFIX = "-W";

const welcomeCode = (settings) =>
  (settings?.firstTimeOffer?.couponCode || "CHEESE15").trim().toUpperCase();

/** Returns { error } or { code, discountPercent, discountAmount, isReturning }. */
const resolveWelcomeOffer = async (settings, user, subtotal) => {
  const code = welcomeCode(settings);
  if (!settings?.firstTimeOffer?.isEnabled) {
    return { error: "This coupon is currently disabled or unavailable" };
  }
  if (!user?._id) {
    return { error: `Please log in to use ${code}` };
  }

  const paidOrders = {
    user: user._id,
    paymentStatus: "completed",
    orderStatus: { $ne: "cancelled" },
  };
  if (await Order.exists({ ...paidOrders, couponCode: code })) {
    return { error: `You have already used ${code}. It can be used only once per customer.` };
  }

  const isReturning = !!(await Order.exists(paidOrders));
  const discountPercent = isReturning
    ? RETURNING_DISCOUNT_PERCENT
    : Number(settings.firstTimeOffer.discountPercent) || 15;
  return {
    code,
    isReturning,
    discountPercent,
    discountAmount: Math.round((Number(subtotal) || 0) * (discountPercent / 100)),
  };
};

module.exports = { resolveWelcomeOffer, welcomeCode, WELCOME_ORDER_SUFFIX, RETURNING_DISCOUNT_PERCENT };
