import React from "react";
import Breadcrumbs from "./Breadcrumbs";
import ResponsiveBannerImage, { bannerAspectClass, DEFAULT_BANNER } from "./ResponsiveBannerImage";

interface BannerAndBreadCrumbProps {
  title?: string;
  img?: any; // Large screen image
  tabletImg?: string;
  mobileImg?: string;
  showTitle?: boolean;
  /** Set when the artwork is a dark photo: white title on a soft shade */
  darkImage?: boolean;
}

const BannerAndBreadCrumb = ({
  title,
  img,
  tabletImg,
  mobileImg,
  showTitle = true,
  darkImage = false,
}: BannerAndBreadCrumbProps) => {
  // No uploaded banner → use the default large + mobile banner pair
  const hasTitle = Boolean(title && title.trim().length > 0);

  return (
    <>
    <section
      className={`w-full ${bannerAspectClass()} relative overflow-hidden flex items-center justify-center text-white select-none`}
    >
      {/* Only use the uploaded mobile image alongside an uploaded large image */}
      <ResponsiveBannerImage
        image={img || DEFAULT_BANNER.large}
        mobileImage={img ? mobileImg : DEFAULT_BANNER.mobile}
        alt={title || ""}
      />

      {darkImage && <div className="absolute inset-0 bg-black/45" />}

      {/* Title: top-left on mobile, and between the logo and the products from tab up */}
      {hasTitle && showTitle && (
        <div className={`absolute z-10 flex flex-col top-12 left-4 max-w-[55%] items-start text-left md:inset-y-0 ${darkImage ? "md:inset-x-4" : "md:left-[18%] md:right-[37%]"} md:max-w-none md:items-center md:justify-center md:text-center animate-in fade-in zoom-in-95 duration-500`}>
          <h1
            className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold"
            style={{
              fontFamily: "var(--font-heading)",
              color: darkImage ? "white" : "var(--color-brand-green)",
              textShadow: darkImage ? "0 2px 12px rgba(0,0,0,0.5)" : undefined,
            }}
          >
            {title}
          </h1>
        </div>
      )}
    </section>
    <Breadcrumbs />
    </>
  );
};

export default BannerAndBreadCrumb;
