const Order = require("../models/Order");
const User = require("../models/User");
const { createOrderSession, getCashfreeOrder } = require("../utils/cashfree");
const {
  sendOrderConfirmationEmail,
  sendShippingUpdateEmail,
  sendOrderDeliveredEmail,
} = require("../utils/emailService");
const Setting = require("../models/Setting");
const Product = require("../models/Product");
const { canDeliver } = require("../utils/deliveryRules");
const { isValidMobile } = require("../utils/phone");

/** Names of the ordered items that cannot be delivered to this address. */
const findUndeliverableItems = async (items, address) => {
  // Older carts may hold the product's _id instead of its slug
  const objectIds = items
    .map((item) => String(item.productId))
    .filter((id) => /^[0-9a-fA-F]{24}$/.test(id));
  const products = objectIds.length
    ? await Product.find({ _id: { $in: objectIds } }).select("slug")
    : [];
  const slugById = new Map(products.map((p) => [p._id.toString(), p.slug]));

  return items
    .filter((item) => {
      const id = String(item.productId);
      return !canDeliver(slugById.get(id.toLowerCase()) || id, address);
    })
    .map((item) => item.productName || item.productId);
};

/**
 * @desc    Initiate payment session (WITHOUT creating order in DB)
 * @route   POST /api/orders/session
 * @access  Private
 */
const createPaymentSession = async (req, res) => {
  try {
    const { items, finalAmount, shippingAddress, discount, orderAmount, deliveryCharge, taxAmount, couponName } = req.body;

    if (!finalAmount || isNaN(finalAmount)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order amount",
        error: `Amount received: ${finalAmount}`,
      });
    }

    if (!shippingAddress || !isValidMobile(shippingAddress.mobile)) {
      return res.status(400).json({
        success: false,
        message: "Shipping address or phone is missing",
        error: "Phone number is required for payment",
      });
    }

    // Perishable products are only delivered to selected locations
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your order has no items",
      });
    }
    const undeliverable = await findUndeliverableItems(items, shippingAddress);
    if (undeliverable.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Sorry! We don't deliver ${undeliverable.join(", ")} to your location yet. Please remove it from your order or choose another address.`,
      });
    }

    // 1. Strict coupon/discount verification
    if (discount && Number(discount) > 0) {
      const settings = await Setting.findOne();
      if (!settings) {
        return res.status(400).json({
          success: false,
          message: "Settings not found on server",
        });
      }

      const inputCoupon = (couponName || "").trim().toUpperCase();
      const firstTimeCoupon = (settings.firstTimeOffer?.couponCode || "CHEESE15").trim().toUpperCase();
      const flashSaleCoupon = (settings.couponName || "").trim().toUpperCase();

      let validated = false;
      let expectedDiscount = 0;

      // Check if it's the First-Time Customer Offer coupon
      if (inputCoupon === firstTimeCoupon) {
        if (!settings.firstTimeOffer?.isEnabled) {
          return res.status(400).json({
            success: false,
            message: "First-time customer offer is currently disabled",
          });
        }

        // Authoritative eligibility check: Count completed non-cancelled orders for this user
        const priorOrdersCount = await Order.countDocuments({
          user: req.user._id,
          paymentStatus: "completed",
          orderStatus: { $ne: "cancelled" },
        });

        if (priorOrdersCount > 0) {
          return res.status(400).json({
            success: false,
            message: "This offer is available for first-time orders only. It looks like you've already placed your first order.",
          });
        }

        const discountPct = Number(settings.firstTimeOffer?.discountPercent) || 15;
        expectedDiscount = Math.round(Number(orderAmount) * (discountPct / 100));
        validated = true;
      } else if (inputCoupon === flashSaleCoupon && flashSaleCoupon) {
        if (!settings.flashSaleEnabled) {
          return res.status(400).json({
            success: false,
            message: "Flash sale coupon is currently disabled",
          });
        }
        if (settings.validTime && new Date() > new Date(settings.validTime)) {
          return res.status(400).json({
            success: false,
            message: "Flash sale coupon has expired",
          });
        }
        expectedDiscount = Math.round(Number(orderAmount) * (settings.discountRate / 100));
        validated = true;
      }

      if (!validated) {
        return res.status(400).json({
          success: false,
          message: "Invalid coupon name",
        });
      }

      if (Math.abs(Number(discount) - expectedDiscount) > 2) {
        return res.status(400).json({
          success: false,
          message: "Invalid discount amount rate calculation",
        });
      }
    }

    // 2. Delivery charge validation
    const settings = await Setting.findOne();
    if (settings && !settings.deliveryChargesEnabled) {
      if (Number(deliveryCharge) > 0) {
        return res.status(400).json({
          success: false,
          message: "Delivery charges are currently disabled",
        });
      }
    }

    // 3. Mathematical validation of finalAmount
    const calcDiscount = (discount && Number(discount) > 0) ? Number(discount) : 0;
    const calcDelivery = (deliveryCharge && Number(deliveryCharge) > 0) ? Number(deliveryCharge) : 0;
    const calcTax = (taxAmount && Number(taxAmount) > 0) ? Number(taxAmount) : 0;
    const calculatedTotal = Number(orderAmount) - calcDiscount + calcDelivery + calcTax;
    
    if (Math.abs(Number(finalAmount) - calculatedTotal) > 2) {
      return res.status(400).json({
        success: false,
        message: "Calculation mismatch for order total amount",
        error: `Expected: ${calculatedTotal}, Received: ${finalAmount}`,
      });
    }

    // Generate unique Order ID
    const orderId = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    console.log(
      `[Order] Creating session for ${req.user.email}, amount: ${finalAmount}`,
    );

    // Create Cashfree Payment Session
    const cashfreeOrder = await createOrderSession({
      orderId,
      amount: finalAmount,
      customerId: req.user._id.toString(),
      customerName: req.user.name || "Customer",
      customerEmail: req.user.email,
      customerPhone: shippingAddress.mobile,
    });

    res.status(200).json({
      success: true,
      data: {
        payment_session_id: cashfreeOrder.payment_session_id,
        order_id: cashfreeOrder.order_id,
      },
    });
  } catch (error) {
    console.error("Create Session Error Stack:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to initiate payment",
      error: error.message || "Unknown error",
    });
  }
};

