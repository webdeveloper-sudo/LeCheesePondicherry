import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Icon3D, { type Icon3DName } from "./Icon3D";

interface EmptyStateProps {
  icon: Icon3DName;
  title: string;
  text?: ReactNode;
  /** Heading level: h1 when this is the whole page */
  as?: "h1" | "h2";
  /** Actions */
  children?: ReactNode;
  className?: string;
}

/** Big 3D icon on a gold circle with a short message. Used for empty and status screens. */
export default function EmptyState({
  icon,
  title,
  text,
  as: Heading = "h2",
  children,
  className = "py-12",
}: EmptyStateProps) {
  const reduceMotion = useReducedMotion();
  return (
    <div className={`text-center ${className}`}>
      <div className="mx-auto w-36 h-36 md:w-44 md:h-44 rounded-full bg-gradient-to-b from-brand-gold/50 to-bg-cream flex items-center justify-center">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: -24, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 160, damping: 13 }}
        >
          <Icon3D name={icon} className="w-24 h-24 md:w-28 md:h-28 drop-shadow-xl" />
        </motion.div>
      </div>
      <Heading className="mt-6 text-2xl md:text-3xl text-text-primary">{title}</Heading>
      {text && <div className="mt-2 text-text-secondary max-w-md mx-auto">{text}</div>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
