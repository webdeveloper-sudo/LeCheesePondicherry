import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { CartProvider } from "@/context/CartContext";
import { useUserStore } from "@/store/useUserStore";
import CartPage from "./CartPage";
import CheckoutPage from "./CheckoutPage";

const mumbai = { _id: "m", type: "home", addressLine1: "1 Marine Drive", city: "Mumbai", state: "Maharashtra", pincode: "400001", mobile: "9876543210", isDefault: true };
const chennai = { ...mumbai, _id: "c", addressLine1: "2 Mount Road", city: "Chennai", state: "Tamil Nadu", pincode: "600001", isDefault: false };

const db = vi.hoisted(() => ({ addresses: [] as any[], wishlist: [] as string[], wishlistDown: false, cart: [] as any[] }));

const product = (slug: string, name: string, category: string) => ({
  _id: slug.padEnd(24, "0"), slug, name, category, price: 100, weight: "200g", image: "/x.webp", inStock: true,
});

vi.mock("@/config", () => ({ FETCH_MODE: "dynamic", API_BASE_URL: "" }));
vi.mock("axios", () => ({
  default: {
    get: vi.fn(async (url: string) => {
      if (url === "/api/products") {
        return {
          data: {
            data: [
              product("paneer", "Paneer", "fresh"),
              product("burrata", "Burrata", "fresh"),
              product("feta", "Feta", "specialty"),
              product("baby-swiss", "Baby Swiss", "aged"),
              product("daddy-swiss", "Daddy Swiss", "aged"),
            ],
          },
        };
      }
      return { data: { success: true, data: [] } };
    }),
  },
}));
vi.mock("@/lib/api", () => ({
  authAPI: {
    getMe: async () => ({
      success: true,
      data: { user: { name: "A", email: "a@b.c", mobile: "9876543210", role: "user", addresses: [...db.addresses], wishlistIds: [...db.wishlist] } },
    }),
  },
  cartAPI: { getCart: async () => ({ success: true, data: { cart: db.cart } }), addToCart: vi.fn(),
    removeFromCart: async (id: string) => {
      db.cart = db.cart.filter((i) => i.productId !== id);
      return { success: true };
    },
  },
  browsingAPI: {},
  orderAPI: { validateCoupon: async () => ({ success: false }) },
  userAPI: {
    addAddress: async (address: any) => {
      db.addresses.push({ ...address, _id: `new${db.addresses.length}` });
      return { success: true, data: { addresses: [...db.addresses] } };
    },
  },
  wishlistAPI: {
    getWishlist: async () => ({
      success: true,
      data: { wishlist: db.wishlist.map((productId) => ({ productId })), count: db.wishlist.length },
    }),
    toggleWishlist: async (id: string) => {
      if (db.wishlistDown) return { success: false };
      const had = db.wishlist.includes(id);
      db.wishlist = had ? db.wishlist.filter((x) => x !== id) : [...db.wishlist, id];
      return { success: true, data: { isInWishlist: !had, count: db.wishlist.length } };
    },
  },
}));

const heading = /is outside our fresh cheese delivery range$/;

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <CartProvider>
        <Routes>
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
        </Routes>
      </CartProvider>
    </MemoryRouter>,
  );

const login = (addresses: any[]) => {
  db.addresses = addresses;
  useUserStore.setState({
    uid: "u", token: "t", role: "user", name: "A", mobile: "9876543210", addresses: [...addresses],
    deliveryAddressId: null, wishlistIds: [], dynamicWishlistIds: [],
  });
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  db.wishlist = [];
  db.wishlistDown = false;
  db.cart = [
    { productId: "paneer", quantity: 1, weight: "200g", price: 110 },
    { productId: "baby-swiss", quantity: 1, weight: "200g", price: 420 },
  ];
});

