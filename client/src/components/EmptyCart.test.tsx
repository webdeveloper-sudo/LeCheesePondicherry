import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CartProvider } from "@/context/CartContext";
import { useUserStore } from "@/store/useUserStore";
import { useToastStore } from "@/store/useToastStore";
import CartPage from "@/pages/CartPage";
import ToastContainer from "./ToastContainer";

const cart = vi.hoisted(() => ({ resolve: (_: any) => {} }));
vi.mock("@/config", () => ({ FETCH_MODE: "dynamic", API_BASE_URL: "" }));
vi.mock("axios", () => ({
  default: {
    get: vi.fn(async () => ({
      data: {
        success: true,
        data: ["burrata", "feta", "baby-swiss"].map((slug) => ({
          _id: slug.padEnd(24, "0"), slug, name: slug, category: "aged", price: 100, weight: "200g", image: "/x.webp",
        })),
      },
    })),
  },
}));
vi.mock("@/lib/api", () => ({
  authAPI: { getMe: async () => ({ success: false }) },
  cartAPI: { getCart: () => new Promise((r) => (cart.resolve = r)), addToCart: vi.fn() },
  orderAPI: { validateCoupon: async () => ({ success: false }) },
  wishlistAPI: {}, browsingAPI: {},
}));

const renderCart = () =>
  render(
    <MemoryRouter>
      <CartProvider>
        <CartPage />
        <ToastContainer />
      </CartProvider>
    </MemoryRouter>,
  );
const title = "Your cart is craving cheese";

beforeEach(() => {
  useUserStore.getState().clearUser();
  useToastStore.setState({ toasts: [] });
  localStorage.clear();
});

describe("empty cart", () => {
  it("lets a guest add a suggestion and shows one notification for it", async () => {
    renderCart();
    expect(screen.getByText(title)).toBeTruthy();
    fireEvent.click(await screen.findByLabelText("Add Burrata Cheese to cart"));
    expect(await screen.findByText("Proceed to Checkout (1)")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("Burrata Cheese added to cart!");
  });

  it("waits for a customer's cart before calling it empty", async () => {
    useUserStore.setState({
      uid: "u", token: "t", role: "user",
      addresses: [{ _id: "m", city: "Mumbai", pincode: "400001" }],
    });
    renderCart();
    expect(screen.getByLabelText("Loading your cart")).toBeTruthy();
    expect(screen.queryByText(title)).toBeNull();

    await act(async () => {});
    await act(async () => cart.resolve({ success: true, data: { cart: [] } }));
    expect(screen.getByText(title)).toBeTruthy();
    // Suggestions respect the delivery address
    expect(screen.getByLabelText("Add Baby Swiss Cheese to cart")).toBeTruthy();
    expect(screen.queryByLabelText("Add Burrata Cheese to cart")).toBeNull();
  });

  it("does not stack the same notification twice", () => {
    const { addToast } = useToastStore.getState();
    addToast("Saved", "success");
    addToast("Saved", "success");
    expect(useToastStore.getState().toasts).toHaveLength(1);
  });
});
