import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import FirstTimeOfferPopup from "./FirstTimeOfferPopup";
import { settingsAPI, enquiryAPI } from "@/lib/api";

const offer = { isEnabled: true, couponCode: "LPCPONGAL15", discountPercent: 15 };

async function openWith(settings: any, now = "2026-12-25T10:00:00+05:30") {
  vi.setSystemTime(new Date(now));
  vi.spyOn(settingsAPI, "getSettings").mockResolvedValue({ success: true, data: settings } as any);
  await act(async () => void render(<FirstTimeOfferPopup />));
  Object.defineProperty(window, "scrollY", { value: 400, configurable: true });
  await act(async () => void fireEvent.scroll(window));
}

async function claim() {
  vi.spyOn(enquiryAPI, "submitOfferLead").mockResolvedValue({ success: true, message: "" });
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "a@b.com" } });
  await act(async () => void fireEvent.click(screen.getByText("Claim Your Festive Offer Now")));
}

describe("FirstTimeOfferPopup", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    sessionStorage.clear();
    localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("opens on scroll and gives the coupon after claiming", async () => {
    await openWith({ firstTimeOffer: offer });
    expect(screen.getByText("Returning Customers")).toBeTruthy();
    await claim();
    expect(screen.getByText("LPCPONGAL15")).toBeTruthy();
    expect(localStorage.getItem("provisionalCoupon")).toBe("LPCPONGAL15");
  });

  it("shows the returning customer coupon only when a matching flash sale is live", async () => {
    await openWith({ firstTimeOffer: offer, flashSaleEnabled: true, couponName: "PONGAL10", discountRate: 10 });
    await claim();
    expect(screen.getByText("PONGAL10")).toBeTruthy();
  });

  it("stays closed when disabled in admin", async () => {
    await openWith({ firstTimeOffer: { ...offer, isEnabled: false } });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("stays closed after 31 January", async () => {
    await openWith({ firstTimeOffer: offer }, "2027-02-01T00:00:00+05:30");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
