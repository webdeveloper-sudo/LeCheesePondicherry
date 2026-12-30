"use client";

import { useState, useEffect, useRef } from "react";
import { cdnImage } from "@/lib/cdnImage";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { useUserStore } from "@/store/useUserStore";
import { orderAPI, userAPI } from "@/lib/api";
import { returningCustomerNote } from "@/lib/offerNote";
import {
  Home,
  Briefcase,
  MapPin,
  Plus,
  Trash2,
  Check,
  ChevronRight,
  MoreVertical,
  Navigation,
  Edit2,
  X,
  Phone,
  User as UserIcon,
  Tag,
  Gift,
  Sparkles,
} from "lucide-react";
import { useToastStore } from "@/store/useToastStore";
import EmptyCart from "@/components/EmptyCart";
import { calculateShipping } from "@/lib/shippingUtils";
import { restrictedItemsMessage } from "@/lib/deliveryRules";
import axios from "axios";
import { API_BASE_URL } from "@/config";
import { trackBeginCheckout, pushUserData } from "@/lib/gtm";
import { productDisplayName } from "@/seo/seoConfig";


// Delivery numbers are 10-digit Indian mobiles; older ones may carry +91 or a leading 0
const toTenDigits = (value?: string | null) => {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
};
const isTenDigitMobile = (value?: string | null) => /^\d{10}$/.test(toTenDigits(value));

declare global {
  interface Window {
    Cashfree: any;
  }
}

