import { useToastStore, ToastType } from "@/store/useToastStore";
import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";

const styles: Record<ToastType, { title: string; icon: string; bar: string }> = {
  success: { title: "Success", icon: "/emoji-3d/success.webp", bar: "bg-emerald-400" },
  error: { title: "Oops!", icon: "/emoji-3d/error.webp", bar: "bg-red-400" },
  warning: { title: "Please note", icon: "/emoji-3d/warning.webp", bar: "bg-brand-gold" },
  info: { title: "Update", icon: "/emoji-3d/bell.webp", bar: "bg-sky-400" },
};

/** `top` is the height of the fixed header, so notifications appear just below it. */
export default function ToastContainer({ top = 0 }: { top?: number }) {
  const { toasts, removeToast } = useToastStore();
  const reduceMotion = useReducedMotion();

  return (
    <div
      className="fixed right-4 left-4 sm:left-auto sm:w-96 z-[100] flex flex-col gap-3 pointer-events-none"
      style={{ top: top + 16 }}
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const style = styles[toast.type];
          return (
            <motion.div
              key={toast.id}
              layout={!reduceMotion}
              role={toast.type === "error" ? "alert" : "status"}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 80, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 80 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className="pointer-events-auto relative overflow-hidden flex items-center gap-4 p-4 pb-5 rounded-2xl bg-brand-green text-white shadow-[0_18px_45px_rgba(5,31,68,0.4)]"
            >
              <motion.img
                src={style.icon}
                alt=""
                className="w-11 h-11 shrink-0"
                initial={reduceMotion ? false : { scale: 0, rotate: -25 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 12, delay: 0.12 }}
              />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">{style.title}</p>
                <p className="mt-0.5 text-sm text-white/85 leading-snug break-words">{toast.message}</p>
                {toast.action && (
                  <Link
                    to={toast.action.href}
                    onClick={() => removeToast(toast.id)}
                    className="inline-block mt-2.5 px-3.5 py-1.5 rounded-full bg-brand-gold text-[#1A1A1A] text-xs font-bold hover:bg-white transition-colors"
                  >
                    {toast.action.label}
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="self-start shrink-0 p-1 rounded-full text-white/70 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                aria-label="Close notification"
              >
                <X size={16} />
              </button>
              {/* Time left before it closes */}
              <motion.span
                aria-hidden="true"
                className={`absolute left-0 bottom-0 h-1 w-full origin-left ${style.bar}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: toast.duration / 1000, ease: "linear" }}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
