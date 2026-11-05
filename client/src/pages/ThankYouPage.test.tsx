import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ThankYouPage from "./ThankYouPage";

vi.mock("@/context/CartContext", () => ({ useCart: () => ({ allProducts: [] }) }));
vi.mock("@/components/ProductCard", () => ({ default: () => null }));

const SEND_TO = "AW-18528297971/LX6hCNKB47EdEPPH_YJF";

// jsdom runs injected scripts in its own context, out of reach of test globals. The document is
// shared, so gtag is defined the way index.html does it (a script) and records calls there.
const doc = document as any;
const gtagCalls = () => doc.gtagCalls.map((call: string) => JSON.parse(call));

const conversionScripts = () =>
  Array.from(document.head.querySelectorAll("script")).filter((s) => s.text.includes(SEND_TO));

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ThankYouPage />
    </MemoryRouter>,
  );

describe("ThankYouPage Google Ads conversion", () => {
  beforeEach(() => {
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

  it("fires from <head> with the order ID and is removed on leaving", () => {
    const { unmount } = renderAt("/thank-you?order_id=LPC-123");

    expect(conversionScripts()).toHaveLength(1);
    expect(gtagCalls()).toEqual([
      ["event", "conversion", { send_to: SEND_TO, transaction_id: "LPC-123" }],
    ]);

    unmount();
    expect(conversionScripts()).toHaveLength(0);
  });

  it("does not fire without an order", () => {
    renderAt("/thank-you");

    expect(conversionScripts()).toHaveLength(0);
    expect(gtagCalls()).toEqual([]);
  });

  it("treats a crafted order_id as plain text", () => {
    const crafted = `x'"});document.injected=1;//`;
    renderAt(`/thank-you?order_id=${encodeURIComponent(crafted)}`);

    expect(doc.injected).toBeUndefined();
    expect(gtagCalls()).toEqual([
      ["event", "conversion", { send_to: SEND_TO, transaction_id: crafted }],
    ]);
  });
});
