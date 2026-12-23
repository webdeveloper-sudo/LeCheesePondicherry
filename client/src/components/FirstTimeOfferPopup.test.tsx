import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import FirstTimeOfferPopup from "./FirstTimeOfferPopup";
import { orderAPI, settingsAPI } from "@/lib/api";
import { useUserStore } from "@/store/useUserStore";

const Login = () => <p>login {useLocation().search}</p>;
const banner = () => screen.queryByLabelText("Claim your festive offer");
const logIn = () => useUserStore.setState({ uid: "u1", token: "t", role: "user" });

async function open({ isEnabled = true, now = "2026-12-25T10:00:00+05:30" } = {}) {
  vi.setSystemTime(new Date(now));
  vi.spyOn(settingsAPI, "getSettings").mockResolvedValue({
    success: true,
    data: { firstTimeOffer: { isEnabled, couponCode: "LPCPONGAL15", discountPercent: 15 } },
  } as any);
  await act(async () => {
    render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<FirstTimeOfferPopup />} />
          <Route path="/user/login" element={<Login />} />
        </Routes>
      </MemoryRouter>,
    );
  });
}
const clickBanner = () => act(async () => void fireEvent.click(banner()!));

describe("FirstTimeOfferPopup", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    sessionStorage.clear();
    localStorage.clear();
    useUserStore.getState().clearUser();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("sends guests to login, then opens again once logged in", async () => {
    await open();
    expect(screen.getByText(/here & log in to unlock your code/)).toBeTruthy();
    await clickBanner();
    expect(screen.getByText("login ?redirect=%2Fbuy-cheese-online")).toBeTruthy();
    expect(sessionStorage.getItem("activeCouponCode")).toBeNull();

    cleanup();
    logIn();
    await open();
    expect(banner()).toBeTruthy();
  });

  it("gives logged-in customers their coupon and saves it for the cart", async () => {
    logIn();
    vi.spyOn(orderAPI, "validateCoupon").mockResolvedValue({
      success: true,
      data: { success: true, data: { couponCode: "LPCPONGAL15", discountPercent: 10, discountAmount: 100, type: "first_time" } },
    } as any);
    await open();
    expect(screen.getByText(/here to reveal your coupon code/)).toBeTruthy();
    await clickBanner();
    expect(screen.queryByText(/here to reveal/)).toBeNull();
    expect(screen.getByText("LPCPONGAL15")).toBeTruthy();
    expect(screen.getByText("10% OFF your order")).toBeTruthy();
    expect(screen.getByText("Copy")).toBeTruthy();
    expect(sessionStorage.getItem("activeCouponCode")).toBe("LPCPONGAL15");
  });

  it.each([
    [10, "The 15% offer is for the first order only. As a returning customer, you get 10% off.", "10% OFF your order"],
    [15, null, "15% OFF your first order"],
  ])("explains the rate at %i%%", async (percent, note, title) => {
    logIn();
    vi.spyOn(orderAPI, "validateCoupon").mockResolvedValue({
      success: true,
      data: { success: true, data: { couponCode: "LPCPONGAL15", discountPercent: percent, discountAmount: 1, type: "first_time" } },
    } as any);
    await open();
    await clickBanner();
    expect(screen.getByText(title)).toBeTruthy();
    if (note) expect(screen.getByText(note)).toBeTruthy();
    else expect(screen.queryByText(/first order only/)).toBeNull();
  });

  it("shows the reason when the coupon was already used", async () => {
    logIn();
    vi.spyOn(orderAPI, "validateCoupon").mockResolvedValue({ success: false, message: "You have already used LPCPONGAL15." });
    await open();
    await clickBanner();
    expect(screen.getByText("You have already used LPCPONGAL15.")).toBeTruthy();
    expect(sessionStorage.getItem("activeCouponCode")).toBeNull();
  });

  it("stays closed when disabled in admin, after 31 January, or once closed", async () => {
    await open({ isEnabled: false });
    expect(banner()).toBeNull();
    cleanup();
    await open({ now: "2027-02-01T00:00:00+05:30" });
    expect(banner()).toBeNull();
    cleanup();
    await open();
    fireEvent.click(screen.getByLabelText("Close offer"));
    cleanup();
    await open();
    expect(banner()).toBeNull();
  });
});
