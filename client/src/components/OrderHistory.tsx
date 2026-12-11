import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { orderAPI } from "@/lib/api";
import { ORDER_STEPS, getOrderStatus } from "@/lib/orderStatus";
import { SHOP_PATH } from "@/seo/seoConfig";
import LoaderComponent from "./Loader";
import OrderDetailsModal from "./OrderDetailsModal";
import EmptyState from "./ui/EmptyState";
import Icon3D from "./ui/Icon3D";
import PageHeading from "./ui/PageHeading";

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const inRange = (createdAt: string, range: string) => {
  const created = new Date(createdAt);
  const now = new Date();
  if (range === "year") return created.getFullYear() === now.getFullYear();
  const from = new Date();
  from.setMonth(now.getMonth() - (range === "6m" ? 6 : 3));
  return created >= from;
};

const OrderHistory = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [range, setRange] = useState("3m");
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const closeDetails = useCallback(() => setSelectedOrder(null), []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await orderAPI.getMyOrders();
      if (res.success && res.data) setOrders(res.data.data || []);
      else setFailed(true);
    } catch (err) {
      console.error("Fetch orders err:", err);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const visibleOrders = useMemo(
    () => orders.filter((order) => inRange(order.createdAt, range)),
    [orders, range],
  );

  if (loading) {
    return (
      <div className="py-20" role="status" aria-label="Loading your orders">
        <LoaderComponent />
      </div>
    );
  }

  return (
    <div className="py-10 md:py-14">
      <PageHeading
        icon="package"
        title="Your Orders"
        subtitle={
          orders.length > 0 &&
          `${visibleOrders.length} ${visibleOrders.length === 1 ? "order" : "orders"} in this period`
        }
      >
        {orders.length > 0 && (
          <select
            aria-label="Show orders from"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="rounded-full border border-bg-cream bg-white px-4 py-2.5 text-sm text-text-primary shadow-sm"
          >
            <option value="3m">Past 3 months</option>
            <option value="6m">Past 6 months</option>
            <option value="year">This year</option>
          </select>
        )}
        <Link to={SHOP_PATH} className="btn btn-primary !px-5 !py-2.5 !text-sm">
          Shop Cheeses
        </Link>
      </PageHeading>

      {failed ? (
        <EmptyState icon="warning" title="We couldn't load your orders" text="Please try again in a moment.">
          <button type="button" onClick={fetchOrders} className="btn btn-primary">
            Try Again
          </button>
        </EmptyState>
      ) : visibleOrders.length === 0 ? (
        <EmptyState
          icon="package"
          title={orders.length === 0 ? "No orders yet" : "No orders in this period"}
          text={
            orders.length === 0
              ? "Your first box of cheese is waiting."
              : "Pick a longer period to see older orders."
          }
        >
          {orders.length === 0 && (
            <Link to={SHOP_PATH} className="btn btn-primary">
              Browse the Shop
            </Link>
          )}
        </EmptyState>
      ) : (
        <ul className="space-y-5">
          {visibleOrders.map((order) => {
            const status = getOrderStatus(order.orderStatus);
            return (
              <li key={order._id} className="soft-card p-5 md:p-6">
                <div className="flex items-start gap-4">
                  <Icon3D name={status.icon} className="w-12 h-12 md:w-14 md:h-14" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h2 className="text-xl md:text-2xl text-text-primary">{status.label}</h2>
                      {order.estimatedDeliveryDate && status.step >= 0 && status.step < 4 && (
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.badge}`}>
                          Arriving by {formatDate(order.estimatedDeliveryDate)}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-text-secondary">
                      {formatDate(order.createdAt)}
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span className="break-all">{order.orderId}</span>
                    </p>
                  </div>
                  <p className="text-lg md:text-xl font-semibold text-brand-green">
                    ₹{Number(order.finalAmount || 0).toLocaleString("en-IN")}
                  </p>
                </div>

                {status.step >= 0 && (
                  <div
                    className="mt-4 flex gap-1.5"
                    role="img"
                    aria-label={`Step ${status.step + 1} of ${ORDER_STEPS.length}: ${status.label}`}
                  >
                    {ORDER_STEPS.map((step, index) => (
                      <span
                        key={step}
                        className={`h-1.5 flex-1 rounded-full ${
                          index <= status.step ? "bg-brand-gold" : "bg-bg-cream"
                        }`}
                      />
                    ))}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <ul className="flex min-w-0 flex-wrap gap-x-5 gap-y-3">
                    {order.items?.map((item: any, index: number) => (
                      <li key={index} className="flex items-center gap-3">
                        <img
                          src={item.productId?.image || item.productImage}
                          alt=""
                          className="h-14 w-14 rounded-xl border border-bg-cream bg-white object-cover"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "/placeholder-cheese.webp";
                          }}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-text-primary">
                            {item.productId?.name || item.productName}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {item.weight && `${item.weight} · `}Qty {item.quantity}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    aria-label={`View details of order ${order.orderId}`}
                    className="ml-auto inline-flex items-center gap-1 bg-brand-green px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-green-dark transition-colors"
                  >
                    View & Track <ChevronRight size={16} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {selectedOrder && <OrderDetailsModal order={selectedOrder} onClose={closeDetails} />}
    </div>
  );
};

export default OrderHistory;
