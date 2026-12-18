import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ThankYouPage from "./ThankYouPage";

const products = [
  { id: "cheddar-cheese", name: "Cheddar", price: 500, category: "aged", image: "/c.webp" },
  { id: "burrata-cheese", name: "Burrata", price: 380, category: "fresh", image: "/b.webp" },
];
vi.mock("@/context/CartContext", () => ({
  useCart: () => ({
    allProducts: products,
    getProduct: (id: string) => products.find((p) => p.id === id),
  }),
}));
vi.mock("@/components/ProductCard", () => ({ default: () => null }));

const SEND_TO = "AW-18528297971/LX6hCNKB47EdEPPH_YJF";

// jsdom runs injected scripts in its own context, out of reach of test globals. The document is
// shared, so gtag is defined the way index.html does it (a script) and records calls there.
const doc = document as any;
const gtagCalls = () => doc.gtagCalls.map((call: string) => JSON.parse(call));

const conversionScripts = () =>
  Array.from(document.head.querySelectorAll("script")).filter((s) => s.text.includes(SEND_TO));

const purchaseEvents = () => (window.dataLayer || []).filter((e) => e.event === "purchase");

// The order as the payment status page passes it on (items keep the stored field names)
const makeOrder = (orderId: string) => ({
  orderId,
  items: [
    { productId: "burrata-cheese", productName: "Burrata", price: 380, quantity: 2, weight: "250g" },
  ],
  orderAmount: 760,
  deliveryCharge: 0,
  taxAmount: 0,
  discount: 0,
  finalAmount: 760,
});

// With an order, it arrives as router state, the way the payment status page navigates here
const renderAt = (path: string, order?: any) => {
  const [pathname, query] = path.split("?");
  const entry = { pathname, search: query ? `?${query}` : "", state: order ? { order } : null };
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <ThankYouPage />
    </MemoryRouter>,
  );
};

describe("ThankYouPage purchase tracking", () => {
  beforeEach(() => {
    localStorage.clear();
    window.dataLayer = [];
    window.fbq = vi.fn();
    doc.gtagCalls = [];
    delete doc.injected;
    const script = document.createElement("script");
    script.text = `window.gtag = function () {
      document.gtagCalls.push(JSON.stringify(Array.prototype.slice.call(arguments)));
    };`;
    document.head.appendChild(script);
    script.remove();
  });

  afterEach(cleanup);

  it("sends purchase with the real ordered product, never a default one", () => {
    renderAt("/thank-you?order_id=LPC-123", makeOrder("LPC-123"));

    const events = purchaseEvents();
    expect(events).toHaveLength(1);
    expect(events[0].ecommerce).toMatchObject({
      transaction_id: "LPC-123",
      value: 760,
      currency: "INR",
      items: [
        {
          item_id: "burrata-cheese",
          item_name: "Burrata",
          price: 380,
          quantity: 2,
          item_variant: "250g",
          item_category: "fresh",
        },
      ],
    });
    expect(JSON.stringify(window.dataLayer)).not.toMatch(/Cheddar|Artisanal/);

    expect(window.fbq).toHaveBeenCalledTimes(1);
    expect(window.fbq).toHaveBeenCalledWith(
      "track",
      "Purchase",
      expect.objectContaining({ value: 760, currency: "INR", content_ids: ["burrata-cheese"] }),
      { eventID: "purchase_LPC-123" },
    );
  });

  it("fires the Ads conversion from <head> with value and removes it on leaving", () => {
    const { unmount } = renderAt("/thank-you?order_id=LPC-123", makeOrder("LPC-123"));

    expect(conversionScripts()).toHaveLength(1);
    expect(gtagCalls()).toEqual([
      ["event", "conversion", { send_to: SEND_TO, value: 760, currency: "INR", transaction_id: "LPC-123" }],
    ]);

    unmount();
    expect(conversionScripts()).toHaveLength(0);
  });

  it("does not send the same purchase twice (reload / revisit)", () => {
    renderAt("/thank-you?order_id=LPC-123", makeOrder("LPC-123")).unmount();
    renderAt("/thank-you?order_id=LPC-123", makeOrder("LPC-123"));

    expect(purchaseEvents()).toHaveLength(1);
    expect(gtagCalls()).toHaveLength(1);
    expect(window.fbq).toHaveBeenCalledTimes(1);
  });

  it("sends nothing while the order is not loaded", () => {
    renderAt("/thank-you?order_id=LPC-999");

    expect(purchaseEvents()).toHaveLength(0);
    expect(conversionScripts()).toHaveLength(0);
    expect(window.fbq).not.toHaveBeenCalled();
  });

  it("ignores a saved order that is not the one in the URL", () => {
    localStorage.setItem("lepondy_last_order", JSON.stringify(makeOrder("LPC-OLD")));
    renderAt("/thank-you?order_id=LPC-NEW");

    expect(purchaseEvents()).toHaveLength(0);
  });

  it("does not fire without an order", () => {
    renderAt("/thank-you");

    expect(purchaseEvents()).toHaveLength(0);
    expect(conversionScripts()).toHaveLength(0);
    expect(gtagCalls()).toEqual([]);
  });

  it("treats a crafted order_id as plain text", () => {
    const crafted = `x'"});document.injected=1;//`;
    renderAt(`/thank-you?order_id=${encodeURIComponent(crafted)}`, makeOrder(crafted));

    expect(doc.injected).toBeUndefined();
    expect(gtagCalls()).toEqual([
      ["event", "conversion", { send_to: SEND_TO, value: 760, currency: "INR", transaction_id: crafted }],
    ]);
  });
});
