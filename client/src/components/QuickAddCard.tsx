import { Link } from "react-router-dom";
import { cdnImage } from "@/lib/cdnImage";
import { useCart } from "@/context/CartContext";
import { useToastStore } from "@/store/useToastStore";
import { Product } from "@/data/products";
import { defaultPackWeight } from "@/lib/productWeight";
import { productDisplayName, productPath } from "@/seo/seoConfig";

/** Compact product row with an Add button, for suggestions on the cart page. */
export default function QuickAddCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const { addToast } = useToastStore();
  const name = productDisplayName(product.id, product.name);
  const weight = defaultPackWeight(product);

  return (
    <div className="h-full bg-white rounded-lg p-3 flex items-center gap-3 text-left">
      <Link to={productPath(product.id)} className="shrink-0">
        <img
          src={cdnImage(product.image, 200)}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-16 h-16 rounded-md object-cover bg-bg-cream-light"
        />
      </Link>
      <div className="flex-1 min-w-0">
        <Link
          to={productPath(product.id)}
          className="block text-sm font-semibold text-text-primary hover:text-brand-gold-subtle"
        >
          {name}
        </Link>
        <p className="text-xs text-text-secondary">
          ₹{product.price.toLocaleString()} / {weight}
        </p>
      </div>
      <button
        type="button"
        aria-label={`Add ${name} to cart`}
        onClick={() => {
          addToCart(product.id, 1, weight, product.price);
          addToast(`${name} added to cart!`, "success");
        }}
        className="shrink-0 px-3 py-1.5 text-xs font-semibold rounded-full border border-brand-green text-brand-green hover:bg-green-50 cursor-pointer"
      >
        Add
      </button>
    </div>
  );
}
