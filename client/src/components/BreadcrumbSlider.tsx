import React, { useState, useEffect, useCallback, useRef } from "react";
import Breadcrumbs from "./Breadcrumbs";
import { ChevronLeft, ChevronRight } from "lucide-react";
import heroCheeseBoard from "@/assets/images/hero-cheese-board.webp";
import ResponsiveBannerImage, { bannerAspectClass } from "./ResponsiveBannerImage";

const SWIPE_THRESHOLD = 40; // px of horizontal movement before a swipe changes slide

export interface CarouselSlide {
  image: string; // Large screen image
  tabletImage?: string;
  mobileImage?: string;
  title?: string;
  subtitle?: string;
}

const DEFAULT_SLIDES: CarouselSlide[] = [
  {
    image: heroCheeseBoard,
    title: "Handcrafted Artisan Cheeses",
    subtitle: "Made in Pondicherry with Pure Cow Milk & Traditional French Cultures",
  },
  {
    image: "https://images.unsplash.com/photo-1452195100486-9cc805987862?auto=format&fit=crop&q=80&w=1600",
    title: "Aged to Perfection",
    subtitle: "Explore our collection of slow-aged Baby Swiss, Daddy Swiss & Grana Chéry",
  },
  {
    image: "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?auto=format&fit=crop&q=80&w=1600",
    title: "Fresh & Delicate Cheeses",
    subtitle: "Creamy Burrata, Bocconcini & Pure Mozzarella Crafted Daily",
  },
  {
    image: "https://images.unsplash.com/photo-1552767059-ce182ead6c1b?auto=format&fit=crop&q=80&w=1600",
    title: "Gourmet Pairings & Recipes",
    subtitle: "Elevate your dining experience with authentic artisanal European flavors",
  },
];

interface BreadcrumbSliderProps {
  slides?: CarouselSlide[] | string[];
  images?: string[];
  title?: string;
  autoPlayInterval?: number;
  showTitle?: boolean;
}

const BreadcrumbSlider: React.FC<BreadcrumbSliderProps> = ({
  slides: rawSlides,
  images: propImages,
  title,
  autoPlayInterval = 5000,
  showTitle = true,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Normalize slides
  let normalizedSlides: CarouselSlide[] = DEFAULT_SLIDES;

  if (propImages && propImages.length > 0) {
    normalizedSlides = propImages.map((img) => ({ image: img }));
  } else if (rawSlides && rawSlides.length > 0) {
    normalizedSlides = rawSlides.map((item) =>
      typeof item === "string" ? { image: item } : item
    );
  }

  const slides = normalizedSlides;
  const hasTitle = Boolean(title && title.trim().length > 0);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const interval = setInterval(nextSlide, autoPlayInterval);
    return () => clearInterval(interval);
  }, [isPaused, nextSlide, autoPlayInterval, slides.length, currentIndex]);

  // Touch swipe (used on mobile, where the arrow buttons are hidden)
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
    setIsPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    setIsPaused(false);
    if (!start || slides.length <= 1) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    // Only treat clearly horizontal gestures as swipes so vertical scrolling still works
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0) nextSlide();
    else prevSlide();
  };

  return (
    <>
    <section
      className={`w-full ${bannerAspectClass()} relative overflow-hidden select-none bg-black touch-pan-y`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        touchStart.current = null;
        setIsPaused(false);
      }}
    >
      {/* Slides (Crossfade Transition) */}
      {slides.map((slide, index) => {
        const currentTitle = slide.title?.trim() || (title?.trim() || "");
        const slideHasTitle = Boolean(currentTitle.length > 0);

        return (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              index === currentIndex ? "opacity-100 z-0" : "opacity-0 pointer-events-none"
            }`}
          >
            <ResponsiveBannerImage
              image={slide.image}
              mobileImage={slide.mobileImage}
              alt={currentTitle}
              loading={index === 0 ? "eager" : "lazy"}
            />

            {/* Black/35 overlay with slight gradient when title is applied, nothing over plain artwork */}
            {slideHasTitle ? (
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to bottom, rgba(0,0,0,0.40) 0%, rgba(0,0,0,0.35) 50%, rgba(0,0,0,0.50) 100%)",
                }}
              />
            ) : null}

            {/* Title in Center if applied */}
            {slideHasTitle && showTitle && index === currentIndex && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 z-10 animate-in fade-in zoom-in-95 duration-500">
                <h1
                  className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white drop-shadow-md mb-2"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  {currentTitle}
                </h1>
                {slide.subtitle && (
                  <p className="text-white/90 text-xs sm:text-sm md:text-base max-w-xl drop-shadow">
                    {slide.subtitle}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Left Navigation Arrow Button with White Shade BG */}
      {slides.length > 1 && (
        <button
          onClick={prevSlide}
          aria-label="Previous slide"
          className="
            absolute left-6 top-1/2 -translate-y-1/2 z-20 hidden md:flex
            w-12 h-12 rounded-full
            bg-white/80 hover:bg-white text-gray-900
            shadow-lg backdrop-blur-xs
            items-center justify-center
            transition-all duration-300 hover:scale-110 active:scale-95
            focus:outline-none focus:ring-2 focus:ring-white/50
          "
        >
          <ChevronLeft size={22} className="text-gray-900 -ml-0.5" />
        </button>
      )}

      {/* Right Navigation Arrow Button with White Shade BG */}
      {slides.length > 1 && (
        <button
          onClick={nextSlide}
          aria-label="Next slide"
          className="
            absolute right-6 top-1/2 -translate-y-1/2 z-20 hidden md:flex
            w-12 h-12 rounded-full
            bg-white/80 hover:bg-white text-gray-900
            shadow-lg backdrop-blur-xs
            items-center justify-center
            transition-all duration-300 hover:scale-110 active:scale-95
            focus:outline-none focus:ring-2 focus:ring-white/50
          "
        >
          <ChevronRight size={22} className="text-gray-900 -mr-0.5" />
        </button>
      )}

      {/* Bottom Dot Indicators */}
      {slides.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/20 backdrop-blur-xs px-3 py-1.5 rounded-full">
          {slides.map((_, dotIndex) => (
            <button
              key={dotIndex}
              onClick={() => setCurrentIndex(dotIndex)}
              aria-label={`Go to slide ${dotIndex + 1}`}
              className={`transition-all duration-300 rounded-full ${
                dotIndex === currentIndex
                  ? "w-6 h-2 bg-white shadow-xs"
                  : "w-2 h-2 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      )}
    </section>
    <Breadcrumbs />
    </>
  );
};

export default BreadcrumbSlider;
export { BreadcrumbSlider as BreadcrumbSilder };
