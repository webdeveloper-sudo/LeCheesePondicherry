import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useCart } from "@/context/CartContext";
import { useUserStore } from "@/store/useUserStore";
import { canDeliver } from "@/lib/deliveryRules";
import { SHOP_PATH } from "@/seo/seoConfig";
import LoaderComponent from "./Loader";
import QuickAddCard from "./QuickAddCard";

const packs = [
  { src: "/bg-removed/baby-swiss-package.webp", className: "left-0 top-10 w-32 md:w-40", tilt: -14, delay: 0.15 },
  { src: "/bg-removed/pondy-orange-package.webp", className: "right-0 top-10 w-32 md:w-40", tilt: 14, delay: 0.3 },
  { src: "/bg-removed/burrata-package.webp", className: "left-1/2 -ml-16 md:-ml-20 top-0 w-32 md:w-40", tilt: 0, delay: 0 },
];

/** Shown on the cart and checkout pages when there is nothing to order. */
export default function EmptyCart() {
  const { allProducts, deliveryAddress, cartLoading } = useCart();
  const { wishlistCount } = useUserStore();
  const reduceMotion = useReducedMotion();

  // The account's cart is still on its way, so it may not be empty
  if (cartLoading) {
    return (
      <div className="min-h-screen bg-bg-cream-light pt-20" role="status" aria-label="Loading your cart">
        <LoaderComponent />
      </div>
    );
  }

  const available = allProducts.filter(
    (p) =>
      p.inStock !== false &&
      p.category !== "subscriptions" &&
      (!deliveryAddress || canDeliver(p.id, deliveryAddress)),
  );
  const picks = [
    ...available.filter((p) => p.featured),
    ...available.filter((p) => !p.featured),
  ].slice(0, 3);

  return (
    <div className="min-h-screen bg-bg-cream-light py-12 md:py-16">
      <div className="container mx-auto px-4 max-w-5xl text-center">
        {/* Cheese packs dropping into a cart */}
        <div aria-hidden="true" className="relative mx-auto w-[19rem] h-72 md:w-[26rem] md:h-[21rem]">
          <div className="absolute inset-x-6 bottom-0 top-6 md:inset-x-10 rounded-full bg-gradient-to-b from-brand-gold/50 to-bg-cream" />
          {packs.map((pack) => (
            <motion.div
              key={pack.src}
              className={`absolute ${pack.className}`}
              initial={reduceMotion ? false : { opacity: 0, y: -60, rotate: 0 }}
              animate={{ opacity: 1, y: 0, rotate: pack.tilt }}
              transition={{ type: "spring", stiffness: 120, damping: 13, delay: pack.delay }}
            >
              <motion.img
                src={pack.src}
                alt=""
                className="w-full drop-shadow-xl"
                animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 + pack.delay * 3 }}
              />
            </motion.div>
          ))}
          <img
            src="/emoji-3d/cart.webp"
            alt=""
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-40 md:w-48 drop-shadow-2xl"
          />
        </div>

        <h1
          className="mt-8 text-3xl md:text-5xl font-bold text-text-primary"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          Your cart is craving cheese
        </h1>
        <p className="mt-3 text-text-secondary">It's empty for now. Let's fix that!</p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to={SHOP_PATH} className="btn btn-primary">
            Shop Cheeses
          </Link>
          {wishlistCount > 0 && (
            <Link
              to="/wishlist"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white font-semibold text-text-primary shadow-sm hover:shadow-md transition-shadow"
            >
              <img src="/emoji-3d/heart.webp" alt="" className="w-5 h-5" />
              View Wishlist ({wishlistCount})
            </Link>
          )}
        </div>

        {picks.length > 0 && (
          <section className="mt-14">
            <h2 className="flex items-center justify-center gap-2 text-xl font-semibold text-text-primary mb-5">
              <img src="/emoji-3d/cheese.webp" alt="" className="w-8 h-8" />
              Start with one of these
            </h2>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {picks.map((product) => (
                <li key={product.id}>
                  <QuickAddCard product={product} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
