import type { ReactNode } from "react";
import PageHeading from "./PageHeading";
import type { Icon3DName } from "./Icon3D";

/** Shared frame for the policy and terms pages. */
export default function PolicyLayout({
  icon,
  title,
  lastUpdated,
  children,
}: {
  icon: Icon3DName;
  title: string;
  lastUpdated: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-pattern py-12 md:py-16">
      <div className="max-w-4xl mx-auto px-4">
        <PageHeading icon={icon} title={title} subtitle={`Last updated: ${lastUpdated}`} />
        <div className="soft-card p-6 sm:p-8 md:p-12">{children}</div>
      </div>
    </div>
  );
}
