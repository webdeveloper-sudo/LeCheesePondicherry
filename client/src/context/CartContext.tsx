"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { products as staticProducts, Product } from "@/data/products";
import { blogs as staticBlogs, BlogPost } from "@/data/blogs";
import { cartAPI } from "@/lib/api";
import { useUserStore } from "@/store/useUserStore";
import { FETCH_MODE, API_BASE_URL } from "@/config";
import { registerProductUrlSlugs } from "@/seo/seoConfig";
import { canDeliver, DeliveryLocation } from "@/lib/deliveryRules";
import axios from "axios";
import { trackAddToCart, trackRemoveFromCart } from "@/lib/gtm";

export interface CartItem {
  productId: string;
  quantity: number;
  weight: string;
  price: number; // Added price to store weight-based price
  selected?: boolean;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (
    productId: string,
    quantity: number,
    weight: string,
    price: number,
  ) => void;
  removeFromCart: (index: number) => void;
  /** Removes these products in every pack size. */
  removeProducts: (productIds: string[]) => Promise<void>;
  updateQuantity: (index: number, quantity: number) => void;
  updateWeight: (index: number, weight: string, price: number) => void;
  clearCart: () => void;
  getProduct: (id: string) => Product | undefined;
  totalItems: number;
  subtotal: number;
  totalWeight: number;
  loading: boolean;
  /** True until a logged-in customer's cart has first arrived from the server. */
  cartLoading: boolean;
  /** Saved address used for delivery checks; undefined for guests and users without one. */
  deliveryAddress: any | undefined;
  /** True when the item cannot go to `location` (defaults to the delivery address). */
  isItemRestricted: (item: CartItem, location?: DeliveryLocation) => boolean;
  /** Items that go to checkout: ticked, and deliverable to the delivery address. */
  selectedItems: CartItem[];
  toggleSelectItem: (index: number) => void;
  toggleSelectAll: (selected: boolean) => void;
  syncWithBackend: () => Promise<void>;
  isServerDown: boolean;
  allProducts: Product[];
  allBlogs: any[]; // Changed to any to handle internal mapping or keep as BlogPost
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const isDynamicId = (id: string) => /^[0-9a-fA-F]{24}$/.test(id);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cartFetched, setCartFetched] = useState(false);
  const [isServerDown, setIsServerDown] = useState(false);
  const { uid, token, isAuthenticated, updateCartCount, addresses, deliveryAddressId } =
    useUserStore();

  const [productsLoaded, setProductsLoaded] = useState(false);

  const CART_KEY = `lepondy-cart-${FETCH_MODE}`;

  // Load cart from localStorage on mount — ONLY for guests
  // Authenticated users always get their cart from the backend (source of truth)
  useEffect(() => {
    setMounted(true);
    const isCurrentlyAuth = isAuthenticated();
    if (isCurrentlyAuth) {
      // Don't pre-load stale localStorage items for logged-in users.
      // syncWithBackend will populate after products load.
      setItems([]);
      return;
    }
    const saved = localStorage.getItem(CART_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const isDynamic = FETCH_MODE === "dynamic";
        const filtered = parsed.filter((item: any) =>
          isDynamic ? isDynamicId(item.productId) : !isDynamicId(item.productId)
        );
        console.log(`CartProvider: Guest local load [${FETCH_MODE}] (Filtered: ${parsed.length} -> ${filtered.length})`, filtered);
        setItems(filtered);
      } catch (e) {
        console.error("CartProvider: Failed to parse local cart", e);
      }
    } else {
      setItems([]);
    }
  }, [FETCH_MODE]);

  // Trigger backend sync AFTER products have loaded (so prices are correct)
  useEffect(() => {
    if (!mounted || !productsLoaded) return;
    const isCurrentlyAuth = isAuthenticated();
    if (isCurrentlyAuth && FETCH_MODE === "dynamic") {
      syncWithBackend();
    }
  }, [uid, token, mounted, productsLoaded]);

  // Save cart to localStorage and update global count
  // For authenticated users in dynamic mode, DO NOT write back to localStorage
  // to prevent stale ghost items from reappearing on next load.
  useEffect(() => {
    if (mounted) {
      const isCurrentlyAuth = isAuthenticated();
      if (!isCurrentlyAuth) {
        localStorage.setItem(CART_KEY, JSON.stringify(items));
      } else {
        // Already merged into the account at login; keeping it would merge it twice next time
        localStorage.removeItem(CART_KEY);
      }
      // Use unique item count for the global badge
      const count = items.length;
      updateCartCount(count);
    }
  }, [items, mounted, uid, token, updateCartCount, FETCH_MODE]);

  const [allProducts, setAllProducts] = useState<Product[]>(
    FETCH_MODE === "static" ? staticProducts : [],
  );
  const [allBlogs, setAllBlogs] = useState<any[]>(
    FETCH_MODE === "static" ? staticBlogs : [],
  );

  useEffect(() => {
    if (FETCH_MODE !== "dynamic") {
      // Static mode: products already set, mark as loaded immediately
      setProductsLoaded(true);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      let productsLoadedSuccess = false;

      // 1. Fetch Products
      try {
        const productsRes = await axios.get(`${API_BASE_URL}/api/products`, { timeout: 15000 });
        if (productsRes.data) {
          const fetchedData = productsRes.data.data || productsRes.data;
          registerProductUrlSlugs(Array.isArray(fetchedData) ? fetchedData : []);
          const mappedProducts = (Array.isArray(fetchedData) ? fetchedData : [])
            .filter((p: any) => p.onHold !== true)
            .map((p: any) => {
              let hash = 0;
              const id = p._id || p.slug || "";
              for (let i = 0; i < id.length; i++) {
                hash = id.charCodeAt(i) + ((hash << 5) - hash);
              }
              const assignedRating = 4.0 + (Math.abs(hash) % 6) / 10;
              return {
                ...p,
                id: p.slug || p._id,
                slug: p.slug || p._id,
                _id: p._id,
                rating: p.rating && p.rating > 0 ? p.rating : assignedRating,
              };
            });
          setAllProducts(mappedProducts);
          productsLoadedSuccess = true;
          setProductsLoaded(true);
        }
      } catch (prodErr: any) {
        console.error("CartProvider: Failed to fetch products, falling back to static:", prodErr);
        setAllProducts(staticProducts);
        setProductsLoaded(true);
      }

      // 2. Fetch Blogs
      try {
        const blogsRes = await axios.get(`${API_BASE_URL}/api/blogs`, { timeout: 15000 });
        if (blogsRes.data?.success || blogsRes.data) {
          const fetchedBlogs = blogsRes.data.data || blogsRes.data || [];
          const publishedBlogs = (Array.isArray(fetchedBlogs) ? fetchedBlogs : [])
            .filter((b: any) => b.isPublished !== false && b.onHold !== true)
            .map((b: any) => ({
              ...b,
              id: b._id,
              slug: b.slug || b._id,
            }))
            // Dates are stored as text ("May 12, 2024"), so the server cannot sort them
            .sort((a: any, b: any) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
          setAllBlogs(publishedBlogs);
        }
      } catch (blogErr: any) {
        console.error("CartProvider: Failed to fetch blogs, falling back to static:", blogErr);
        setAllBlogs(staticBlogs.map((b) => ({ ...b, _id: b.id, slug: b.id })));
      }

      setIsServerDown(!productsLoadedSuccess);
      setLoading(false);
    };
    fetchData();
  }, []);

  const getProduct = (id: string) => {
    if (!id) return undefined;
    const cleanId = String(id).trim().toLowerCase();

    // 1. Search in dynamic allProducts
    let found = allProducts.find(
      (p) =>
        (p.id && String(p.id).toLowerCase() === cleanId) ||
        (p._id && String(p._id).toLowerCase() === cleanId) ||
        (p.slug && String(p.slug).toLowerCase() === cleanId) ||
        (p.name && String(p.name).toLowerCase() === cleanId) ||
        (p.name && String(p.name).toLowerCase().replace(/\s+/g, "-") === cleanId)
    );

    // 2. Fallback to staticProducts
    if (!found) {
      found = staticProducts.find(
        (p) =>
          (p.id && String(p.id).toLowerCase() === cleanId) ||
          ((p as any).slug && String((p as any).slug).toLowerCase() === cleanId) ||
          (p.name && String(p.name).toLowerCase() === cleanId) ||
          (p.name && String(p.name).toLowerCase().replace(/\s+/g, "-") === cleanId)
      );
    }

    return found;
  };

  // Sync with backend when user logs in
  const syncWithBackend = async () => {
    if (!isAuthenticated()) return;

    setLoading(true);
    try {
      const result = await cartAPI.getCart();
      if (result.success && result.data) {
        const backendItems = result.data.cart.map((item: any) => {
          const product = getProduct(item.productId);
          return {
            productId: item.productId,
            quantity: item.quantity,
            weight: item.weight || "200g",
            price: item.price || (product ? product.price : 0),
            selected: true,
          };
        });

        console.log("CartProvider: Backend cart items", backendItems);

        // SOURCE OF TRUTH: For authenticated users, backend defines the cart.
        // We stop merging local items back to the server automatically to avoid deleted items reappearing.
        setItems(backendItems);
      }
    } catch (error) {
      console.error("Failed to sync cart with backend:", error);
    } finally {
      setCartFetched(true);
      setLoading(false);
    }
  };


  const addToCart = async (
    productId: string,
    quantity: number,
    weight: string,
    price: number,
  ) => {
    // Update local state immediately
    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.productId === productId && item.weight === weight,
      );

      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
          price: price, 
        };
        return updated;
      }

      return [...prev, { productId, quantity, weight, price, selected: true }];
    });

    // Sync with backend if authenticated
    if (isAuthenticated()) {
      try {
        await cartAPI.addToCart(productId, quantity, weight, price);
      } catch (error) {
        console.error("Failed to sync cart addition with backend:", error);
      }
    }

    // Push add_to_cart event to GTM dataLayer
    const product = getProduct(productId);
    trackAddToCart({
      item_id: productId,
      item_name: product?.name || productId,
      price: price || (product ? product.price : 0),
      item_category: product?.category || undefined,
      item_variant: weight || undefined,
    }, quantity);
  };

  const removeFromCart = async (index: number) => {
    const item = items[index];
    setItems((prev) => prev.filter((_, i) => i !== index));

    // Sync with backend if authenticated
    if (isAuthenticated() && item) {
      try {
        await cartAPI.removeFromCart(item.productId, item.weight);
      } catch (error) {
        console.error("Failed to sync cart removal with backend:", error);
      }
    }

    // Push remove_from_cart event to GTM dataLayer
    if (item) {
      const product = getProduct(item.productId);
      trackRemoveFromCart({
        item_id: item.productId,
        item_name: product?.name || item.productId,
        price: item.price || (product ? product.price : 0),
        item_variant: item.weight,
      }, item.quantity);
    }
  };

  const removeProducts = async (productIds: string[]) => {
    const removed = items.filter((item) => productIds.includes(item.productId));
    setItems((prev) => prev.filter((item) => !productIds.includes(item.productId)));

    for (const item of removed) {
      const product = getProduct(item.productId);
      trackRemoveFromCart({
        item_id: item.productId,
        item_name: product?.name || item.productId,
        price: item.price || (product ? product.price : 0),
        item_variant: item.weight,
      }, item.quantity);
    }

    // One at a time: each call rewrites the whole cart on the server
    if (isAuthenticated()) {
      for (const productId of new Set(removed.map((item) => item.productId))) {
        await cartAPI.removeFromCart(productId);
      }
    }
  };

  const updateQuantity = async (index: number, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(index);
      return;
    }

    const item = items[index];
    setItems((prev) => {
      const updated = [...prev];
      updated[index].quantity = quantity;
      return updated;
    });

    // Sync with backend if authenticated
    if (isAuthenticated() && item) {
      try {
        await cartAPI.updateCartItem(item.productId, quantity, item.weight);
      } catch (error) {
        console.error("Failed to sync cart update with backend:", error);
      }
    }
  };

  const clearCart = async () => {
    console.log("🛒 CartContext: clearCart called");
    setItems([]);

    // Sync with backend if authenticated
    if (isAuthenticated()) {
      try {
        await cartAPI.clearCart();
      } catch (error) {
        console.error("Failed to sync cart clear with backend:", error);
      }
    }
  };

  const updateWeight = async (index: number, weight: string, price: number) => {
    setItems((prev) => {
      const updated = [...prev];
      if (updated[index]) {
        updated[index] = { ...updated[index], weight, price };
      }
      return updated;
    });
  };

  const toggleSelectItem = (index: number) => {
    setItems((prev) => {
      const updated = [...prev];
      if (updated[index]) {
        updated[index] = {
          ...updated[index],
          selected: !updated[index].selected,
        };
      }
      return updated;
    });
  };

  const toggleSelectAll = (selected: boolean) => {
    setItems((prev) => prev.map((item) => ({ ...item, selected })));
  };

  const savedAddresses = isAuthenticated() ? addresses || [] : [];
  const deliveryAddress =
    savedAddresses.find((a: any) => a._id === deliveryAddressId) ||
    savedAddresses.find((a: any) => a.isDefault) ||
    savedAddresses[0];

  const isItemRestricted = (
    item: CartItem,
    location: DeliveryLocation | undefined = deliveryAddress,
  ) => !!location && !canDeliver(getProduct(item.productId)?.id || item.productId, location);

  // Restricted items stay in the cart but never count towards totals or checkout
  const selectedItems = items.filter(
    (item) => item.selected !== false && !isItemRestricted(item),
  );

  const totalItemsForCheckout = selectedItems.length;

  const subtotal = selectedItems.reduce((sum, item) => {
    return sum + (item.price || 0) * item.quantity;
  }, 0);

  const totalWeight = selectedItems.reduce((sum, item) => {
    let weightInGrams = 0;
    const weightStr = item.weight.toLowerCase();
    if (weightStr.endsWith("kg")) {
      weightInGrams = parseFloat(weightStr) * 1000;
    } else if (weightStr.endsWith("g")) {
      weightInGrams = parseFloat(weightStr);
    }
    return sum + weightInGrams * item.quantity;
  }, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        removeProducts,
        updateQuantity,
        updateWeight,
        clearCart,
        getProduct,
        totalItems: totalItemsForCheckout,
        subtotal,
        totalWeight,
        loading,
        cartLoading: FETCH_MODE === "dynamic" && isAuthenticated() && !cartFetched,
        deliveryAddress,
        isItemRestricted,
        selectedItems,
        toggleSelectItem,
        toggleSelectAll,
        syncWithBackend,
        isServerDown,
        allProducts,
        allBlogs,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
