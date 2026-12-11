import { useEffect, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { orderAPI } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { useUserStore } from "@/store/useUserStore";
import Icon3D, { type Icon3DName } from "@/components/ui/Icon3D";

const StatusIcon = ({ name, className = "" }: { name: Icon3DName; className?: string }) => (
  <div className="w-36 h-36 mx-auto rounded-full bg-gradient-to-b from-brand-gold/50 to-bg-cream flex items-center justify-center">
    <Icon3D name={name} className={`w-24 h-24 drop-shadow-xl ${className}`} />
  </div>
);

export default function OrderStatusPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const { isAuthenticated } = useUserStore();

  const [status, setStatus] = useState<
    "loading" | "success" | "failed" | "pending"
  >("loading");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [orderDetails, setOrderDetails] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 10;

  useEffect(() => {
    const cfOrderId = searchParams.get("order_id");
    if (!cfOrderId) {
      setError("No order ID found in the URL.");
      setStatus("failed");
      return;
    }
    setOrderId(cfOrderId);

    // If not authenticated, we can't verify easily if verification requires token
    // But verifyPayment route has 'protect' middleware
    if (!isAuthenticated()) {
      setError("You need to be logged in to verify your order.");
      setStatus("failed");
      return;
    }

    let currentRetries = 0;
    let isSubscribed = true;

    const verify = async () => {
      if (!isSubscribed) return;

      try {
        const savedOrder = localStorage.getItem("lepondy_pending_order");
        if (!savedOrder) {
          setError(
            "Order metadata lost. If payment was successful, check your profile in a few minutes.",
          );
          setStatus("failed");
          return;
        }

        const orderData = JSON.parse(savedOrder);
        const res: any = await orderAPI.verifyPayment(cfOrderId, orderData);

        if (!isSubscribed) return;

        if (
          res.success &&
          (res.data?.success || res.data?.paymentStatus === "completed")
        ) {
          setStatus("success");
          const finalOrder = res.data.data || res.data;
          setOrderDetails(finalOrder);
          const completedOrder = { ...orderData, ...finalOrder, cfOrderId };
          try {
            localStorage.setItem("lepondy_last_order", JSON.stringify(completedOrder));
            localStorage.removeItem("lepondy_pending_order");
          } catch (e) {
            console.error(e);
          }
          clearCart();
          // Go straight to the thank-you page; replace so "back" doesn't re-run verification
          navigate(`/thank-you?order_id=${encodeURIComponent(cfOrderId)}`, {
            replace: true,
            state: { order: completedOrder },
          });
        } else if (res.data?.canRetry && currentRetries < maxRetries) {
          currentRetries++;
          setRetryCount(currentRetries);
          setStatus("loading");
          // Gradually increase delay if needed, or keep it constant
          setTimeout(verify, 2000);
        } else {
          setStatus("failed");
          setError(
            res.data?.message ||
              res.message ||
              "The order could not be placed now due to some technical issue or payment failure. Please try again.",
          );
        }
      } catch (err: any) {
        console.error("Verification Error:", err);
        if (isSubscribed) {
          setStatus("failed");
          setError("An unexpected error occurred during verification.");
        }
      }
    };

    verify();
    return () => {
      isSubscribed = false;
    };
  }, [searchParams, isAuthenticated]);

  return (
    <div className="min-h-screen bg-bg-cream-light py-20 flex items-center justify-center px-4">
      <div className="max-w-md w-full soft-card p-8 text-center">
        {status === "loading" && (
          <div className="space-y-6">
            <StatusIcon name="hourglass" className="animate-pulse" />
            <h2 className="text-3xl text-text-primary">
              Verifying Payment...
            </h2>
            <p className="text-gray-500">
              Please do not refresh the page while we confirm your transaction
              with the bank.
            </p>
            {retryCount > 0 && (
              <p className="text-sm text-brand-green font-medium animate-pulse">
                Verification in progress (Attempt {retryCount}/{maxRetries})...
              </p>
            )}
          </div>
        )}

        {status === "success" && (
          <div className="space-y-6 animate-fade-in">
            <StatusIcon name="party" />
            <h2 className="text-3xl text-text-primary">
              Payment Successful!
            </h2>
            <p className="text-gray-600 leading-relaxed">
              Your order <strong>#{orderId}</strong> is confirmed. You'll
              receive an email with the details shortly.
            </p>
            <div className="bg-bg-cream-light p-4 rounded-2xl text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Amount Paid:</span>
                <span className="font-bold text-brand-green">
                  ₹{orderDetails?.finalAmount?.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Transaction ID:</span>
                <span className="font-medium text-text-primary">
                  {orderDetails?.transactionId || "N/A"}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-3 pt-4">
              <Link
                to={`/thank-you?order_id=${orderId}`}
                className="btn btn-primary w-full py-4 text-center shadow-lg shadow-brand-gold/15"
              >
                View Order Details & Receipt
              </Link>
              <Link
                to="/orders"
                onClick={() => localStorage.removeItem("lepondy_pending_order")}
                className="btn btn-secondary w-full py-3.5 text-center"
              >
                View My Orders
              </Link>
              <Link
                to="/buy-cheese-online"
                onClick={() => localStorage.removeItem("lepondy_pending_order")}
                className="w-full py-2.5 text-center text-sm font-bold text-gray-500 hover:text-brand-green transition-colors"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        )}

        {status === "pending" && (
          <div className="space-y-6 animate-fade-in">
            <StatusIcon name="hourglass" />
            <h2 className="text-3xl text-text-primary">
              Payment Pending
            </h2>
            <p className="text-gray-600 leading-relaxed text-sm">
              Your payment is currently pending confirmation from your bank. We will process your order as soon as we receive confirmation. You can check the status in your orders history.
            </p>
            <div className="flex flex-col gap-3 pt-4">
              <Link
                to="/orders"
                onClick={() => localStorage.removeItem("lepondy_pending_order")}
                className="btn btn-primary w-full py-4 text-center"
              >
                View My Orders
              </Link>
              <Link
                to="/buy-cheese-online"
                onClick={() => localStorage.removeItem("lepondy_pending_order")}
                className="btn btn-secondary w-full py-4 text-center"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        )}

        {status === "failed" && (
          <div className="space-y-6 animate-fade-in">
            <StatusIcon name="warning" />
            <h2 className="text-3xl text-text-primary">
              Payment Failed
            </h2>
            <div className="bg-red-50 p-4 rounded-xl border border-red-100">
              <p className="text-red-700 text-sm font-medium">
                {error || "The transaction was unsuccessful."}
              </p>
            </div>
            <p className="text-gray-600 text-sm">
              If any amount was deducted from your account, it will be refunded
              automatically within 5-7 working days.
            </p>
            <div className="flex flex-col gap-3 pt-4">
              <button
                onClick={() => {
                  localStorage.removeItem("lepondy_pending_order");
                  navigate("/checkout");
                }}
                className="btn btn-primary w-full py-4"
              >
                Try Again
              </button>
              <Link
                to="/buy-cheese-online"
                onClick={() => localStorage.removeItem("lepondy_pending_order")}
                className="btn btn-secondary w-full py-4"
              >
                Back to Shop
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
