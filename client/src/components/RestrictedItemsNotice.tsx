import { useState } from "react";
import { CartItem, useCart } from "@/context/CartContext";
import { useUserStore } from "@/store/useUserStore";
import { useToastStore } from "@/store/useToastStore";
import { categories } from "@/data/products";
import { canDeliver } from "@/lib/deliveryRules";
import { Link } from "react-router-dom";
import QuickAddCard from "./QuickAddCard";
import { AGED_CHEESE_PATH } from "./FreshCheesePopup";

/** Explains why cart items can't be delivered, and offers the wishlist and alternatives. */
export default function RestrictedItemsNotice({ items }: { items: CartItem[] }) {
  const { items: cartItems, allProducts, getProduct, removeProducts, deliveryAddress } = useCart();
  const { fetchWishlist, toggleWishlist } = useUserStore();
  const { addToast } = useToastStore();
  const [saving, setSaving] = useState(false);

  const productIds = [...new Set(items.map((i) => getProduct(i.productId)?.id || i.productId))];
  const isSaved = (id: string, ids: string[]) => {
    const dbId = getProduct(id)?._id;
    return ids.includes(id) || (!!dbId && ids.includes(dbId));
  };
  const city = deliveryAddress?.city?.trim() || "Your location";

  const moveToWishlist = async () => {
    setSaving(true);
    try {
      // The API only toggles, so refresh first to avoid removing an item that is already saved
      await fetchWishlist();
      for (const id of productIds) {
        if (!isSaved(id, useUserStore.getState().wishlistIds)) await toggleWishlist(id);
      }
      const savedIds = useUserStore.getState().wishlistIds;
      if (productIds.every((id) => isSaved(id, savedIds))) {
        addToast("Moved to your wishlist!", "success", { label: "View Wishlist", href: "/wishlist" });
        await removeProducts(items.map((i) => i.productId));
      } else {
        addToast("Could not save to your wishlist. Please try again.", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const inCart = new Set(cartItems.map((i) => getProduct(i.productId)?.id || i.productId));
  const suggestions = allProducts.filter(
    (p) => p.inStock !== false && !inCart.has(p.id) && canDeliver(p.id, deliveryAddress || {}),
  );
  // `categories` starts with aged cheeses, which travel best
  const groups = categories
    .map((category) => ({
      ...category,
      products: suggestions.filter((p) => p.category === category.id),
    }))
    .filter((group) => group.products.length > 0);

  return (
    <section
      aria-labelledby="restricted-items-title"
      className="bg-amber-50 border border-amber-200 rounded-lg p-4 md:p-6"
    >
      <div className="flex items-center gap-4">
        <img src="/emoji-3d/truck.webp" alt="" width={64} height={64} className="w-14 h-14 md:w-16 md:h-16 shrink-0" />
        <div>
          <h2
            id="restricted-items-title"
            className="text-lg md:text-xl font-semibold text-text-primary"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            {city} is outside our fresh cheese delivery range
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Fresh cheese is highly perishable and must reach you within{" "}
            <strong className="text-text-primary">2–3 days</strong> to stay fresh, so we deliver it
            only to selected PIN codes for now.
          </p>
        </div>
      </div>

      <div className="mt-4 bg-white rounded-lg p-3 flex flex-wrap items-center gap-3">
        <img src="/emoji-3d/heart.webp" alt="" width={36} height={36} className="w-9 h-9 shrink-0" />
        <p className="flex-1 min-w-[9rem] text-sm text-text-primary">
          Save for later. We'll try to reach you soon!
        </p>
        <button
          type="button"
          onClick={moveToWishlist}
          disabled={saving}
          className="shrink-0 px-4 py-2 text-sm font-semibold rounded-full bg-brand-green text-white disabled:opacity-60 cursor-pointer"
        >
          {saving ? "Moving..." : "Move to Wishlist"}
        </button>
      </div>

      {groups.length > 0 && (
        <div className="mt-5 space-y-4">
          <div className="flex items-center gap-2">
            <img src="/emoji-3d/cheese.webp" alt="" width={32} height={32} className="w-8 h-8 shrink-0" />
            <div>
              <h3 className="font-semibold text-text-primary">These can reach you</h3>
              <p className="text-sm text-text-secondary">
                Our{" "}
                <Link to={AGED_CHEESE_PATH} className="font-semibold text-brand-green hover:underline">
                  aged cheese collection
                </Link>{" "}
                is better suited to longer-distance delivery.
              </p>
            </div>
          </div>
          {groups.map((group) => (
            <div key={group.id}>
              <h4 className="text-sm font-semibold text-text-secondary mb-2">{group.name}</h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {group.products.map((product) => (
                  <li key={product.id}>
                    <QuickAddCard product={product} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
