import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { CartProvider } from "@/context/CartContext";
import { useUserStore } from "@/store/useUserStore";
import { authAPI } from "@/lib/api";
import CartPage from "./CartPage";
import CheckoutPage from "./CheckoutPage";

vi.mock("@/config", () => ({ FETCH_MODE: "dynamic", API_BASE_URL: "" }));
vi.mock("axios", () => ({
  default: {
    get: vi.fn(async () => ({
      data: {
        success: true,
        data: [{ _id: "a".repeat(24), slug: "feta", name: "Feta", category: "specialty", price: 360, weight: "200g", image: "/x.webp" }],
      },
    })),
  },
}));

const STORAGE = "lepondy-user-storage";
const CART = "lepondy-cart-dynamic";
const jwt = (exp: number) => `h.${btoa(JSON.stringify({ exp }))}.s`;
const inAnHour = () => Math.floor(Date.now() / 1000) + 3600;
const guestCart = [{ productId: "a".repeat(24), quantity: 1, weight: "200g", price: 360, selected: true }];
const account = { uid: "u", name: "A", role: "user", mobile: "9876543210", addresses: [] as any[] };

const json = (status: number, body: object) =>
  ({ ok: status < 400, status, json: async () => body }) as Response;

// "rejected" answers like the server does for a token it doesn't accept
const mockServer = (mode: "rejected" | "accepts-then-rejects-address") =>
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url.includes("/auth/login")) return json(401, { success: false, message: "Invalid email or password" });
    if (mode === "rejected" || url === "/api/user/address") {
      return json(401, { success: false, message: "Not authorized, token failed" });
    }
    if (url.includes("/auth/me")) return json(200, { user: { ...account, email: "a@b.c" } });
    return json(200, { success: true, cart: guestCart, wishlist: [], count: 0 });
  }));

const Login = () => {
  const { pathname, search } = useLocation();
  return <p>login page {pathname + search}</p>;
};
const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <CartProvider>
        <Routes>
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/user/login" element={<Login />} />
        </Routes>
      </CartProvider>
    </MemoryRouter>,
  );
const loginPage = "login page /user/login?redirect=checkout";

beforeEach(() => {
  useUserStore.getState().clearUser();
  localStorage.clear();
  sessionStorage.clear();
  mockServer("rejected");
});

describe("checkout login", () => {
  it("sends a guest from the cart to login and keeps the cart", async () => {
    localStorage.setItem(CART, JSON.stringify(guestCart));
    renderAt("/cart");
    fireEvent.click(await screen.findByText("Proceed to Checkout (1)"));
    expect(await screen.findByText(loginPage)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(CART)!)).toHaveLength(1);
  });

  it("starts as a guest when the saved login has expired", async () => {
    localStorage.setItem(STORAGE, JSON.stringify({ state: { ...useUserStore.getState(), ...account, token: jwt(1) }, version: 0 }));
    await useUserStore.persist.rehydrate();
    expect(useUserStore.getState().token).toBe("");
    expect(JSON.parse(localStorage.getItem(STORAGE)!).state.token).toBe("");
  });

  it("keeps a login that has not expired", async () => {
    const token = jwt(inAnHour());
    localStorage.setItem(STORAGE, JSON.stringify({ state: { ...useUserStore.getState(), ...account, token }, version: 0 }));
    await useUserStore.persist.rehydrate();
    expect(useUserStore.getState().isAuthenticated()).toBe(true);
  });

  it("sends the customer to login when the server rejects the saved token", async () => {
    useUserStore.setState({ ...account, token: jwt(inAnHour()) });
    renderAt("/checkout");
    expect(await screen.findByText(loginPage)).toBeTruthy();
    expect(useUserStore.getState().token).toBe("");
  });

  it("sends the customer to login when the session ends while saving an address", async () => {
    mockServer("accepts-then-rejects-address");
    useUserStore.setState({ ...account, token: jwt(inAnHour()) });
    renderAt("/checkout");
    fireEvent.change(await screen.findByPlaceholderText(/Flat\/House/), { target: { value: "1 Street" } });
    fireEvent.change(screen.getByPlaceholderText("605001"), { target: { value: "605001" } });
    fireEvent.submit(screen.getByText("Save & Use this Address").closest("form")!);
    expect(await screen.findByText(loginPage)).toBeTruthy();
  });

  it("asks an admin to login as a customer without ending the admin session", async () => {
    useUserStore.setState({ ...account, role: "admin", token: jwt(inAnHour()) });
    renderAt("/checkout");
    expect(await screen.findByText(loginPage)).toBeTruthy();
    await waitFor(() => expect(useUserStore.getState().role).toBe("admin"));
    expect(useUserStore.getState().token).not.toBe("");
  });

  it("does not treat a wrong password as an ended session", async () => {
    useUserStore.setState({ ...account, token: jwt(inAnHour()) });
    const result = await authAPI.login("a@b.c", "wrong", [], []);
    expect(result.message).toBe("Invalid email or password");
    expect(useUserStore.getState().token).not.toBe("");
  });
});