/**
 * @desc    Verify payment & ONLY THEN create order in DB
 * @route   POST /api/orders/verify
 * @access  Private
 */
const verifyPayment = async (req, res) => {
  try {
    const { orderId, orderData } = req.body;

    // 1. Get status from Cashfree
    const cfOrder = await getCashfreeOrder(orderId);

    // 2. Check if order already exists (prevent duplicate creation)
    let order = await Order.findOne({ orderId });

    if (cfOrder.order_status === "PAID") {
      try {
        if (!order) {
          // Create Order ONLY NOW
          order = await Order.create({
            orderId,
            user: req.user._id,
            items: orderData.items,
            orderAmount: orderData.orderAmount,
            discount: orderData.discount || 0,
            deliveryCharge: orderData.deliveryCharge || 0,
            taxAmount: orderData.taxAmount || 0,
            finalAmount: orderData.finalAmount,
            deliveryAddress: orderData.shippingAddress,
            paymentStatus: "completed",
            orderStatus: "placed",
            paymentOn: new Date(),
            transactionId: cfOrder.cf_order_id,
            paymentMode: cfOrder.payment_session_id ? "online" : "unknown",
            trackingHistory: [
              {
                status: "placed",
                title: "Order Placed",
                description: "Your order has been placed successfully.",
                timestamp: new Date(),
              },
            ],
          });

          // Sync to User History & Clear Cart
          await User.findByIdAndUpdate(req.user._id, {
            $push: { orders: order.toObject() },
            $set: { cart: [] },
          });

          // Trigger Emails
          try {
            await sendOrderConfirmationEmail(order, req.user);
          } catch (emailErr) {
            console.error("Email Error:", emailErr);
          }
        }

        return res.status(200).json({
          success: true,
          message: "Order placed successfully",
          data: order,
        });
      } catch (dbError) {
        console.error("DB Error during order creation:", dbError);
        return res.status(500).json({
          success: false,
          message:
            "Failed to save order after payment. Please contact support.",
          error: dbError.message,
        });
      }
    } else {
      // Payment NOT successful (Failed, Cancelled, or Pending)
      // We can choose to save a "failed" order if we want tracking of failures
      if (
        !order &&
        (cfOrder.order_status === "FAILED" ||
          cfOrder.order_status === "CANCELLED")
      ) {
        order = await Order.create({
          orderId,
          user: req.user._id,
          items: orderData.items,
          orderAmount: orderData.orderAmount,
          finalAmount: orderData.finalAmount,
          deliveryAddress: orderData.shippingAddress,
          paymentStatus: "failed",
          orderStatus: "cancelled", // Or a specific failed status
          trackingHistory: [
            {
              status: "cancelled",
              title: "Payment Failed / Cancelled",
              description: "The payment session failed or was cancelled.",
              timestamp: new Date(),
            },
          ],
        });
      }

      console.log(
        `[Cashfree Verify] Order: ${orderId}, Status: ${cfOrder.order_status}`,
      );

      const retryableStatuses = ["ACTIVE", "PENDING", "INITIALIZED"];
      const isRetryable = retryableStatuses.includes(cfOrder.order_status);

      return res.status(200).json({
        success: false,
        message: isRetryable
          ? "Payment processing..."
          : `Payment failed with status: ${cfOrder.order_status}`,
        cfStatus: cfOrder.order_status,
        canRetry: isRetryable,
      });
    }
  } catch (error) {
    console.error("Verification Error:", error);
    res.status(500).json({
      success: false,
      message: "Verification failed",
      error: error.message,
    });
  }
};

