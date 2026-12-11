"use client";

import { useUserStore } from "@/store/useUserStore";
import { useCart } from "@/context/CartContext";
import { products as staticProducts, Product } from "@/data/products";
import ProductCard from "./ProductCard";
import { FETCH_MODE, API_BASE_URL } from "@/config";
import { registerProductUrlSlugs } from "@/seo/seoConfig";
import axios from "axios";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Icon3D from "./ui/Icon3D";

import { MotionContainer } from "./ui/MotionPrimitives";

interface YourPicksProps {
  title?: string;
  showAllRows?: boolean;
}

// Kept outside the component so its cards don't remount and replay their animation on every render
const Section = ({
  title,
  icon,
  items,
  emptyText,
  linkTo,
  linkText,
}: any) => (
  <div className="mb-12">
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-3">
        <Icon3D name={icon} className="w-9 h-9" />
        <h2 className="text-2xl font-bold text-[#1A1A1A] font-heading">
          {title}
        </h2>
      </div>
      {items.length > 0 && linkTo && (
        <Link
          to={linkTo}
          className="text-brand-green font-semibold hover:underline text-sm whitespace-nowrap"
        >
          {linkText}
        </Link>
      )}
    </div>

    {items.length > 0 ? (
      <MotionContainer
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6"
        stagger
      >
        {items.map((product: any) => (
          <ProductCard
            key={product.id}
            id={product.id}
            name={product.name}
            description={product.shortDescription}
            price={product.price}
            originalPrice={product.originalPrice}
            image={product.image}
            rating={product.rating}
            reviewCount={product.reviewCount}
          />
        ))}
      </MotionContainer>
    ) : (
      <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200">
        <p className="text-gray-400">{emptyText}</p>
        {linkTo && (
          <Link
            to={linkTo}
            className="inline-block mt-4 btn btn-secondary py-2 px-6 text-sm"
          >
            {linkText}
          </Link>
        )}
      </div>
    )}
  </div>
);

export default function YourPicks({
  title,
  showAllRows = true,
}: YourPicksProps) {
  const { preferences, wishlistIds = [] } = useUserStore();
  const { items: cartItems } = useCart();

  const [allProducts, setAllProducts] = useState<Product[]>(
    FETCH_MODE === "static" ? staticProducts : [],
  );
  const [loading, setLoading] = useState(FETCH_MODE === "dynamic");

  useEffect(() => {
    if (FETCH_MODE !== "dynamic") return;

    const fetchAllProducts = async () => {
      try {
        const response = await axios.get(
          `${API_BASE_URL}/api/products`,
        );
        if (response.data) {
          const fetchedData = response.data.data || response.data;
          registerProductUrlSlugs(Array.isArray(fetchedData) ? fetchedData : []);
          const mappedProducts = fetchedData.map((p: any) => {
            let hash = 0;
            const id = p._id || "";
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
        }
      } catch (error) {
        console.error("YourPicks: Failed to fetch products, falling back to static:", error);
        setAllProducts(staticProducts);
      } finally {
        setLoading(false);
      }
    };
    fetchAllProducts();
  }, []);

  // 1. Top Picks based on preferences
  const recommendedProducts = (preferences || [])
    .map((pref: any) =>
      allProducts.find((p) => p.id === (pref.productId || pref.id || pref)),
    )
    .filter(Boolean)
    .slice(0, 4);

  // 2. From Your Cart
  const cartProducts = cartItems
    .map((item) => allProducts.find((p) => p.id === item.productId))
    .filter(Boolean)
    .slice(0, 4);

  // 3. Your Wishlist
  const wishlistProducts = wishlistIds
    .map((id) => allProducts.find((p) => p.id === id))
    .filter(Boolean)
    .slice(0, 4);

  // The same cheese can be in both lists
  const combinedProducts = [...new Set([...cartProducts, ...wishlistProducts])];

  return (
    <section className="py-12 ">
      <div className="container mx-auto px-4">
        {title && (
          <h1 className="text-3xl font-bold mb-10 text-center font-heading">
            {title}
          </h1>
        )}

        {/* Row 1: Top Picks */}
       {
        recommendedProducts.length > 3 && (
          <Section
          title="Top Picks for You"
          icon="cheese"
          items={recommendedProducts}
          emptyText={FETCH_MODE === "dynamic" ? "Update your preferences by browsing products to see personalized matches." : "Browse products in static mode to see your top picks."}
          linkTo="/buy-cheese-online"
          linkText="Explore Shop"
        />
        )
       }

        {showAllRows && (
          <>
            {/* Row 2: From Your Cart */}
            {cartProducts.length > 3 && (
              <Section
                title="From Your Cart"
                icon="cart"
                items={cartProducts}
                emptyText="Your cart is waiting for some delicious cheese."
                linkTo="/cart"
                linkText="View Full Cart"
              />
            )}

            {/* Row 3: Your Wishlist */}
            {wishlistProducts.length > 3 && (
              <Section
                title="Your Wishlist"
                icon="heart"
                items={wishlistProducts}
                emptyText="Save your favorites here for later."
                linkTo="/wishlist"
                linkText="View Wishlist"
              />
            )}
            {/* combined one from wish list and cart list */}
            {combinedProducts.length > 0 &&
              cartProducts.length <= 3 &&
              wishlistProducts.length <= 3 && (
                <Section
                  title="In Your Cart and Wishlist"
                  icon="heart"
                  items={combinedProducts}
                  emptyText="Save your favorites here for later."
                  linkTo="/cart"
                  linkText="View Full Cart"
                />
              )}
          </>
        )}
      </div>
    </section>
  );
}
