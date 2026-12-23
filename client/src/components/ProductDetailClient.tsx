"use client";

import { useState, useEffect } from "react";
import { cdnImage } from "@/lib/cdnImage";
import { Link, useNavigate } from "react-router-dom";
import { Product } from "@/data/products";
import { useCart } from "@/context/CartContext";
import { useUserStore } from "@/store/useUserStore";
import { useToastStore } from "@/store/useToastStore";
import { BookOpenText, Check, CookingPot, Heart, ShoppingCart, UtensilsCrossed, X, Zap } from "lucide-react";
import { defaultPackWeight } from "@/lib/productWeight";
import { canDeliver, locationLabel } from "@/lib/deliveryRules";
import { useCustomerLocation } from "@/lib/customerLocation";
import { useFreshNoticeStore } from "@/store/useFreshNoticeStore";
import { AGED_CHEESE_PATH } from "./FreshCheesePopup";
import ProductCard from "./ProductCard";
import ProductImageGallery from "./ProductImageGallery";
import ProductReviewsSection from "./reviews/ProductReviewsSection";

interface ProductDetailClientProps {
  product: Product;
  relatedProducts: Product[];
}

export default function ProductDetailClient({
  product,
  relatedProducts,
}: ProductDetailClientProps) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist, trackProductView } = useUserStore();
  const { addToast } = useToastStore();

  const isBurrata =
    product.id?.toLowerCase().includes("burrata") ||
    product.name?.toLowerCase().includes("burrata");

  const isBocconcini =
    product.id?.toLowerCase().includes("bocconcini") ||
    product.name?.toLowerCase().includes("bocconcini");

  const defaultWeight = defaultPackWeight(product);

  const [quantity, setQuantity] = useState(1);
  const [selectedWeight, setSelectedWeight] = useState(defaultWeight);
  const [activeTab, setActiveTab] = useState("description");
  const [addedToCart, setAddedToCart] = useState(false);
  const [mainImage, setMainImage] = useState(product.image);
  const [isTogglingWishlist, setIsTogglingWishlist] = useState(false);
  const [selectedDish, setSelectedDish] = useState<any>(null);

  const inWishlist = isInWishlist(product.id);

  // Main image first, then the rest, without duplicates
  const galleryImages = Array.from(
    new Set([product.image, ...(product.images || [])].filter(Boolean)),
  );

  // Sync state when product changes (for similar items navigation)
  useEffect(() => {
    setMainImage(product.image);
    setQuantity(1);
    setSelectedWeight(defaultWeight);
    setAddedToCart(false);
    setActiveTab("description");
  }, [product.id, product.image, defaultWeight]);

  // Track product view when component mounts
  useEffect(() => {
    trackProductView(product.id);
  }, [product.id, trackProductView]);

  const weightOptions = isBurrata
    ? [
        { label: "150g", multiplier: 1 },
        { label: "300g", multiplier: 2 },
        { label: "450g", multiplier: 3 },
        { label: "600g", multiplier: 4 },
        { label: "750g", multiplier: 5 },
      ]
    : isBocconcini
    ? [
        { label: "100g", multiplier: 1 },
        { label: "200g", multiplier: 2 },
        { label: "300g", multiplier: 3 },
        { label: "400g", multiplier: 4 },
        { label: "500g", multiplier: 5 },
        { label: "600g", multiplier: 6 },
      ]
    : [
        { label: "200g", multiplier: 1 },
        { label: "400g", multiplier: 2 },
        { label: "600g", multiplier: 3 },
        { label: "800g", multiplier: 4 },
        { label: "1kg", multiplier: 5 },
      ];

  const selectedMultiplier =
    weightOptions.find((w) => w.label === selectedWeight)?.multiplier || 1;

  const selectedPrice = Math.round(product.price * selectedMultiplier);

  const selectedOriginalPrice = product.originalPrice
    ? Math.round(product.originalPrice * selectedMultiplier)
    : undefined;

  // Fresh cheeses only reach some PIN codes; ask before adding one that can't reach this one
  const customerLocation = useCustomerLocation();
  const showFreshNotice = useFreshNoticeStore((s) => s.show);
  const outOfReach = !!customerLocation && !canDeliver(product.id, customerLocation);
  const checkReach = (proceed: () => void) => {
    if (!outOfReach) return proceed();
    showFreshNotice({
      location: customerLocation,
      productName: product.name,
      // A GPS guess may not be where the order is going
      onContinue: customerLocation.source === "gps" ? proceed : undefined,
    });
  };

  const handleAddToCart = () => checkReach(() => {
    addToCart(product.id, quantity, selectedWeight, selectedPrice);
    addToast(`${quantity}x ${product.name} added to cart!`, "success", {
      label: "View Cart",
      href: "/cart",
    });
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  });

  const handleBuyNow = () => checkReach(() => {
    addToCart(product.id, quantity, selectedWeight, selectedPrice);
    addToast(`${quantity}x ${product.name} added to cart!`, "success");
    navigate("/cart");
  });

  const handleWishlistToggle = async () => {
    if (isTogglingWishlist) return;
    setIsTogglingWishlist(true);
    try {
      await toggleWishlist(product.id);
      if (inWishlist) {
        addToast(`${product.name} removed from wishlist`, "info");
      } else {
        addToast(`${product.name} added to wishlist!`, "success", {
          label: "View Wishlist",
          href: "/wishlist",
        });
      }
    } finally {
      setIsTogglingWishlist(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Breadcrumb */}
      <nav className="bg-bg-cream-light py-4">
        <div className="container mx-auto px-4">
          <ol className="flex flex-wrap items-center text-sm text-text-secondary">
            <li>
              <Link to="/" className="hover:text-brand-gold-subtle">
                Home
              </Link>
            </li>
            <li className="mx-2">/</li>
            <li>
              <Link to="/buy-cheese-online" className="hover:text-brand-gold-subtle">
                Shop
              </Link>
            </li>
            <li className="mx-2">/</li>
            <li className="text-text-primary">{product.name}</li>
          </ol>
        </div>
      </nav>

      {/* Product Details */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="relative">
              <ProductImageGallery
                src={mainImage}
                alt={product.name}
                images={galleryImages}
                overlay={
                <button
                  onClick={handleWishlistToggle}
                  className={`absolute top-4 right-4 p-3 rounded-full transition-all duration-300 shadow-lg ${
                    inWishlist
                      ? "bg-red-50 hover:bg-red-100"
                      : "bg-white/90 hover:bg-white"
                  } ${isTogglingWishlist ? "opacity-50" : ""}`}
                  disabled={isTogglingWishlist}
                >
                  <Heart
                    size={24}
                    className={`transition-all duration-300 ${
                      inWishlist
                        ? "fill-red-500 text-red-500"
                        : "fill-transparent text-gray-600 hover:text-red-400"
                    }`}
                  />
                </button>
                }
              />
              {/* Thumbnails */}
              {product.images && product.images.length > 0 && (
                <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
                  {product.images.map((img, i) => (
                    <div
                      key={i}
                      onClick={() => setMainImage(img)}
                      className={`w-20 h-20 flex-shrink-0 rounded-md border-2 transition-all cursor-pointer overflow-hidden relative ${
                        mainImage === img
                          ? "border-brand-gold-subtle"
                          : "border-transparent hover:border-gray-300"
                      }`}
                    >
                      <img
                        src={cdnImage(img, 200)}
                        alt={`${product.name} view ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Product Info */}
            <div>
              <h1
                className="text-3xl md:text-4xl font-bold mb-4"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {product.name}
              </h1>

              {/* Rating */}
              <a
                href="#customer-reviews"
                className="inline-flex items-center gap-2 mb-4 group cursor-pointer"
              >
                <div className="flex text-[#C9A961]">
                  {[...Array(5)].map((_, i) => (
                    <svg
                      key={i}
                      className={`w-5 h-5 ${i < Math.round(product.rating || 5) ? "fill-current" : "fill-gray-300"}`}
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <span className="text-sm text-text-secondary group-hover:text-brand-green group-hover:underline">
                  ({product.reviewCount || 0} reviews)
                </span>
              </a>

              {/* Price */}
              <div className="flex items-baseline gap-3 mb-6">
                <span className="text-4xl font-bold text-brand-green">
                  ₹{selectedPrice.toLocaleString()}
                </span>
                {selectedOriginalPrice && (
                  <span className="text-lg text-text-secondary line-through">
                    ₹{selectedOriginalPrice.toLocaleString()}
                  </span>
                )}
              </div>

              {/* Product Info Block */}
              <div className="space-y-6 mb-8 border-t border-gray-100">
                {product.pairings && (
                  <div>
                    <p className="text-sm font-medium text-gray-900  mt-6 mb-2 flex gap-2">
                      <CookingPot size={18} /> <span>Best Pairings</span>
                    </p>
                    <p className="text-text-secondary ms-7 leading-relaxed text-sm">
                      {product.pairings}
                    </p>
                  </div>
                )}

                {/* {product.ingredients && product.ingredients.length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-2">
                      Key Ingredients
                    </h3>
                    <p className="text-text-secondary leading-relaxed text-sm">
                      {product.ingredients.join(", ")}
                    </p>
                  </div>
                )} */}

                {product.tastingNotes?.texture && (
                  <div>
                    <p className="text-sm font-medium text-gray-900  mb-2 flex gap-2">
                      <UtensilsCrossed size={18} /> <span>Texture</span>
                    </p>
                    <p className="text-text-secondary ms-7 leading-relaxed text-sm">
                      {product.tastingNotes.texture}
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-sm font-medium text-gray-900  mb-2 flex gap-2">
                    <BookOpenText size={18} /> <span>Description</span>
                  </p>
                  <p className="text-text-secondary ms-7 leading-relaxed text-sm">
                    {product.description}
                  </p>
                </div>
              </div>

              {/* Weight Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Size:</label>
                <div className="flex flex-wrap gap-2">
                  {weightOptions.map((option) => (
                    <button
                      key={option.label}
                      onClick={() => setSelectedWeight(option.label)}
                      className={`px-5 py-2 border-2 text-sm font-semibold transition-all ${
                        selectedWeight === option.label
                          ? "border-brand-green bg-brand-green text-white"
                          : "border-brand-green bg-white text-brand-green hover:bg-bg-cream-light"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">
                  Quantity:
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-10 border border-gray-300 bg-white flex items-center justify-center hover:border-brand-gold hover:bg-bg-cream-light text-xl transition-colors"
                  >
                    −
                  </button>
                  <span className="w-12 text-center text-lg font-medium">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-10 h-10 border border-gray-300 bg-white flex items-center justify-center hover:border-brand-gold hover:bg-bg-cream-light text-xl transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Add to Cart & Buy Now Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <button
                  onClick={handleAddToCart}
                  className={`flex-1 btn ${
                    addedToCart
                      ? "!border-2 !border-brand-green bg-brand-green text-white"
                      : "!border-2 !border-brand-green bg-white text-brand-green hover:bg-brand-green hover:text-white"
                  } text-base md:text-lg py-3.5 px-6 font-semibold rounded-lg transition-all duration-300 flex items-center justify-center gap-2 shadow-sm`}
                >
                  {addedToCart ? (
                    <>
                      <Check size={20} />
                      Added to Cart!
                    </>
                  ) : (
                    <>
                      <ShoppingCart size={20} />
                      Add to Cart
                    </>
                  )}
                </button>
                <button
                  onClick={handleBuyNow}
                  className="flex-1 btn bg-brand-gold hover:bg-brand-gold-subtle text-gray-900 border-2 border-brand-gold hover:border-brand-gold-subtle text-base md:text-lg py-3.5 px-6 font-semibold rounded-lg transition-all duration-300 flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:-translate-y-0.5"
                >
                  <Zap size={20} className="fill-current" />
                  Buy Now
                </button>
              </div>

              {outOfReach && (
                <p className="-mt-4 mb-8 flex items-center gap-2 rounded-2xl bg-bg-cream-light px-4 py-3 text-sm text-text-secondary">
                  <img src="/emoji-3d/truck.webp" alt="" className="h-7 w-7 shrink-0" />
                  <span>
                    Not delivered to {locationLabel(customerLocation)} yet.{" "}
                    <Link to={AGED_CHEESE_PATH} className="font-semibold text-brand-green hover:underline">
                      See aged cheeses
                    </Link>
                  </span>
                </p>
              )}

              {/* Trust Badges */}
              {/* <div className="flex flex-wrap gap-4 text-sm text-text-secondary">
                <div className="flex items-center gap-2">
                  <svg
                    className="w-5 h-5 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  Free shipping over ₹1,500
                </div>
                <div className="flex items-center gap-2">
                  <svg
                    className="w-5 h-5 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  100% satisfaction guarantee
                </div>
              </div> */}
            </div>
          </div>
        </div>
      </section>

      {/* Tabs Section */}
      {/* <section className="py-12 bg-bg-cream-light">
        <div className="container mx-auto px-4">
         
          <div className="flex flex-wrap border-b border-gray-300 mb-8">
            {["description", "tasting", "pairings"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 font-medium capitalize transition-colors ${
                  activeTab === tab
                    ? "border-b-2 border-brand-gold-subtle text-text-primary"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {tab === "tasting" ? "Tasting Notes" : tab}
              </button>
            ))}
          </div>

          <div className="max-w-3xl">
            {activeTab === "description" && (
              <div className="prose prose-lg">
                <p className="text-text-secondary leading-relaxed mb-4">
                  {product.description}
                </p>
                {product.ingredients && (
                  <>
                    <h3
                      className="text-lg font-semibold mt-6 mb-2"
                      style={{ fontFamily: "var(--font-heading)" }}
                    >
                      Ingredients
                    </h3>
                    <p className="text-text-secondary">
                      {product.ingredients.join(", ")}
                    </p>
                  </>
                )}
              </div>
            )}

            {activeTab === "tasting" && product.tastingNotes && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {Object.entries(product.tastingNotes).map(([key, value]) => (
                  <div key={key} className="bg-white p-4 rounded-lg">
                    <h4 className="font-semibold capitalize mb-2 text-brand-green">
                      {key}
                    </h4>
                    <p className="text-text-secondary text-sm">{value}</p>
                  </div>
                ))}
              </div>
            )}

                <p className="text-text-secondary leading-relaxed">
                  {product.pairings}
                </p>
          </div>
        </div>
      </section> */}

      {/* Related Products */}
      <section className="py-14 bg-bg-cream-light">
        <div className="container mx-auto px-4">
          <h2
            className="text-2xl md:text-3xl mb-8"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            You May Also Like
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {relatedProducts.map((product) => (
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
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="container mx-auto px-4">
          <h2
            className="text-2xl md:text-3xl mb-8 font-bold text-gray-800"
            style={{ fontFamily: "var(--font-heading)" }}
          >
           Best Pairing Recipes
          </h2>
          {product.bestPairingDishes && product.bestPairingDishes.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {product.bestPairingDishes.map((dish: any, i: number) => (
                <div 
                  key={i} 
                  onClick={() => setSelectedDish(dish)}
                  className="soft-card soft-card-hover overflow-hidden group cursor-pointer"
                >
                  <div className="aspect-[16/10] overflow-hidden relative">
                    <img 
                      src={dish.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=600"} 
                      alt={dish.dishName}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="bg-white/90 text-black px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest">View Recipe</span>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="flex items-center gap-2 mb-2 text-brand-gold-subtle text-[10px] font-bold uppercase">
                      <UtensilsCrossed size={12} /> {dish.originCountry || "Artisan Suggestion"}
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-brand-green transition-colors">
                      {dish.dishName}
                    </h3>
                    <p className="text-sm text-text-secondary line-clamp-2">
                      {dish.shortDescription}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-text-secondary italic">Stay tuned! We're curating the best pairings for this cheese.</p>
          )}
        </div>
      </section>

      {/* Product Reviews & Ratings (Amazon / Flipkart style) */}
      <ProductReviewsSection product={product} />

      {/* Recipe Details Modal */}
      {selectedDish && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col md:flex-row relative animate-in zoom-in-95 duration-500">
            <button 
              onClick={() => setSelectedDish(null)}
              className="absolute top-4 right-4 z-10 p-2 bg-gray-600 hover:bg-gray-400 text-black md:text-white rounded-full backdrop-blur-md transition-colors"
            >
              <X size={24} />
            </button>
            
            <div className="md:w-5/12 h-64 md:h-auto">
              <img src={selectedDish.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=800"} alt={selectedDish.dishName} className="w-full h-full object-cover" />
            </div>
            
            <div className="md:w-7/12 p-8 overflow-y-auto">
              <div className="flex items-center gap-3 mb-4">
                <span className="px-3 py-1 bg-brand-green/10 text-brand-green text-[10px] font-bold uppercase tracking-widest rounded-full">
                  {selectedDish.difficultyLevel}
                </span>
                <span className="text-xs text-text-secondary flex items-center gap-1">
                   {selectedDish.prepTime}
                </span>
              </div>
              
              <h2 className="text-3xl font-bold text-gray-900 mb-2" style={{ fontFamily: "var(--font-heading)" }}>{selectedDish.dishName}</h2>
              <p className="text-sm text-text-secondary mb-6 leading-relaxed">{selectedDish.whyItPairsWell}</p>
              
              <div className="grid grid-cols-1 gap-8">
                <div>
                  <h3 className="text-sm font-bold text-gray-800 uppercase tracking-widest mb-3 border-b border-gray-100 pb-2">Ingredients</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedDish.ingredients.map((ing: string, i: number) => (
                      <li key={i} className="text-sm text-text-secondary flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-brand-gold-subtle rounded-full" /> {ing}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div>
                  <h3 className="text-sm font-bold text-gray-800 uppercase tracking-widest mb-3 border-b border-gray-100 pb-2">Cooking Process</h3>
                  <div className="space-y-4">
                    {selectedDish.steps.map((step: string, i: number) => (
                      <div key={i} className="flex gap-4">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-brand-green text-white text-[10px] font-bold flex items-center justify-center">{i + 1}</span>
                        <p className="text-sm text-text-secondary leading-relaxed">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