/**
 * @desc    Get user's own orders
 * @route   GET /api/orders/my-orders
 * @access  Private
 */
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    res.status(200).json({ success: true, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch orders" });
  }
};

/**
 * @desc    Get all orders (Admin only)
 * @route   GET /api/orders/all
 * @access  Private/Admin
 */
const getOrders = async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate("user", "name email mobile")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
      error: error.message,
    });
  }
};

/**
 * @desc    Update order status and tracking info
 * @route   PUT /api/orders/:id
 * @access  Private/Admin
 */
const updateOrder = async (req, res) => {
  try {
    const {
      orderStatus,
      trackingNumber,
      courierPartner,
      estimatedDeliveryDate,
      notes,
    } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Update fields
    if (orderStatus && orderStatus !== order.orderStatus) {
      order.orderStatus = orderStatus;
      
      const statusTitles = {
        placed: "Order Placed",
        confirmed: "Order Confirmed",
        processing: "Order Processing",
        shipped: "Order Shipped",
        out_for_delivery: "Out for Delivery",
        delivered: "Order Delivered",
        cancelled: "Order Cancelled",
        returned: "Order Returned",
      };
      
      const statusDescriptions = {
        placed: "We have received your order.",
        confirmed: "Your payment has been verified and your order is confirmed.",
        processing: "We are preparing your delicious cheese order.",
        shipped: `Your package has been handed over to courier partner${courierPartner ? " " + courierPartner : ""}.`,
        out_for_delivery: "Your package is out for delivery and will arrive today.",
        delivered: "Enjoy your delicious cheese! Delivered successfully.",
        cancelled: "Your order has been cancelled.",
        returned: "The package has been returned to our facility.",
      };

      order.trackingHistory.push({
        status: orderStatus,
        title: statusTitles[orderStatus] || `Status Updated: ${orderStatus}`,
        description: statusDescriptions[orderStatus] || `Order status has been updated to ${orderStatus}.`,
        timestamp: new Date(),
      });
    }

    if (trackingNumber) order.trackingNumber = trackingNumber;
    if (courierPartner) order.courierPartner = courierPartner;
    if (estimatedDeliveryDate)
      order.estimatedDeliveryDate = estimatedDeliveryDate;
    if (notes) order.notes = notes;
    if (req.body.trackingHistory) {
      order.trackingHistory = req.body.trackingHistory;
    }

    await order.save();

    // Sync to User's nested orders array
    await User.updateOne(
      { _id: order.user, "orders._id": order._id },
      {
        $set: {
          "orders.$.orderStatus": order.orderStatus,
          "orders.$.trackingNumber": order.trackingNumber,
          "orders.$.courierPartner": order.courierPartner,
          "orders.$.estimatedDeliveryDate": order.estimatedDeliveryDate,
          "orders.$.notes": order.notes,
          "orders.$.trackingHistory": order.trackingHistory,
        },
      }
    );

    // Trigger status update email notifications to customer
    if (orderStatus === "shipped" || orderStatus === "delivered") {
      try {
        const userObj = await User.findById(order.user);
        if (userObj && userObj.email) {
          if (orderStatus === "shipped") {
            await sendShippingUpdateEmail(order, userObj);
          } else if (orderStatus === "delivered") {
            await sendOrderDeliveredEmail(order, userObj);
          }
        }
      } catch (emailErr) {
        console.error("Order Status Update Email Error:", emailErr.message);
      }
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update order",
      error: error.message,
    });
  }
};

