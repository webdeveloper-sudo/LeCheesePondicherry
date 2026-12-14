import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import FreshCheesePopup from "./FreshCheesePopup";
import { useFreshNoticeStore } from "@/store/useFreshNoticeStore";

const where = vi.hoisted(() => ({ address: undefined as any }));
vi.mock("@/context/CartContext", () => ({ useCart: () => ({ deliveryAddress: where.address }) }));

const mumbai = { city: "Mumbai", state: "Maharashtra", pincode: "400001" };

function renderAt(path = "/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="*" element={<FreshCheesePopup />} />
        <Route path="/buy-cheese-online" element={<p>Shop page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("FreshCheesePopup", () => {
  beforeEach(() => {
    localStorage.clear();
    where.address = undefined;
    useFreshNoticeStore.setState({ notice: null });
    vi.useRealTimers();
  });

  it("opens once for a PIN code fresh cheese can't reach, and closes with the ×", () => {
    vi.useFakeTimers();
    where.address = mumbai;
    renderAt();
    act(() => vi.advanceTimersByTime(1600));
    expect(screen.getByRole("dialog")).toHaveTextContent("Fresh cheese can't reach Mumbai - 400001 yet");
    expect(screen.getByRole("link", { name: /Explore Aged Cheese/ })).toHaveAttribute(
      "href",
      "/buy-cheese-online?category=aged",
    );
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(useFreshNoticeStore.getState().notice).toBeNull();
    expect(localStorage.getItem("lepondy_fresh_notice_seen")).toBe("Mumbai - 400001");
  });

  it("stays away where every cheese can be delivered", () => {
    vi.useFakeTimers();
    where.address = { city: "Chennai", state: "Tamil Nadu", pincode: "600001" };
    renderAt();
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("lets a GPS-located shopper add the cheese anyway", () => {
    const proceed = vi.fn();
    renderAt();
    act(() =>
      useFreshNoticeStore.getState().show({ location: { ...mumbai, source: "gps" }, productName: "Burrata", onContinue: proceed }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("Burrata can't reach Mumbai - 400001 yet");
    fireEvent.click(screen.getByRole("button", { name: /Add it anyway/ }));
    expect(proceed).toHaveBeenCalledOnce();
    expect(useFreshNoticeStore.getState().notice).toBeNull();
  });
});
