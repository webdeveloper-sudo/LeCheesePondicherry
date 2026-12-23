import React from "react";
import { cdnImage } from "@/lib/cdnImage";

// Breakpoint matches Tailwind md: mobile image below 768px, large image from 768px (tabs + desktops)
export const BANNER_MEDIA = {
  large: "(min-width: 768px)",
};

/**
 * Banner box locked to the designed image ratios (see admin BannerManagement):
 * mobile 374×289, large 1904×448. The height scales with the screen width, so the
 * whole image is always visible — nothing is cropped on tabs or smaller desktops.
 */
/** Default banner shown on every non-home page until a banner is uploaded from the admin panel. */
export const DEFAULT_BANNER = {
  large: "/default_bannerandbreadcrumb_lg.webp", // 1904×448 ratio
  mobile: "/default_bannerandbreadcrumb_sm.webp", // 374×289 ratio
};

export const bannerAspectClass = () => "aspect-[374/289] md:aspect-[1904/448]";

interface ResponsiveBannerImageProps {
  image: string; // Large screen image (tabs and desktops)
  mobileImage?: string; // Falls back to the large screen image for older slides
  alt?: string;
  className?: string;
  loading?: "eager" | "lazy";
}

const ResponsiveBannerImage = ({
  image,
  mobileImage,
  alt = "",
  className = "",
  loading = "eager",
}: ResponsiveBannerImageProps) => {
  return (
    <picture>
      <source media={BANNER_MEDIA.large} srcSet={cdnImage(image, 1920)} />
      <img
        src={cdnImage(mobileImage || image, 900)}
        alt={alt}
        loading={loading}
        draggable={false}
        className={`absolute inset-0 w-full h-full object-cover object-center ${className}`}
      />
    </picture>
  );
};

export default ResponsiveBannerImage;
