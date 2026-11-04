import React from "react";
import { useLocation, Link } from "react-router-dom";
import ResponsiveBannerImage, { bannerAspectClass, DEFAULT_BANNER } from "./ResponsiveBannerImage";

interface BannerAndBreadCrumbProps {
  title?: string;
  img?: any; // Large screen image
  tabletImg?: string;
  mobileImg?: string;
  showTitle?: boolean;
}

const BannerAndBreadCrumb = ({
  title,
  img,
  tabletImg,
  mobileImg,
  showTitle = true,
}: BannerAndBreadCrumbProps) => {
  const location = useLocation();

  // No uploaded banner → use the default large + mobile banner pair
  const hasTitle = Boolean(title && title.trim().length > 0);

  const validRoutes = new Set([
    "/",
    "/about",
    "/shop",
    "/buy-cheese-online",
    "/cart",
    "/checkout",
    "/contact",
    "/faq",
    "/gifts",
    "/privacy-policy",
    "/return-policy",
    "/process",
    "/refund-policy",
    "/shipping-policy",
    "/stories",
    "/terms-of-service",
    "/wholesale",
    "/wishlist",
    "/orders",
    "/portfolio",
    "/portfolio/facility",
    "/portfolio/gallery",
    "/portfolio/testimonials",
    "/portfolio/achievements",
    "/user",
    "/thank-you",
  ]);

  // Breadcrumb path segments
  const pathnames = location.pathname.split("/").filter(Boolean);

  // Check if route exists and is navigable
  const isValidRoute = (routePath: string) => validRoutes.has(routePath);

  return (
    <section
      className={`w-full ${bannerAspectClass()} relative overflow-hidden flex items-center justify-center text-white select-none`}
    >
      {/* Only use the uploaded mobile image alongside an uploaded large image */}
      <ResponsiveBannerImage
        image={img || DEFAULT_BANNER.large}
        mobileImage={img ? mobileImg : DEFAULT_BANNER.mobile}
        alt={title || ""}
      />

      {/* Breadcrumb: top-right on mobile, top-left from tab up */}
      <div
        className="
          absolute top-0 right-0 sm:top-5 sm:right-6 md:top-6 md:right-auto md:left-10 lg:left-16
          max-w-[calc(100%-2rem)] justify-end md:justify-start
          text-[10px] sm:text-sm md:text-base font-medium text-white
          flex flex-wrap items-center gap-1.5 sm:gap-2 z-20
          bg-black/25 backdrop-blur-xs px-3.5 py-1.5 rounded-full border border-white/20 shadow-sm
        "
      >
        <Link to="/" className="hover:underline hover:text-brand-gold transition-colors">
          Home
        </Link>

        {pathnames.length > 0 && <span className="text-white/60">/</span>}

        {pathnames.map((name, index) => {
          const isLast = index === pathnames.length - 1;
          const routePath = "/" + pathnames.slice(0, index + 1).join("/");

          return isLast ? (
            <span key={name} className="capitalize text-white font-semibold">
              {name.replace(/-/g, " ")}
            </span>
          ) : (
            <span key={name} className="flex items-center gap-1.5 sm:gap-2">
              {isValidRoute(routePath) ? (
                <Link
                  to={routePath}
                  className="capitalize hover:underline hover:text-brand-gold transition-colors"
                >
                  {name.replace(/-/g, " ")}
                </Link>
              ) : (
                <span className="capitalize text-white/70 pointer-events-none">
                  {name.replace(/-/g, " ")}
                </span>
              )}
              <span className="text-white/60">/</span>
            </span>
          );
        })}
      </div>

      {/* Title: top-left on mobile (below the breadcrumb, over the empty yellow area), centered from tab up */}
      {hasTitle && showTitle && (
        <div className="absolute z-10 flex flex-col top-14 left-4 max-w-[55%] items-start text-left md:inset-0 md:max-w-none md:items-center md:justify-center md:text-center md:px-4 animate-in fade-in zoom-in-95 duration-500">
          <h1
            className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-2"
            style={{ fontFamily: "var(--font-heading)", color: "#051F44" }}
          >
            {title}
          </h1>
        </div>
      )}
    </section>
  );
};

export default BannerAndBreadCrumb;
