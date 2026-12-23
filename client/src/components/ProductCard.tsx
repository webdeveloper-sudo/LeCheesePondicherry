import { Link } from "react-router-dom";
import { useState } from "react";
import { Heart } from "lucide-react";
import { useUserStore } from "@/store/useUserStore";

import { motion } from "framer-motion";
import { fadeUp } from "@/animations/variants";
import { useToastStore } from "@/store/useToastStore";
import { trackSelectItem } from "@/lib/gtm";
import { cdnImage } from "@/lib/cdnImage";
import { productDisplayName, productPath } from "@/seo/seoConfig";

interface ProductCardProps {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  image: string;
  rating?: number;
  reviewCount?: number;
}

export default function ProductCard({
  id,
  name: rawName,
  description,
  price,
  originalPrice,
  image,
  rating = 4.5,
  reviewCount = 0,
}: ProductCardProps) {
  const name = productDisplayName(id, rawName);
  const { isInWishlist, toggleWishlist, trackProductView } = useUserStore();
  const { addToast } = useToastStore();
  const [isToggling, setIsToggling] = useState(false);
  const inWishlist = isInWishlist(id);

  const handleWishlistToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isToggling) return;

    setIsToggling(true);
    try {
      await toggleWishlist(id);
      if (inWishlist) {
        addToast(`${name} removed from wishlist`, "info");
      } else {
        addToast(`${name} added to wishlist!`, "success", {
          label: "View Wishlist",
          href: "/wishlist",
        });
      }
    } finally {
      setIsToggling(false);
    }
  };

  const handleProductClick = () => {
    // Track this product view for preferences
    trackProductView(id);
    trackSelectItem({
      item_id: id,
      item_name: name,
      price: Number(price),
    });
  };

  return (
    <motion.div
      className="product-card group flex flex-col h-full relative"
      variants={fadeUp}
      whileHover={{ y: -5, transition: { duration: 0.2 } }}
    >
      {/* Wishlist Heart Button */}
      <button
        onClick={handleWishlistToggle}
        className={`absolute top-3 right-3 z-20 p-2 rounded-full transition-all duration-300 ${
          inWishlist
            ? "bg-red-50 hover:bg-red-100"
            : "bg-white/80 hover:bg-white shadow-md"
        } ${isToggling ? "opacity-50" : ""}`}
        disabled={isToggling}
        aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
      >
        <Heart
          size={20}
          className={`transition-all duration-300 ${
            inWishlist
              ? "fill-red-500 text-red-500"
              : "fill-transparent text-gray-500 hover:text-red-400"
          }`}
        />
      </button>

      {/* Image Container */}
      <Link
        to={productPath(id)}
        className="block relative aspect-square overflow-hidden bg-bg-cream-light"
        onClick={handleProductClick}
      >
        <img
          src={cdnImage(image, 600)}
          alt={name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
        />
        {/* Quick View Overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-brand-green/15 transition-colors duration-300 flex items-center justify-center">
          <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-brand-gold text-[#1A1A1A] px-5 py-2 rounded-full text-xs font-semibold shadow-lg">
            Quick View
          </span>
        </div>
      </Link>

      {/* Content */}
      <div className="p-3 sm:p-4 flex flex-col flex-grow">
        {/* Product Name */}
        <Link to={productPath(id)} onClick={handleProductClick}>
          <h3
            className="text-lg font-medium text-text-primary mb-1 hover:text-brand-gold-subtle transition-colors"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            {name}
          </h3>
        </Link>

        {/* Description */}
        <p className="md:text-sm text-[12px] text-text-secondary mb-2 line-clamp-2">
          {description}
        </p>

        {/* Rating */}
        {rating > 0 && (
          <div className="flex items-center gap-1 mb-2">
            <div className="flex text-brand-gold">
              {[...Array(5)].map((_, i) => (
                <svg
                  key={i}
                  className={`w-4 h-4 ${i < Math.round(rating) ? "fill-current" : "fill-gray-300"}`}
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            {reviewCount > 0 && (
              <span className="text-xs text-text-secondary">({reviewCount})</span>
            )}
          </div>
        )}

        {/* Price */}
        <div className="flex items-center gap-2 mb-3">
          <span className="md:text-lg text-[15px] font-semibold text-brand-green">
            ₹{price.toLocaleString()}
          </span>
          {originalPrice && (
            <span className="md:text-sm text-[13px] text-text-secondary line-through">
              ₹{originalPrice.toLocaleString()}
            </span>
          )}
        </div>

        {/* View Details Button */}
        <Link
          to={productPath(id)}
          className="group/btn mt-auto inline-flex items-center justify-center gap-2 w-full bg-brand-gold hover:bg-brand-gold-subtle text-[#1A1A1A] font-semibold text-xs md:text-sm py-2.5 rounded-full transition-all duration-300 shadow hover:-translate-y-0.5"
          onClick={handleProductClick}
        >
          View Details
          <svg className="w-3.5 h-3.5 transition-transform group-hover/btn:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </Link>
      </div>
    </motion.div>
  );
}
