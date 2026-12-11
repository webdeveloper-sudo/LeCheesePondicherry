import type { Icon3DName } from "@/components/ui/Icon3D";

interface OrderStatusInfo {
  label: string;
  icon: Icon3DName;
  /** Position in ORDER_STEPS, or -1 when the order has left the normal flow */
  step: number;
  badge: string;
}

export const ORDER_STEPS = ["Placed", "Confirmed", "Processing", "Shipped", "Delivered"];

const ACTIVE = "bg-brand-gold/20 text-brand-green";
const STOPPED = "bg-red-50 text-red-700";

const STATUSES: Record<string, OrderStatusInfo> = {
  placed: { label: "Placed", icon: "receipt", step: 0, badge: ACTIVE },
  confirmed: { label: "Confirmed", icon: "success", step: 1, badge: ACTIVE },
  processing: { label: "Being packed", icon: "package", step: 2, badge: ACTIVE },
  shipped: { label: "On its way", icon: "truck", step: 3, badge: ACTIVE },
  out_for_delivery: { label: "Out for delivery", icon: "truck", step: 3, badge: ACTIVE },
  delivered: { label: "Delivered", icon: "home", step: 4, badge: "bg-brand-green text-white" },
  cancelled: { label: "Cancelled", icon: "error", step: -1, badge: STOPPED },
  returned: { label: "Returned", icon: "package", step: -1, badge: STOPPED },
};

export function getOrderStatus(status?: string): OrderStatusInfo {
  return STATUSES[status || "placed"] ?? { ...STATUSES.placed, label: status || "Placed" };
}
