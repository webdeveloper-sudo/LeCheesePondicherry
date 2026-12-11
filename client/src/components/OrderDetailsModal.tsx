import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { X, MapPin, Phone } from "lucide-react";
import { ORDER_STEPS, getOrderStatus } from "@/lib/orderStatus";
import Icon3D, { type Icon3DName } from "./ui/Icon3D";

const rupees = (value: unknown) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

const Panel = ({
  icon,
  title,
  children,
}: {
  icon: Icon3DName;
  title: string;
  children: ReactNode;
}) => (
  <section className="rounded-2xl border border-bg-cream bg-white p-5">
    <h3 className="mb-4 flex items-center gap-2 text-lg text-text-primary">
      <Icon3D name={icon} className="w-6 h-6" />
      {title}
    </h3>
    {children}
  </section>
);

/** Full details and tracking for one order. */
export default function OrderDetailsModal({
  order,
  onClose,
}: {
  order: any;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const status = getOrderStatus(order.orderStatus);
  const address = order.deliveryAddress;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [onClose]);

  // Rendered on the body so it sits above the fixed header
  return createPortal(
    <div
      className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-brand-green/60 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${order.orderId}`}
        onClick={(e) => e.stopPropagation()}
        initial={reduceMotion ? false : { opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-bg-cream-light shadow-2xl"
      >
        <header className="flex items-center gap-4 bg-brand-green px-5 py-4 text-white">
          <Icon3D name={status.icon} className="w-12 h-12" />
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl">{status.label}</h2>
            <p className="truncate text-sm text-white/70">Order #{order.orderId}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-2 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <Panel icon="truck" title="Delivery timeline">
            {status.step >= 0 && (
              <ol className="mb-5 flex">
                {ORDER_STEPS.map((label, index) => {
                  const done = index <= status.step;
                  return (
                    <li
                      key={label}
                      aria-current={index === status.step ? "step" : undefined}
                      className="relative flex-1 text-center"
                    >
                      {index > 0 && (
                        <span
                          className={`absolute right-1/2 top-2 h-1 w-full ${done ? "bg-brand-gold" : "bg-bg-cream"}`}
                        />
                      )}
                      <span
                        className={`relative z-10 mx-auto block h-5 w-5 rounded-full border-4 ${
                          done ? "border-brand-gold bg-brand-green" : "border-bg-cream bg-white"
                        }`}
                      />
                      <span
                        className={`mt-2 block text-[10px] sm:text-xs ${
                          done ? "font-semibold text-brand-green" : "text-text-secondary"
                        }`}
                      >
                        {label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}

            {order.trackingHistory?.length > 0 ? (
              <ul className="max-h-52 space-y-4 overflow-y-auto pl-1.5">
                {order.trackingHistory
                  .slice()
                  .reverse()
                  .map((log: any, index: number) => (
                    <li key={index} className="relative border-l-2 border-bg-cream pl-5">
                      <span
                        className={`absolute -left-[7px] top-1.5 h-3 w-3 rounded-full ${
                          index === 0 ? "bg-brand-gold" : "bg-bg-cream"
                        }`}
                      />
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-text-primary">{log.title}</p>
                        <time className="whitespace-nowrap text-xs text-text-secondary">
                          {new Date(log.timestamp).toLocaleString("en-IN", {
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                            day: "numeric",
                            month: "short",
                          })}
                        </time>
                      </div>
                      <p className="text-sm text-text-secondary">{log.description}</p>
                      {log.location && (
                        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-brand-green">
                          <MapPin size={12} /> {log.location}
                        </p>
                      )}
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="text-sm text-text-secondary">Tracking updates will show up here.</p>
            )}
          </Panel>

          <div className="grid gap-4 md:grid-cols-2">
            <Panel icon="pin" title="Delivering to">
              <p className="font-semibold text-text-primary">{address?.name}</p>
              <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                {address?.addressLine1 || address?.address}
                <br />
                {address?.city}, {address?.state} - {address?.pincode}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-brand-green">
                <Phone size={13} /> {address?.mobile || address?.phone}
              </p>
              {order.trackingNumber && (
                <p className="mt-4 rounded-xl bg-bg-cream-light p-3 text-sm text-text-secondary">
                  {order.courierPartner}:{" "}
                  <span className="select-all font-semibold text-brand-green">
                    {order.trackingNumber}
                  </span>
                </p>
              )}
            </Panel>

            <Panel icon="receipt" title="Bill details">
              <dl className="space-y-2 text-sm text-text-secondary">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd>{rupees(order.orderAmount)}</dd>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-brand-green">
                    <dt>Discount</dt>
                    <dd>-{rupees(order.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt>Delivery</dt>
                  <dd>{rupees(order.deliveryCharge)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>GST (4%)</dt>
                  <dd>{rupees(order.taxAmount)}</dd>
                </div>
                <div className="flex justify-between border-t border-bg-cream pt-2 text-base font-semibold text-text-primary">
                  <dt>Total</dt>
                  <dd>{rupees(order.finalAmount)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs capitalize text-text-secondary">
                {order.paymentMode || "COD"} · Payment {order.paymentStatus}
              </p>
            </Panel>
          </div>

          <Panel icon="cheese" title="Items">
            <ul className="divide-y divide-bg-cream">
              {order.items?.map((item: any, index: number) => (
                <li key={index} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <img
                    src={item.productImage}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-xl border border-bg-cream object-cover"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/placeholder-cheese.webp";
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-text-primary">{item.productName}</p>
                    <p className="text-xs text-text-secondary">
                      {item.weight} · {rupees(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-text-primary">
                    {rupees(item.price * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