export default function CheckoutPage() {
  const {
    items,
    getProduct,
    subtotal,
    totalWeight,
    clearCart,
    isServerDown,
    selectedItems,
    deliveryAddress,
    isItemRestricted,
    cartLoading,
  } = useCart();
  const {
    isAuthenticated,
    name: userName,
    email: userEmail,
    mobile: userMobile,
    token,
    addresses,
    syncProfile,
    setDeliveryAddressId,
  } = useUserStore();
  const loggedIn = isAuthenticated();
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState<"shipping" | "payment" | "confirmation">(
    "shipping",
  );
  const [isLocating, setIsLocating] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderResult, setOrderResult] = useState<any>(null);
  const [showTooltip, setShowTooltip] = useState(false);
  const [showTooltipTax, setShowTooltipTax] = useState(false);

  const { addToast } = useToastStore();
  // Address state
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null,
  );
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressLabel, setAddressLabel] = useState("Home");
  const [customLabel, setCustomLabel] = useState("");

  // Shipping form for "Add/Edit Address"
  const [shipping, setShipping] = useState({
    name: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [gpsCoords, setGpsCoords] = useState<string>("Not detected");

  // Numbers already used on this profile, offered when adding or editing an address
  const savedNumbers = Array.from(
    new Set(
      [userMobile, ...(addresses || []).map((a: any) => a.mobile)]
        .map(toTenDigits)
        .filter((n) => /^\d{10}$/.test(n)),
    ),
  );

  // Coupon & Settings State
  const [settings, setSettings] = useState<any>(null);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [isCouponApplied, setIsCouponApplied] = useState(false);
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [appliedPercent, setAppliedPercent] = useState(0);
  const [couponType, setCouponType] = useState<"first_time" | "flash_sale" | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const hasTrackedCheckout = useRef(false);
  const hasPushedUserData = useRef(false);

  // Track begin_checkout once, after the customer's cart has fully loaded (a partly
  // loaded cart would report the wrong items and value)
  useEffect(() => {
    if (cartLoading || selectedItems.length === 0 || hasTrackedCheckout.current) return;
    hasTrackedCheckout.current = true;
    trackBeginCheckout(
      selectedItems.map((item) => {
        const prod = getProduct(item.productId);
        return {
          item_id: item.productId,
          item_name: prod?.name || item.productId,
          price: Number(item.price || (prod ? prod.price : 0)),
          quantity: Number(item.quantity || 1),
          item_variant: item.weight || undefined,
          item_category: prod?.category || undefined,
        };
      }),
      subtotal,
      appliedCoupon || undefined
    );
  }, [cartLoading, selectedItems.length, subtotal, appliedCoupon]);

  // Make the customer's contact details available for Meta Advanced Matching / the
  // Conversions API as soon as we know who they are — a logged-in shopper on load, or
  // a guest once they fill the delivery form — so InitiateCheckout is matched. Pushed
  // once per visit; the purchase event and its value/currency are untouched.
  useEffect(() => {
    if (hasPushedUserData.current) return;
    const email = userEmail;
    const phone = shipping.phone || userMobile;
    if (!email && !phone) return; // wait until there is something to match on
    const fullName = (shipping.name || userName || "").trim();
    const parts = fullName.split(/\s+/).filter(Boolean);
    pushUserData({
      email,
      phone,
      firstName: parts[0],
      lastName: parts.slice(1).join(" "),
      city: shipping.city,
      state: shipping.state,
      zip: shipping.pincode,
      country: "in",
    });
    hasPushedUserData.current = true;
  }, [userEmail, userMobile, userName, shipping.name, shipping.phone, shipping.city, shipping.state, shipping.pincode]);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/settings`);
        if (response.data.success) {
          setSettings(response.data.data);
        }
      } catch (error) {
        console.error("Error fetching settings in CheckoutPage:", error);
      }
    };
    fetchSettings();
  }, []);

  // Restore provisional coupon or active coupon from session
  useEffect(() => {
    const savedCoupon =
      sessionStorage.getItem("activeCouponCode") ||
      localStorage.getItem("provisionalCoupon");

    if (savedCoupon && !isCouponApplied) {
      setCouponCode(savedCoupon);
      if (subtotal > 0) {
        executeApplyCoupon(savedCoupon, false);
      }
    }
  }, [subtotal]);

  const executeApplyCoupon = async (codeToApply: string, showToast = true) => {
    const trimmed = codeToApply.trim().toUpperCase();
    if (!trimmed) {
      if (showToast) addToast("Please enter a coupon code", "error");
      return;
    }

    setValidatingCoupon(true);
    try {
      const res = await orderAPI.validateCoupon(trimmed, subtotal);
      if (res.success && res.data && res.data.data) {
        const couponData = res.data.data;
        setAppliedDiscount(couponData.discountAmount);
        setAppliedPercent(couponData.discountPercent);
        setAppliedCoupon(couponData.couponCode);
        setCouponType(couponData.type);
        setIsCouponApplied(true);
        sessionStorage.setItem("activeCouponCode", couponData.couponCode);
        if (showToast) {
          addToast(couponData.message || `Coupon "${couponData.couponCode}" applied successfully!`, "success");
        }
      } else {
        setIsCouponApplied(false);
        setAppliedDiscount(0);
        setAppliedCoupon("");
        setCouponType(null);
        sessionStorage.removeItem("activeCouponCode");
        if (showToast) {
          addToast(res.message || "Invalid coupon code", "error");
        }
      }
    } catch (err: any) {
      setIsCouponApplied(false);
      setAppliedDiscount(0);
      setAppliedCoupon("");
      setCouponType(null);
      sessionStorage.removeItem("activeCouponCode");
      if (showToast) {
        addToast(err?.message || "Failed to validate coupon", "error");
      }
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleApplyCoupon = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    executeApplyCoupon(couponCode, true);
  };

  const handleRemoveCoupon = () => {
    setCouponCode("");
    setAppliedCoupon("");
    setAppliedDiscount(0);
    setCouponType(null);
    setIsCouponApplied(false);
    sessionStorage.removeItem("activeCouponCode");
    localStorage.removeItem("provisionalCoupon");
    addToast("Coupon removed.", "info");
  };

  // Recalculate discount if subtotal changes while coupon is applied
  useEffect(() => {
    if (isCouponApplied && appliedCoupon && subtotal > 0) {
      executeApplyCoupon(appliedCoupon, false);
    }
  }, [subtotal]);

  const discount = isCouponApplied ? appliedDiscount : 0;
  const returningNote =
    isCouponApplied && couponType === "first_time"
      ? returningCustomerNote(settings?.firstTimeOffer?.discountPercent, appliedPercent)
      : "";

  const isPuducherry =
    shipping.city.toLowerCase().includes("puducherry") ||
    shipping.city.toLowerCase().includes("pondicherry") ||
    shipping.state.toLowerCase().includes("puducherry") ||
    shipping.state.toLowerCase().includes("pondicherry");

  const deliveryCharge = (settings && !settings.deliveryChargesEnabled)
    ? 0
    : calculateShipping(totalWeight, shipping.state, shipping.city);
  const taxAmount = Math.round(subtotal * 0.04);
  const total = subtotal - discount + deliveryCharge + taxAmount;

  const fetchAddressesAndSetDefault = async () => {
    try {
      await syncProfile();
      // After syncProfile, the 'addresses' from useUserStore should be updated.
      // But we need to use them from the store state.
      // Since 'addresses' is from destructuring, it might be the old value in this closure.
      // However, useEffect will trigger on syncProfile completion if we're careful.
      // Actually, let's just use the current 'addresses' from the store.
    } catch (error) {
      console.error("Error fetching addresses:", error);
      setIsAddingNew(true);
    }
  };

  useEffect(() => {
    if (
      isAuthenticated() &&
      addresses &&
      addresses.length > 0 &&
      !selectedAddressId
    ) {
      const defaultAddr = deliveryAddress || addresses[0];
      setSelectedAddressId(defaultAddr._id);
      setShipping({
        name: userName || "",
        phone: toTenDigits(defaultAddr.mobile || userMobile),
        address: defaultAddr.addressLine1 || "",
        city: defaultAddr.city || "",
        state: defaultAddr.state || "",
        pincode: defaultAddr.pincode || "",
      });
      setIsAddingNew(false);
    } else if (isAuthenticated() && addresses && addresses.length === 0) {
      setIsAddingNew(true);
    }
  }, [addresses, isAuthenticated, userName, userMobile, selectedAddressId]);

  // Redirect to login if not authenticated, also when the session ends on this page
  useEffect(() => {
    if (!loggedIn) {
      navigate("/user/login?redirect=checkout", { replace: true });
      addToast("Please login to continue", "error")
    } else {
      // Pre-fill user data name
      setShipping((prev) => ({
        ...prev,
        name: userName || "",
        phone: toTenDigits(userMobile) || prev.phone,
      }));

      fetchAddressesAndSetDefault();
    }
  }, [loggedIn, userName, userMobile, navigate]);

  // Items that can't go to the chosen address are explained on the cart page. The cart passes
  // the ones already shown there, so only newly restricted items send the customer back.
  const reviewedRestricted: string[] = routeState?.reviewedRestricted || [];
  const needsCartReview =
    !searchParams.get("order_id") &&
    items.some(
      (item) =>
        item.selected !== false &&
        isItemRestricted(item) &&
        !reviewedRestricted.includes(item.productId),
    );

  useEffect(() => {
    if (!needsCartReview) return;
    addToast(restrictedItemsMessage(deliveryAddress), "warning");
    navigate("/cart", { replace: true });
  }, [needsCartReview]);

  const handleAddressSelect = (addr: any) => {
    setSelectedAddressId(addr._id);
    setDeliveryAddressId(addr._id);
    setShipping({
      name: userName || "",
      phone: toTenDigits(addr.mobile || userMobile),
      address: addr.addressLine1 || "",
      city: addr.city || "",
      state: addr.state || "",
      pincode: addr.pincode || "",
    });
    setIsAddingNew(false);
    setEditingAddressId(null);
  };

  // Drop unsaved form values, so the order ships to the selected address
  const handleCancelAddressForm = () => {
    setIsAddingNew(false);
    setEditingAddressId(null);
    const selectedAddr = addresses?.find((a: any) => a._id === selectedAddressId);
    if (selectedAddr) handleAddressSelect(selectedAddr);
  };

  const handleEditAddress = (addr: any) => {
    setEditingAddressId(addr._id);
    setAddressLabel(addr.type || "Home");
    setCustomLabel(
      addr.type && !["Home", "Work"].includes(addr.type) ? addr.type : "",
    );
    setShipping({
      name: userName || "",
      phone: toTenDigits(addr.mobile),
      address: addr.addressLine1 || "",
      city: addr.city || "",
      state: addr.state || "",
      pincode: addr.pincode || "",
    });
    setIsAddingNew(true);
  };

  const handleDeleteAddress = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this address?")) return;

    try {
      const res = await userAPI.deleteAddress(id);
      if (res.success) {
        await syncProfile();
        if (selectedAddressId === id) {
          setSelectedAddressId(null);
        }
      }
    } catch (error) {
      console.error("Error deleting address:", error);
    }
  };

  const handleAddNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipping.phone || shipping.phone.length !== 10) {
      addToast("Phone number must be exactly 10 digits.", "error");
      return;
    }

    if (!shipping.name?.trim()) {
      addToast("Recipient's name is required.", "error");
      return;
    }

    if (!shipping.address?.trim() || !shipping.pincode?.trim()) {
      addToast("Full address and pincode are required.", "error");
      return;
    }

    setIsProcessing(true);
    try {
      const label = addressLabel === "Other" ? (customLabel || "Other") : addressLabel;
      const addressData = {
        type: label || "Home",
        name: shipping.name.trim(),
        addressLine1: shipping.address.trim(),
        city: shipping.city?.trim() || "",
        state: shipping.state?.trim() || "",
        pincode: shipping.pincode.trim(),
        mobile: shipping.phone.trim(),
        countryCode: "+91",
        country: "India",
        isDefault: !editingAddressId && addresses.length === 0,
      };

      let res: any;
      if (editingAddressId) {
        res = await userAPI.updateAddress(editingAddressId, addressData);
      } else {
        res = await userAPI.addAddress(addressData);
      }

      if (res && res.success) {
        await syncProfile();

        setIsAddingNew(false);
        setEditingAddressId(null);

        // Auto-select newly saved address
        const savedAddresses = res.data?.addresses || [];
        const savedAddr = editingAddressId
          ? savedAddresses.find((a: any) => a._id === editingAddressId)
          : savedAddresses[savedAddresses.length - 1];
        if (savedAddr?._id) {
          setSelectedAddressId(savedAddr._id);
          setDeliveryAddressId(savedAddr._id);
        }

        addToast(
          editingAddressId ? "Address updated successfully!" : "New address added successfully!",
          "success"
        );
      } else {
        addToast(res?.message || "Failed to save address", "error");
      }
    } catch (error: any) {
      console.error("Error saving address:", error);
      addToast(error?.response?.data?.message || "Error saving address. Please try again.", "error");
    } finally {
      setIsProcessing(false);
    }
  };

  // Orders can't go ahead without a mobile number for the delivery address
  const ensureDeliveryPhone = () => {
    if (isTenDigitMobile(shipping.phone)) return true;
    addToast("Please add a mobile number for this delivery address.", "error");
    const selectedAddr = addresses?.find((a: any) => a._id === selectedAddressId);
    if (selectedAddr) handleEditAddress(selectedAddr);
    setStep("shipping");
    return false;
  };

  const handleShippingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureDeliveryPhone()) return;
    setStep("payment");
  };



  const detectLocation = () => {
    if (!navigator.geolocation) {
      addToast("Geolocation is not supported by your browser", "error");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const geoResp = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
          );
          const geoData = await geoResp.json();
          const locationName = `${geoData.city || geoData.locality || "Unknown City"}, ${geoData.principalSubdivision || ""}`;
          setGpsCoords(`${locationName} (${latitude}, ${longitude})`);

          setShipping((prev) => ({
            ...prev,
            city: geoData.city || prev.city,
            state: geoData.principalSubdivision || prev.state,
            pincode: geoData.postcode || prev.pincode,
          }));
        } catch {
          setGpsCoords(`${latitude}, ${longitude}`);
        }
        setIsLocating(false);
      },
      () => {
        addToast("Unable to retrieve your location", "error");
        setIsLocating(false);
      },
    );
  };

  const handleOnlinePayment = async () => {
    if (isProcessing) return;
    if (!ensureDeliveryPhone()) return;
    setIsProcessing(true);

    try {
      const selectedAddr = addresses?.find((a: any) => a._id === selectedAddressId);
      // 1. Construct the Order data payload
      const orderData = {
        items: selectedItems.map((item) => ({
          productId: item.productId,
          productName: getProduct(item.productId)?.name,
          productImage: getProduct(item.productId)?.image,
          quantity: item.quantity,
          price: item.price,
          weight: item.weight,
        })),
        orderAmount: subtotal,
        discount,
        couponName: isCouponApplied ? appliedCoupon : undefined,
        deliveryCharge: deliveryCharge,
        taxAmount: taxAmount,
        finalAmount: total,
        shippingAddress: {
          type: (selectedAddr?.type || addressLabel || "home").toLowerCase(),
          name: shipping.name || userName || "Customer",
          addressLine1: shipping.address || selectedAddr?.addressLine1 || "",
          addressLine2: selectedAddr?.addressLine2 || "",
          landmark: selectedAddr?.landmark || "",
          city: shipping.city || selectedAddr?.city || "",
          state: shipping.state || selectedAddr?.state || "",
          pincode: shipping.pincode || selectedAddr?.pincode || "",
          mobile: toTenDigits(shipping.phone || selectedAddr?.mobile),
          country: selectedAddr?.country || "India",
        },
      };

      // 2. Call backend session endpoint
      const response = await orderAPI.createOrder(orderData);

      if (response.success && response.data && response.data.data) {
        const { payment_session_id, order_id } = response.data.data;
        
        // 3. Save pending metadata to localStorage
        localStorage.setItem("lepondy_pending_order", JSON.stringify(orderData));

        // 4. Trigger Cashfree SDK
        const cashfreeMode = import.meta.env.VITE_CASHFREE_ENV === "PROD" ? "production" : "sandbox";
        const cashfree = new window.Cashfree({ mode: cashfreeMode });
        
        cashfree.checkout({
          paymentSessionId: payment_session_id,
          redirectTarget: "_self",
        });
      } else {
        addToast(response.message || "Failed to initiate online payment session.", "error");
      }
    } catch (err: any) {
      console.error("Online Payment Error:", err);
      addToast(err.message || "Could not connect to online payment gateway.", "error");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!loggedIn) return null; // Redirecting to login

  if (
    selectedItems.length === 0 &&
    step !== "confirmation" &&
    !searchParams.get("order_id")
  ) {
    return <EmptyCart />;
  }

  return (
    <div className="min-h-screen bg-bg-cream-light py-12">
      <div className="container mx-auto px-4 max-w-6xl">
        {isServerDown && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 px-5 py-4 rounded-2xl mb-8 flex items-start gap-3 shadow-sm">
            <span className="text-xl leading-none">⚠️</span>
            <div>
              <p className="font-bold text-sm">Checkout Offline</p>
              <p className="text-xs text-amber-700 mt-1">
                The database server is currently offline. Order placements, address creation, and checkout processes are temporarily disabled until the connection is restored.
              </p>
            </div>
          </div>
        )}
        {/* Progress Steps */}
        <div className="flex justify-center mb-12">
          <div className="flex items-center gap-4">
            {["shipping", "payment", "confirmation"].map((s, i) => (
              <div key={s} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    step === s
                      ? "bg-brand-green text-white"
                      : ["shipping", "payment", "confirmation"].indexOf(step) >
                          i
                        ? "bg-brand-gold text-text-primary"
                        : "bg-gray-200 text-gray-500"
                  }`}
                >
                  {i + 1}
                </div>
                {i < 2 && (
                  <div
                    className={`w-12 h-1 ${
                      ["shipping", "payment", "confirmation"].indexOf(step) > i
                        ? "bg-brand-gold"
                        : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Step 1: Shipping */}
            {step === "shipping" && (
              <div className="space-y-6">
                {/* Address Selection Section */}
                {/* Address Selection Section */}
                {!isAddingNew && (
                  <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h2 className="text-2xl font-bold text-text-primary mb-1">
                          Select Delivery Address
                        </h2>
                        <p className="text-sm text-gray-500">
                          Choose where you'd like your order delivered
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {addresses && addresses.length > 0 ? (
                        addresses.map((addr: any) => (
                          <div
                            key={addr._id}
                            onClick={() => handleAddressSelect(addr)}
                            className={`relative p-6 rounded-2xl border-2 transition-all cursor-pointer group ${
                              selectedAddressId === addr._id
                                ? "border-brand-gold bg-brand-gold/5 shadow-md"
                                : "border-gray-100 hover:border-gray-200 bg-white"
                            }`}
                          >
                            <div className="absolute top-4 right-4 flex gap-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditAddress(addr);
                                }}
                                className="p-1.5 bg-white rounded-full shadow-sm text-gray-400 hover:text-brand-gold hover:scale-110 transition-all border border-gray-100"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) =>
                                  handleDeleteAddress(e, addr._id)
                                }
                                className="p-1.5 bg-white rounded-full shadow-sm text-gray-400 hover:text-red-500 hover:scale-110 transition-all border border-gray-100"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              {selectedAddressId === addr._id && (
                                <div className="bg-brand-gold text-text-primary p-1 rounded-full shadow-sm">
                                  <Check className="w-4 h-4" />
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-3 mb-4">
                              <div
                                className={`p-2 rounded-lg ${selectedAddressId === addr._id ? "bg-brand-gold text-text-primary" : "bg-gray-100 text-gray-400 group-hover:bg-gray-200"}`}
                              >
                                {(addr.type || "").toLowerCase() === "home" ? (
                                  <Home className="w-4 h-4" />
                                ) : (addr.type || "").toLowerCase() ===
                                  "work" ? (
                                  <Briefcase className="w-4 h-4" />
                                ) : (
                                  <MapPin className="w-4 h-4" />
                                )}
                              </div>
                              <span className="font-bold text-[10px] uppercase tracking-wider text-gray-400">
                                {addr.type || "Home"}
                              </span>
                            </div>

                            <div className="space-y-1">
                              <p className="font-bold text-text-primary">
                                {userName}
                              </p>
                              <p className="text-sm text-gray-600 leading-relaxed line-clamp-2 pr-12">
                                {addr.addressLine1}
                              </p>
                              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-tight">
                                {addr.city}, {addr.state} - {addr.pincode}
                              </p>
                              {isTenDigitMobile(addr.mobile) ? (
                                <p className="text-sm font-black text-brand-green mt-3 flex items-center gap-2">
                                  <Phone className="w-3 h-3" />
                                  +91 {toTenDigits(addr.mobile)}
                                </p>
                              ) : (
                                <p className="text-xs font-bold text-red-500 mt-3 flex items-center gap-2">
                                  <Phone className="w-3 h-3" />
                                  Mobile number missing. Edit to add one.
                                </p>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="md:col-span-2 text-center py-12 bg-bg-cream-light rounded-2xl border border-dashed border-gray-200">
                          <p className="text-gray-400 font-medium mb-4">
                            No addresses saved yet.
                          </p>
                          <button
                            onClick={() => setIsAddingNew(true)}
                            className="inline-flex items-center gap-2 bg-white text-brand-green px-6 py-3 rounded-xl font-bold shadow-sm hover:shadow-md transition-all border border-gray-100"
                          >
                            <Plus className="w-5 h-5" />
                            Add Your First Address
                          </button>
                        </div>
                      )}

                      {/* Add New Address Card (Ghost) */}
                      {addresses && addresses.length > 0 && (
                        <div
                          onClick={() => {
                            setEditingAddressId(null);
                            setShipping({
                              name: userName || "",
                              phone: toTenDigits(userMobile),
                              address: "",
                              city: "",
                              state: "",
                              pincode: "",
                            });
                            setIsAddingNew(true);
                          }}
                          className="p-6 rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-3 text-gray-400 hover:border-brand-gold hover:text-brand-gold hover:bg-brand-gold/5 transition-all cursor-pointer min-h-[180px]"
                        >
                          <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center border border-gray-100">
                            <Plus className="w-6 h-6" />
                          </div>
                          <span className="font-bold text-sm">
                            Add New Address
                          </span>
                        </div>
                      )}
                    </div>

                    {addresses && addresses.length > 0 && (
                      <div className="mt-8 pt-6 border-t border-gray-50">
                        <button
                          disabled={isServerDown}
                          onClick={() => {
                            if (!selectedAddressId) {
                              addToast("Please select a delivery address.", "error");
                              return;
                            }
                            if (!ensureDeliveryPhone()) return;
                            setStep("payment");
                          }}
                          className={`w-full py-4 text-lg flex items-center justify-center gap-2 group rounded-xl font-bold transition-all ${
                            isServerDown
                              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                              : "btn btn-primary"
                          }`}
                        >
                          Review Order
                          <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Add/Edit Address Form Section */}
                {isAddingNew && (
                  <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h2 className="text-2xl font-bold text-text-primary mb-1">
                          {editingAddressId
                            ? "Edit Delivery Address"
                            : "Add Delivery Address"}
                        </h2>
                        <p className="text-sm text-gray-500">
                          {editingAddressId
                            ? "Modify your shipping details"
                            : "Enter your shipping details below"}
                        </p>
                      </div>
                      <button
                        onClick={handleCancelAddressForm}
                        className="p-2 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-full transition-all"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <form onSubmit={handleAddNewAddress} className="space-y-6">
                      {/* Address Type Selector */}
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-3">
                          Address Type
                        </label>
                        <div className="flex flex-wrap gap-3">
                          {[
                            { id: "Home", icon: Home },
                            { id: "Work", icon: Briefcase },
                            { id: "Other", icon: MapPin },
                          ].map((type) => (
                            <button
                              key={type.id}
                              type="button"
                              onClick={() => setAddressLabel(type.id)}
                              className={`flex items-center gap-2 px-6 py-3 rounded-xl border-2 font-bold transition-all ${
                                addressLabel === type.id
                                  ? "border-brand-green bg-brand-green text-white shadow-lg shadow-brand-green/10"
                                  : "border-gray-100 bg-bg-cream-light text-gray-500 hover:border-gray-200"
                              }`}
                            >
                              <type.icon className="w-4 h-4" />
                              {type.id}
                            </button>
                          ))}
                        </div>

                        {addressLabel === "Other" && (
                          <div className="mt-4 animate-in fade-in slide-in-from-top-2">
                            <input
                              type="text"
                              placeholder="e.g., Friend's Place, Gym"
                              value={customLabel}
                              onChange={(e) => setCustomLabel(e.target.value)}
                              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-gold outline-none"
                              required
                            />
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">
                            Full Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={shipping.name}
                            onChange={(e) =>
                              setShipping({ ...shipping, name: e.target.value })
                            }
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-gold outline-none transition-all"
                            placeholder="Recipient's Name"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">
                            Phone Number *
                          </label>
                          <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">
                              +91
                            </span>
                            <input
                              type="tel"
                              required
                              maxLength={10}
                              value={shipping.phone}
                              onChange={(e) =>
                                setShipping({
                                  ...shipping,
                                  phone: e.target.value.replace(/\D/g, ""),
                                })
                              }
                              className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-gold outline-none transition-all"
                              placeholder="9876543210"
                            />
                          </div>
                          {savedNumbers.length > 0 && (
                            <div className="mt-2">
                              <p className="text-[10px] font-bold text-gray-400 mb-1.5">
                                Saved numbers. Or type a new one, e.g. when ordering for someone else.
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {savedNumbers.map((num) => (
                                  <button
                                    key={num}
                                    type="button"
                                    onClick={() => setShipping({ ...shipping, phone: num })}
                                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-all ${
                                      shipping.phone === num
                                        ? "bg-brand-green text-white border-brand-green"
                                        : "bg-white text-gray-600 border-gray-200 hover:border-brand-gold"
                                    }`}
                                  >
                                    +91 {num}
                                    {num === toTenDigits(userMobile) ? " (you)" : ""}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <label className="block text-xs font-black text-gray-400 uppercase tracking-widest">
                              Auto-fill Location
                            </label>
                            <button
                              type="button"
                              onClick={detectLocation}
                              disabled={isLocating}
                              className={`text-[10px] font-black uppercase tracking-widest flex items-center gap-1 transition-all ${isLocating ? "text-gray-300" : "text-[#FAB519] hover:text-brand-green"}`}
                            >
                              <Navigation
                                className={`w-3 h-3 ${isLocating ? "animate-pulse" : ""}`}
                              />
                              {isLocating ? "Detecting..." : "Use GPS"}
                            </button>
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">
                            Full Address *
                          </label>
                          <textarea
                            required
                            rows={3}
                            value={shipping.address}
                            onChange={(e) =>
                              setShipping({
                                ...shipping,
                                address: e.target.value,
                              })
                            }
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-gold outline-none transition-all"
                            placeholder="Flat/House No., Building, Apartment, Street"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">
                            City *
                          </label>
                          <input
                            type="text"
                            required
                            value={shipping.city}
                            onChange={(e) =>
                              setShipping({ ...shipping, city: e.target.value })
                            }
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-gold outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">
                            State *
                          </label>
                          <input
                            type="text"
                            required
                            value={shipping.state}
                            onChange={(e) =>
                              setShipping({
                                ...shipping,
                                state: e.target.value,
                              })
                            }
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-gold outline-none"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">
                            Pincode *
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={6}
                            value={shipping.pincode}
                            onChange={(e) =>
                              setShipping({
                                ...shipping,
                                pincode: e.target.value.replace(/\D/g, ""),
                              })
                            }
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-gold outline-none"
                            placeholder="605001"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-4">
                        <button
                          type="submit"
                          disabled={isProcessing || isServerDown}
                          className={`w-full py-4 text-lg font-bold rounded-xl transition-all ${
                            isProcessing || isServerDown
                              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                              : "btn btn-primary shadow-xl shadow-brand-green/10"
                          }`}
                        >
                          {isProcessing
                            ? "Saving..."
                            : editingAddressId
                              ? "Update & Use Address"
                              : "Save & Use this Address"}
                        </button>

                        <button
                          type="button"
                          onClick={handleCancelAddressForm}
                          className="w-full py-2 text-sm font-bold text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          Cancel and Go Back
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Payment (Repurposed as Review) */}
            {step === "payment" && (
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                <h2
                  className="text-2xl font-bold mb-6 text-text-primary"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  Order Review
                </h2>

                <div className="mb-8 p-6 bg-bg-cream-light rounded-2xl text-left">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">
                        Ship to
                      </p>
                      <p className="font-bold text-text-primary">
                        {shipping.name}
                      </p>
                      <p className="text-sm text-text-secondary leading-relaxed">
                        {shipping.address}
                        <br />
                        {shipping.city}, {shipping.state} - {shipping.pincode}
                      </p>
                      <p className="text-sm font-black text-brand-green mt-2 flex items-center gap-2">
                        <Phone className="w-3 h-3" />
                        {shipping.phone}
                      </p>
                    </div>
                    <button
                      onClick={() => setStep("shipping")}
                      className="text-brand-green text-sm font-bold hover:underline"
                    >
                      Change
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-5 rounded-2xl border border-gray-200 bg-bg-cream-light/30 text-left mb-6">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-xl">💳</span>
                      <p className="font-bold text-text-primary">Pay Online Securely</p>
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Pay with Credit/Debit Card, UPI, NetBanking, or Wallet using Cashfree Payments.
                    </p>
                  </div>

                  <button
                    onClick={handleOnlinePayment}
                    disabled={isProcessing || isServerDown}
                    className={`w-full py-4 rounded-xl text-lg font-bold transition-all flex items-center justify-center gap-3 ${
                      isProcessing || isServerDown
                        ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                        : "bg-brand-green text-white hover:bg-brand-green-dark shadow-lg shadow-brand-green/10"
                    }`}
                  >
                    {isProcessing
                      ? "Processing Payment..."
                      : `Pay Online (₹${total.toLocaleString()})`}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Confirmation */}
            {step === "confirmation" && (
              <div className="bg-white p-12 rounded-2xl shadow-sm border border-gray-100 text-center">
                <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-8 animate-bounce-slow">
                  <svg
                    className="w-12 h-12 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <h1
                  className="text-4xl font-black mb-4 text-text-primary"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  Deliciously Done!
                </h1>
                <p className="text-lg text-text-secondary mb-8">
                  Thank you, {userName}. Your order{" "}
                  <strong>{orderResult?.orderId}</strong> is confirmed.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10 text-left">
                  <div className="bg-bg-cream-light p-6 rounded-2xl">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
                      Notification Sent to
                    </p>
                    <p className="font-bold text-brand-green">{userEmail}</p>
                  </div>
                  <div className="bg-bg-cream-light p-6 rounded-2xl">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
                      Shipping Target
                    </p>
                    <p className="font-bold text-[#FAB519]">
                      {shipping.city}, {shipping.state}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link to={`/thank-you?order_id=${orderResult?.orderId || ""}`} className="btn btn-primary px-8">
                    View Full Order Details & Receipt
                  </Link>
                  <Link to="/orders" className="btn btn-secondary px-8">
                    My Orders
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          {step !== "confirmation" && (
            <div className="lg:col-span-1">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 sticky top-24">
                <h3
                  className="font-bold text-lg mb-6 text-text-primary"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  Your Basket
                </h3>

                <div className="max-h-64 overflow-y-auto pr-2 custom-scrollbar space-y-4 mb-6">
                  {selectedItems.map((item, i) => {
                    const product = getProduct(item.productId);
                    if (!product) return null;
                    return (
                      <div key={i} className="flex gap-4">
                        <div className="w-16 h-16 bg-bg-cream-light rounded-xl overflow-hidden flex-shrink-0">
                          <img
                            src={cdnImage(product.image, 200)}
                            alt={productDisplayName(product.id, product.name)}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-sm text-text-primary line-clamp-1">
                            {productDisplayName(product.id, product.name)}
                          </p>
                          <p className="text-[10px] font-bold text-text-secondary">
                            {item.weight} × {item.quantity}
                          </p>
                          <p className="text-sm font-black text-brand-green">
                            ₹{(item.price * item.quantity).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Cost Breakdown Details */}
                <div className="border-t border-gray-100 pt-6 space-y-3">
                  <div className="flex justify-between text-sm text-text-secondary">
                    <span>Subtotal</span>
                    <span className="font-bold text-text-primary">
                      ₹{subtotal.toLocaleString()}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-sm text-emerald-600 font-bold bg-emerald-50/60 px-3 py-2 rounded-lg border border-emerald-100">
                      <span className="flex items-center gap-1.5">
                        <Tag size={14} className="text-emerald-600 shrink-0" />
                        <span>Discount ({appliedCoupon})</span>
                      </span>
                      <span>-₹{discount.toLocaleString()}</span>
                    </div>
                  )}
                  {returningNote && (
                    <p className="text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200">
                      {returningNote}
                    </p>
                  )}
                  <div className="flex justify-between text-sm text-text-secondary items-center">
                    <div className="flex items-center gap-1.5">
                      <span>Delivery</span>
                      <div className="relative inline-block">
                        <button
                          onMouseEnter={() => setShowTooltip(!showTooltip)}
                          onMouseLeave={() => setShowTooltip(!showTooltip)}
                          className="w-4 h-4 rounded-full border border-gray-300 flex items-center justify-center text-[10px] text-gray-500 hover:border-brand-green hover:text-brand-green transition-colors"
                          title="Click for info"
                        >
                          i
                        </button>
                        {showTooltip && (
                          <div className="absolute bottom-full left-0 mb-2 p-3 bg-gray-900 text-white text-[11px] rounded-xl shadow-xl w-64 z-50 leading-relaxed animate-in fade-in zoom-in slide-in-from-bottom-2">
                            <div className="relative">
                              We are packing your order with specialized
                              packaging and trying to deliver you without 0%
                              quality loss.
                              <div className="absolute -bottom-4 left-1 w-2 h-2 bg-gray-900 rotate-45" />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="font-bold text-text-primary">
                      ₹{deliveryCharge.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm text-text-secondary">
                    <div className="flex items-center gap-1.5">
                      <span>Tax and Charges</span>
                      <div className="relative inline-block">
                        <button
                          onMouseEnter={() => setShowTooltipTax(!showTooltipTax)}
                          onMouseLeave={() => setShowTooltipTax(!showTooltipTax)}
                          className="w-4 h-4 rounded-full border border-gray-300 flex items-center justify-center text-[10px] text-gray-500 hover:border-brand-green hover:text-brand-green transition-colors"
                          title="Click for info"
                        >
                          i
                        </button>
                        {showTooltipTax && (
                          <div className="absolute bottom-full left-0 mb-2 p-3 bg-gray-900 text-white text-[11px] rounded-xl shadow-xl w-64 z-50 leading-relaxed animate-in fade-in zoom-in slide-in-from-bottom-2">
                            <div className="relative">
                            payment and tax charges
                              <div className="absolute -bottom-4 left-1 w-2 h-2 bg-gray-900 rotate-45" />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="font-bold text-text-primary">
                      ₹{taxAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between font-black text-xl pt-4 border-t border-gray-100 text-text-primary">
                    <span>Total</span>
                    <span className="text-brand-green">
                      ₹{total.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