/**
 * @desc    Delete an order (Admin only)
 * @route   DELETE /api/orders/:id
 * @access  Private/Admin
 */
const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.user) {
      await User.updateOne(
        { _id: order.user },
        {
          $pull: {
            orders: { _id: order._id },
          },
        }
      );
    }

    await Order.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Order deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete order",
      error: error.message,
    });
  }
};

/**
 * @desc    Validate coupon code (First-time customer offer or Flash sale)
 * @route   POST /api/orders/validate-coupon
 * @access  Public / Optional Auth
 */
const validateCoupon = async (req, res) => {
  try {
    const { couponCode, orderAmount } = req.body;

    if (!couponCode) {
      return res.status(400).json({
        success: false,
        message: "Please enter a coupon code",
      });
    }

    const subtotal = Number(orderAmount) || 0;
    const settings = await Setting.findOne();
    if (!settings) {
      return res.status(404).json({
        success: false,
        message: "Coupon settings not found",
      });
    }

    const inputCode = couponCode.trim().toUpperCase();
    const firstTimeCoupon = (settings.firstTimeOffer?.couponCode || "CHEESE15").trim().toUpperCase();
    const flashSaleCoupon = (settings.couponName || "").trim().toUpperCase();

    // 1. Check First-Time Customer Offer
    if (inputCode === firstTimeCoupon) {
      if (!settings.firstTimeOffer?.isEnabled) {
        return res.status(400).json({
          success: false,
          message: "This coupon is currently disabled or unavailable",
        });
      }

      // Check if user is logged in
      if (req.user && req.user._id) {
        const priorOrdersCount = await Order.countDocuments({
          user: req.user._id,
          paymentStatus: "completed",
          orderStatus: { $ne: "cancelled" },
        });

        if (priorOrdersCount > 0) {
          return res.status(400).json({
            success: false,
            message: "This offer is available for first-time orders only. It looks like you've already placed your first order.",
          });
        }
      }

      const discountPercent = Number(settings.firstTimeOffer?.discountPercent) || 15;
      const discountAmount = Math.round(subtotal * (discountPercent / 100));

      return res.status(200).json({
        success: true,
        data: {
          couponCode: settings.firstTimeOffer?.couponCode || "CHEESE15",
          discountPercent,
          discountAmount,
          type: "first_time",
          requiresLoginForFinal: !req.user,
          message: `First-time offer applied! (${discountPercent}% OFF)`,
        },
      });
    }

    // 2. Check Flash Sale Coupon
    if (flashSaleCoupon && inputCode === flashSaleCoupon) {
      if (!settings.flashSaleEnabled) {
        return res.status(400).json({
          success: false,
          message: "Flash sale coupon is currently disabled",
        });
      }
      if (settings.validTime && new Date() > new Date(settings.validTime)) {
        return res.status(400).json({
          success: false,
          message: "Flash sale coupon has expired",
        });
      }

      const discountPercent = Number(settings.discountRate) || 0;
      const discountAmount = Math.round(subtotal * (discountPercent / 100));

      return res.status(200).json({
        success: true,
        data: {
          couponCode: settings.couponName,
          discountPercent,
          discountAmount,
          type: "flash_sale",
          message: `Flash sale coupon applied! (${discountPercent}% OFF)`,
        },
      });
    }

    return res.status(400).json({
      success: false,
      message: "Invalid coupon code. Please check and try again.",
    });
  } catch (error) {
    console.error("Coupon validation error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to validate coupon",
      error: error.message,
    });
  }
};

module.exports = {
  createPaymentSession,
  verifyPayment,
  getMyOrders,
  getOrders,
  updateOrder,
  deleteOrder,
  validateCoupon,
};

