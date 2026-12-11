import type { ReactNode } from "react";
import Icon3D, { type Icon3DName } from "./Icon3D";

interface PageHeadingProps {
  icon: Icon3DName;
  title: string;
  subtitle?: ReactNode;
  /** Buttons or filters, shown on the right from tablets up */
  children?: ReactNode;
}

/** Title row for pages without a banner (orders, wishlist, profile, policies). */
export default function PageHeading({ icon, title, subtitle, children }: PageHeadingProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 mb-8">
      <div className="flex items-center gap-4 min-w-0">
        <span className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-gradient-to-b from-brand-gold/60 to-bg-cream flex items-center justify-center shrink-0">
          <Icon3D name={icon} className="w-9 h-9 md:w-10 md:h-10 drop-shadow-md" />
        </span>
        <div className="min-w-0">
          <h1 className="text-3xl md:text-4xl text-text-primary">{title}</h1>
          {subtitle && <div className="mt-1 text-sm text-text-secondary">{subtitle}</div>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}
