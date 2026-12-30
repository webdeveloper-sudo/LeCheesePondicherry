// E-commerce tracking: GTM dataLayer (GA4 ecommerce schema) + Meta Pixel.
//
// This file is the ONLY place that sends tracking events. Rules:
// - Every item field comes from the real product/order. Nothing is filled in with a
//   made-up default (no placeholder category, variant or product). A field that is
//   unknown is left out.
// - Meta Pixel events are sent from here with an eventID, so any GTM Meta tags for the
//   same events must be paused (otherwise Meta receives them twice).
// - purchase is sent at most once per transaction ID, even across page reloads.

declare global {
  interface Window {
    dataLayer: Record<string, any>[];
    fbq?: (...args: any[]) => void;
  }
}

export interface GTMProductItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity?: number;
  item_category?: string;
  item_variant?: string;
  index?: number;
  discount?: number;
  coupon?: string;
}

export interface GTMPurchaseData {
  transactionId: string;
  value: number;
  tax?: number;
  shipping?: number;
  currency?: string;
  coupon?: string;
  items: GTMProductItem[];
}

const DEFAULT_CURRENCY = "INR";
const TRACKED_PURCHASES_KEY = "lepondy_tracked_purchases";
// Same pixel ID as index.html; used to attach Advanced Matching data once the
// customer is known, so the Meta events sent from this file are matched to a person.
const META_PIXEL_ID = "1331119815418577";

const pushToDataLayer = (payload: Record<string, any>) => {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];

  // GA4 best practice: clear the previous ecommerce object before pushing a new one
  if (payload.ecommerce) window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push(payload);

  if (import.meta.env.DEV) {
    console.log("[GTM dataLayer]", payload);
  }
};

const sendMetaEvent = (
  eventName: string,
  params: Record<string, any>,
  eventId?: string,
) => {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  if (eventId) {
    window.fbq("track", eventName, params, { eventID: eventId });
  } else {
    window.fbq("track", eventName, params);
  }
  if (import.meta.env.DEV) {
    console.log("[Meta Pixel]", eventName, params, eventId || "");
  }
};

