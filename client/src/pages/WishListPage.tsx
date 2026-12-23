"use client";

import { useEffect, useState } from "react";
import { cdnImage } from "@/lib/cdnImage";
import { Link } from "react-router-dom";
import { useUserStore } from "@/store/useUserStore";
import { wishlistAPI } from "@/lib/api";
import { products as staticProducts, Product } from "@/data/products";
import { ShoppingCart, Trash2 } from "lucide-react";
import EmptyState from "@/components/ui/EmptyState";
import Icon3D from "@/components/ui/Icon3D";
import PageHeading from "@/components/ui/PageHeading";
import { useCart } from "@/context/CartContext";
import { canDeliver } from "@/lib/deliveryRules";
import { FETCH_MODE, API_BASE_URL } from "@/config";
import axios from "axios";
import { MotionContainer } from "@/components/ui/MotionPrimitives";
import { motion } from "framer-motion";
import { fadeUp } from "@/animations/variants";
import { productDisplayName, productPath, registerProductUrlSlugs } from "@/seo/seoConfig";

interface WishlistItem {
  productId: string;
  addedAt: string;
}

export default function WishlistPage() {
  const { isAuthenticated, wishlistIds, toggleWishlist, fetchWishlist } =
    useUserStore();
  const { addToCart, deliveryAddress } = useCart();
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [movingToCart, setMovingToCart] = useState<string | null>(null);

  // 1. Initial Load & Auth Change: Fetch from API
  useEffect(() => {
    const initialFetch = async () => {
      if (isAuthenticated()) {
        await fetchWishlist();
      }
    };
    initialFetch();
  }, [isAuthenticated, fetchWishlist]);

  // 2. Fetch Products Data & Handle List Changes
  useEffect(() => {
    const loadProductsAndSync = async () => {
      // If we're already loading or have no IDs, we might still want to clear if needed
      // but let's just focus on the core logic.
      try {
        let productsToUse: Product[] = [];
        if (FETCH_MODE === "static") {
          productsToUse = staticProducts;
        } else {
          // If we are in dynamic mode, we fetch products if we haven't already
          // Note: In a larger app, this would be in a context or global state
          const response = await axios.get(
            `${API_BASE_URL}/api/products`,
          );
          if (response.data) {
            const fetchedData = response.data.data || response.data;
            registerProductUrlSlugs(Array.isArray(fetchedData) ? fetchedData : []);
            productsToUse = fetchedData.map((p: any) => {
              let hash = 0;
              const id = p.slug || p._id || "";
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
          }
        }

        const wishlistProductsList = productsToUse.filter((p) =>
          wishlistIds.includes(p.id) || (p.slug && wishlistIds.includes(p.slug)) || (p._id && wishlistIds.includes(p._id))
        );
        setWishlistProducts(wishlistProductsList);
      } catch (err) {
        console.error("Wishlist: Failed to load products, falling back to static:", err);
        const wishlistProductsList = staticProducts.filter((p) =>
          wishlistIds.includes(p.id),
        );
        setWishlistProducts(wishlistProductsList);
      } finally {
        setLoading(false);
      }
    };

    loadProductsAndSync();
  }, [wishlistIds]); // Only re-filter when ids change, don't call fetchWishlist() here!

  const handleRemoveFromWishlist = async (productId: string) => {
    await toggleWishlist(productId);
  };

  const handleMoveToCart = async (productId: string) => {
    setMovingToCart(productId);
    try {
      // Add to cart using product base weight
      const product = wishlistProducts.find((p) => p.id === productId);
      addToCart(productId, 1, product?.weight || "200g", product?.price || 0);

      // Remove from wishlist immediately (for both guest & auth users)
      await toggleWishlist(productId);
    } finally {
      setMovingToCart(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-cream-light flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-green mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your wishlist...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-cream-light">
      <div className="container mx-auto px-4 py-10 md:py-14">
        {wishlistProducts.length > 0 && (
          <PageHeading
            icon="heart"
            title="My Wishlist"
            subtitle={`${wishlistProducts.length} ${wishlistProducts.length === 1 ? "cheese" : "cheeses"} saved`}
          />
        )}

        {wishlistProducts.length === 0 ? (
          <EmptyState
            as="h1"
            icon="heart"
            title="Your wishlist is empty"
            text="Tap the heart on any cheese you like to save it here."
          >
            <Link to="/buy-cheese-online" className="btn btn-primary">
              Explore Shop
            </Link>
          </EmptyState>
        ) : (
          // Wishlist Grid
          <MotionContainer
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            stagger
          >
            {wishlistProducts.map((product) => (
              <motion.div
                key={product.id}
                variants={fadeUp}
                className="product-card flex flex-col"
              >
                {/* Product Image */}
                <Link
                  to={productPath(product.id)}
                  className="block relative aspect-square bg-bg-cream-light overflow-hidden group"
                >
                  <img
                    src={cdnImage(product.image, 600)}
                    alt={productDisplayName(product.id, product.name)}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </Link>

                {/* Product Info */}
                <div className="p-4 flex flex-col flex-1">
                  <Link to={productPath(product.id)}>
                    <h3
                      className="text-lg font-medium text-text-primary mb-1 hover:text-brand-gold-subtle transition-colors"
                      style={{ fontFamily: "var(--font-heading)" }}
                    >
                      {productDisplayName(product.id, product.name)}
                    </h3>
                  </Link>

                  <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                    {product.shortDescription}
                  </p>

                  {deliveryAddress && !canDeliver(product.id, deliveryAddress) && (
                    <p className="mb-3 flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                      <Icon3D name="truck" className="w-5 h-5" />
                      Not delivered to {deliveryAddress.city || "your area"} yet
                    </p>
                  )}

                  {/* Price */}
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-lg font-semibold text-brand-green">
                      ₹{product.price.toLocaleString()}
                    </span>
                    {product.originalPrice && (
                      <span className="text-sm text-gray-500 line-through">
                        ₹{product.originalPrice.toLocaleString()}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-auto flex gap-2">
                    <button
                      onClick={() => handleMoveToCart(product.id)}
                      disabled={movingToCart === product.id}
                      className="flex-1 inline-flex items-center justify-center gap-2 bg-brand-gold hover:bg-brand-gold-subtle text-[#1A1A1A] font-semibold text-xs py-2.5 rounded-full transition-all duration-300 disabled:opacity-50 hover:-translate-y-0.5"
                    >
                      {movingToCart === product.id ? (
                        "Adding..."
                      ) : (
                        <>
                          <ShoppingCart size={18} />
                          Add to Cart
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleRemoveFromWishlist(product.id)}
                      className="p-2.5 border border-bg-cream text-gray-500 hover:border-red-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                      title="Remove from wishlist"
                      aria-label={`Remove ${productDisplayName(product.id, product.name)} from wishlist`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </MotionContainer>
        )}
      </div>
    </div>
  );
}