describe("delivery restrictions", () => {
  it("explains restricted cart items, leaves them out of the total and suggests others", async () => {
    login([mumbai]);
    renderAt("/cart");

    const notice = (await screen.findByText(heading)).closest("section")!;
    expect(screen.getByText("Not deliverable to Mumbai - 400001")).toBeTruthy();
    expect(screen.getByText("Proceed to Checkout (1)")).toBeTruthy();
    expect(screen.getAllByText("₹420").length).toBeGreaterThan(1);
    expect(screen.queryByText("₹530")).toBeNull();

    const groups = within(notice).getAllByRole("heading", { level: 4 }).map((h) => h.textContent);
    expect(groups).toEqual(["Aged Cheeses", "Specialty Cheeses"]);
    expect(within(notice).getByText("Daddy Swiss Cheese")).toBeTruthy();
    expect(within(notice).queryByText("Burrata Cheese")).toBeNull();
  });

  it("rechecks the cart when another address is chosen", async () => {
    login([mumbai, chennai]);
    renderAt("/cart");
    await screen.findByText(heading);

    fireEvent.change(screen.getByLabelText("Deliver to"), { target: { value: "c" } });
    expect(screen.queryByText(heading)).toBeNull();
    expect(screen.getByText("Proceed to Checkout (2)")).toBeTruthy();
  });

  it("moves restricted items to the wishlist, keeping one saved earlier", async () => {
    db.cart.push({ productId: "burrata", quantity: 1, weight: "150g", price: 175 });
    login([mumbai]);
    renderAt("/cart");
    const button = await screen.findByText("Move to Wishlist");
    db.wishlist = ["paneer"]; // saved on another device
    fireEvent.click(button);

    await waitFor(() => expect(screen.queryByText(heading)).toBeNull());
    expect(db.wishlist).toEqual(["paneer", "burrata"]);
    expect(screen.queryByText("Paneer")).toBeNull();
    expect(screen.getByText("Proceed to Checkout (1)")).toBeTruthy();
    await waitFor(() => expect(db.cart.map((i) => i.productId)).toEqual(["baby-swiss"]));
  });

  it("keeps items in the cart when the wishlist can't be saved", async () => {
    login([mumbai]);
    renderAt("/cart");
    db.wishlistDown = true;
    fireEvent.click(await screen.findByText("Move to Wishlist"));
    await waitFor(() => expect(screen.getByText("Move to Wishlist")).toBeTruthy());
    expect(screen.getByText("Paneer")).toBeTruthy();
    expect(db.cart).toHaveLength(2);
  });

  it("sends the customer from checkout to the cart after saving an address we can't serve", async () => {
    login([]);
    renderAt("/checkout");
    fireEvent.change(await screen.findByPlaceholderText("Recipient's Name"), { target: { value: "A" } });
    fireEvent.change(screen.getByPlaceholderText(/Flat\/House/), { target: { value: "1 Marine Drive" } });
    fireEvent.change(screen.getByPlaceholderText("605001"), { target: { value: "400001" } });
    fireEvent.submit(screen.getByText("Save & Use this Address").closest("form")!);

    expect(await screen.findByText(heading)).toBeTruthy();
  });

  it("uses a newly added address even when it is not the default", async () => {
    login([chennai]);
    renderAt("/checkout");
    fireEvent.click(await screen.findByText("Add New Address"));
    fireEvent.change(screen.getByPlaceholderText(/Flat\/House/), { target: { value: "9 Ring Road" } });
    fireEvent.change(screen.getByPlaceholderText("605001"), { target: { value: "110001" } });
    fireEvent.submit(screen.getByText("Save & Use this Address").closest("form")!);

    expect(await screen.findByText(heading)).toBeTruthy();
    expect(screen.getByText("Not deliverable to 110001")).toBeTruthy();
  });

  it("stays on checkout once the cart page has shown the restricted items", async () => {
    login([mumbai]);
    renderAt("/cart");
    fireEvent.click(await screen.findByText("Proceed to Checkout (1)"));

    expect(await screen.findByText("Select Delivery Address")).toBeTruthy();
    await waitFor(() => expect(screen.queryByText(heading)).toBeNull());
    expect(screen.getByText("Baby Swiss Cheese")).toBeTruthy();
    expect(screen.queryByText("Paneer")).toBeNull();
  });
});