const eventId = (name: string) =>
  `${name}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

/** Builds one GA4 item, leaving out any field that is unknown. */
const toGA4Item = (item: GTMProductItem, quantity?: number, index?: number) => {
  const out: Record<string, any> = {
    item_id: String(item.item_id),
    item_name: String(item.item_name),
    price: Number(item.price) || 0,
    quantity: Number(quantity ?? item.quantity ?? 1) || 1,
  };
  if (item.item_category) out.item_category = item.item_category;
  if (item.item_variant) out.item_variant = item.item_variant;
  if (index !== undefined) out.index = index;
  if (item.discount) out.discount = Number(item.discount);
  if (item.coupon) out.coupon = item.coupon;
  return out;
};

/** Meta Pixel content params for a list of items. */
const toMetaContents = (items: GTMProductItem[]) => ({
  content_ids: items.map((i) => String(i.item_id)),
  contents: items.map((i) => ({
    id: String(i.item_id),
    quantity: Number(i.quantity || 1),
    item_price: Number(i.price) || 0,
  })),
  content_type: "product",
  num_items: items.reduce((n, i) => n + Number(i.quantity || 1), 0),
});

/**
 * Virtual page view for single-page navigation. GTM's built-in "Page View" trigger
 * only fires on a full page load, so in-app navigation (e.g. /checkout/status →
 * /thank-you) is invisible to it. Use a Custom Event trigger on "virtual_page_view"
 * (filter on page_path) in GTM for page-based tags.
 */
export const trackVirtualPageView = (path: string, isInitialLoad: boolean) => {
  pushToDataLayer({
    event: "virtual_page_view",
    page_path: path,
    page_location: typeof window !== "undefined" ? window.location.href : path,
    page_title: typeof document !== "undefined" ? document.title : "",
  });
  // index.html already sends Meta's PageView for the first page load
  if (!isInitialLoad) {
    sendMetaEvent("PageView", {});
  }
};

/**
 * 1. view_item_list - Shop / product listing pages
 */
export const trackViewItemList = (
  items: GTMProductItem[],
  listName: string,
  listId: string,
) => {
  pushToDataLayer({
    event: "view_item_list",
    ecommerce: {
      item_list_id: listId,
      item_list_name: listName,
      items: items.map((item, idx) => toGA4Item(item, undefined, idx + 1)),
    },
  });
};

/**
 * 2. select_item - User clicks a product card in a list
 */
export const trackSelectItem = (
  item: GTMProductItem,
  listName = "All Handcrafted Cheeses",
  listId = "shop_catalog",
) => {
  pushToDataLayer({
    event: "select_item",
    ecommerce: {
      item_list_id: listId,
      item_list_name: listName,
      items: [toGA4Item(item)],
    },
  });
};

/**
 * 3. view_item - Single product page
 */
export const trackViewItem = (item: GTMProductItem, currency = DEFAULT_CURRENCY) => {
  const ga4Item = toGA4Item(item, 1);
  pushToDataLayer({
    event: "view_item",
    ecommerce: {
      currency,
      value: ga4Item.price,
      items: [ga4Item],
    },
  });
  sendMetaEvent(
    "ViewContent",
    {
      ...toMetaContents([{ ...item, quantity: 1 }]),
      content_name: item.item_name,
      ...(item.item_category ? { content_category: item.item_category } : {}),
      value: ga4Item.price,
      currency,
    },
    eventId("view_item"),
  );
};

/**
 * 4. add_to_cart
 */
export const trackAddToCart = (
  item: GTMProductItem,
  quantity = 1,
  currency = DEFAULT_CURRENCY,
) => {
  const ga4Item = toGA4Item(item, quantity);
  const value = ga4Item.price * ga4Item.quantity;
  pushToDataLayer({
    event: "add_to_cart",
    ecommerce: {
      currency,
      value,
      items: [ga4Item],
    },
  });
  sendMetaEvent(
    "AddToCart",
    {
      ...toMetaContents([{ ...item, quantity: ga4Item.quantity }]),
      content_name: item.item_name,
      value,
      currency,
    },
    eventId("add_to_cart"),
  );
};

/**
 * 5. remove_from_cart (Meta has no standard event for this, so GTM only)
 */
export const trackRemoveFromCart = (
  item: GTMProductItem,
  quantity = 1,
  currency = DEFAULT_CURRENCY,
) => {
  const ga4Item = toGA4Item(item, quantity);
  pushToDataLayer({
    event: "remove_from_cart",
    ecommerce: {
      currency,
      value: ga4Item.price * ga4Item.quantity,
      items: [ga4Item],
    },
  });
};

/**
 * 6. view_cart
 */
export const trackViewCart = (
  items: GTMProductItem[],
  totalValue: number,
  currency = DEFAULT_CURRENCY,
) => {
  pushToDataLayer({
    event: "view_cart",
    ecommerce: {
      currency,
      value: Number(totalValue),
      items: items.map((item, idx) => toGA4Item(item, undefined, idx + 1)),
    },
  });
};

/**
 * 7. begin_checkout
 */
export const trackBeginCheckout = (
  items: GTMProductItem[],
  totalValue: number,
  coupon?: string,
  currency = DEFAULT_CURRENCY,
) => {
  pushToDataLayer({
    event: "begin_checkout",
    ecommerce: {
      currency,
      value: Number(totalValue),
      ...(coupon ? { coupon } : {}),
      items: items.map((item, idx) => toGA4Item(item, undefined, idx + 1)),
    },
  });
  sendMetaEvent(
    "InitiateCheckout",
    {
      ...toMetaContents(items),
      value: Number(totalValue),
      currency,
    },
    eventId("begin_checkout"),
  );
};

export interface CustomerData {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  city?: string;
  state?: string;
  zip?: string;
  /** ISO 3166-1 alpha-2, e.g. "in". Defaults to India. */
  country?: string;
}

/**
 * Makes the customer's contact details available for Meta Advanced Matching and the
 * Conversions API. It does two things, so matching works whichever way the Meta tags
 * are wired up:
 *   1. Pushes a `user_data` object to the dataLayer, for any GTM Meta tag (pixel or
 *      Conversions API) that reads it.
 *   2. Attaches the same details to the browser pixel via fbq('init', ...), so the
 *      Meta events this file already sends (InitiateCheckout, Purchase, ...) are
 *      matched to a person.
 *
 * - Values are NORMALISED (trimmed, lower-cased; phone reduced to digits with the
 *   country code) but NOT hashed. Meta hashes them with SHA-256 before they leave the
 *   browser, which is what Advanced Matching expects — so do not hash them again.
 * - Only fields we actually have are included; an empty field is left out, never "".
 * - Nothing happens unless we have at least an email or a phone.
 * - The purchase/event value, currency and product tracking above are untouched; this
 *   only adds who the customer is.
 *
 * GTM setup: read it with a Data Layer Variable named `user_data` (and nested paths
 * such as `user_data.email`), triggered by the Custom Event `user_data`.
 */
export const pushUserData = (customer: CustomerData) => {
  const norm = (v?: string) => (v ? String(v).trim().toLowerCase() : "");
  const digits = (v?: string) => String(v || "").replace(/\D/g, "");

  // Meta wants the phone as digits only, including the country code
  let phone = digits(customer.phone);
  if (phone.length === 10) phone = `91${phone}`; // bare 10-digit Indian mobile
  if (phone.length === 11 && phone.startsWith("0")) phone = `91${phone.slice(1)}`;

  const email = norm(customer.email);
  const user_data: Record<string, string> = {};
  if (email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) user_data.email = email;
  if (phone) user_data.phone = phone;
  if (customer.firstName) user_data.first_name = norm(customer.firstName);
  if (customer.lastName) user_data.last_name = norm(customer.lastName);
  if (customer.city) user_data.city = norm(customer.city);
  if (customer.state) user_data.state = norm(customer.state);
  if (customer.zip) user_data.zip = digits(customer.zip);
  user_data.country = norm(customer.country) || "in";

  // No identifier to match on → nothing worth sending
  if (!user_data.email && !user_data.phone) return;

  // 1. dataLayer, for GTM's Meta tags (pixel + Conversions API)
  pushToDataLayer({ event: "user_data", user_data });

  // 2. Browser pixel Advanced Matching, using Meta's short field names
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    const am: Record<string, string> = {};
    if (user_data.email) am.em = user_data.email;
    if (user_data.phone) am.ph = user_data.phone;
    if (user_data.first_name) am.fn = user_data.first_name;
    if (user_data.last_name) am.ln = user_data.last_name;
    if (user_data.city) am.ct = user_data.city;
    if (user_data.state) am.st = user_data.state;
    if (user_data.zip) am.zp = user_data.zip;
    if (user_data.country) am.country = user_data.country;
    // Re-init with the same pixel ID only adds the matching data; it sends no PageView.
    window.fbq("init", META_PIXEL_ID, am);
  }
};

const readTrackedPurchases = (): string[] => {
  try {
    const raw = localStorage.getItem(TRACKED_PURCHASES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

/** True if a purchase with this transaction ID was already sent from this browser. */
export const isPurchaseTracked = (transactionId: string) =>
  readTrackedPurchases().includes(String(transactionId));

const markPurchaseTracked = (transactionId: string) => {
  try {
    // Keep the list short; only recent orders can be reloaded
    const ids = [...readTrackedPurchases(), String(transactionId)].slice(-50);
    localStorage.setItem(TRACKED_PURCHASES_KEY, JSON.stringify(ids));
  } catch {
    // Storage unavailable: still tracked once for this page view by the caller
  }
};

/**
 * 8. purchase - Thank-you page, only with the real, loaded order.
 * Returns false (and sends nothing) if this transaction was already tracked or the
 * order has no items.
 */
export const trackPurchase = (purchaseData: GTMPurchaseData): boolean => {
  const transactionId = String(purchaseData.transactionId || "");
  if (!transactionId || purchaseData.items.length === 0) return false;
  if (isPurchaseTracked(transactionId)) return false;
  markPurchaseTracked(transactionId);

  const currency = purchaseData.currency || DEFAULT_CURRENCY;
  const value = Number(purchaseData.value);

  pushToDataLayer({
    event: "purchase",
    ecommerce: {
      transaction_id: transactionId,
      value,
      tax: Number(purchaseData.tax || 0),
      shipping: Number(purchaseData.shipping || 0),
      currency,
      ...(purchaseData.coupon ? { coupon: purchaseData.coupon } : {}),
      items: purchaseData.items.map((item, idx) => toGA4Item(item, undefined, idx + 1)),
    },
  });
  // eventID = transaction ID, so Meta also de-duplicates against a server-side event
  sendMetaEvent(
    "Purchase",
    {
      ...toMetaContents(purchaseData.items),
      value,
      currency,
    },
    `purchase_${transactionId}`,
  );
  return true;
};
