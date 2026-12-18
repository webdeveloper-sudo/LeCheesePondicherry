import { useState, useEffect, useRef } from "react";
import FlashSaleBanner from "@/components/FlashSaleBanner";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import ScrollToTop from "@/components/ScrollToTop";
import RouteTracker from "@/components/RouteTracker";
import ChatBot from "@/components/ChatBot";
import FreshCheesePopup from "@/components/FreshCheesePopup";
import DecorativeWrapper from "@/components/DecorativeWrapper";
import LoaderComponent from "@/components/Loader";
import ToastContainer from "@/components/ToastContainer";
import { CartProvider } from "@/context/CartContext";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { SHOP_PATH } from "@/seo/seoConfig";
import { API_BASE_URL } from "@/config";

import HomePage from "@/pages/HomePage";
import AboutPage from "@/pages/AboutPage";
import ShopPage from "@/pages/products/AllProductsShopPage";
import CartPage from "@/pages/CartPage";
import CheckoutPage from "@/pages/CheckoutPage";
import ContactPage from "@/pages/Contact";
import FaqPage from "@/pages/FaqPage";
import GiftsPage from "@/pages/GiftsPage";
import PrivacyPage from "@/pages/PrivacyPage";
import ProcessPage from "@/pages/ProcessPage";
import ProductPage from "@/pages/products/SingleProductPage";
import RefundPolicyPage from "@/pages/RefundPolicyPage";
import ShippingPolicyPage from "@/pages/ShippingPolicyPage";
import TermsPage from "@/pages/TermsPage";
import UserLoginPage from "@/app/user/login/page";
import UserDashboardPage from "@/app/user/page";
import WholesalePage from "@/pages/WholeSale";
import DummyPage from "@/app/dummy/page";

import WishlistPage from "@/pages/WishListPage";
import EditUserProfile from "./pages/user/EditUserProfile";
import AllBlogs from "./pages/blogs/AllBlogs";
import SingleBlogDetails from "./pages/blogs/SingleBlogDetails";
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import OrderStatusPage from "./pages/OrderStatusPage";
import ThankYouPage from "./pages/ThankYouPage";
import YourOrders from "./pages/user/YourOrders";
import NotFoundPage from "./pages/NotFoundPage";
import ReturnPolicyPage from "./pages/ReturnPolicyPage";
import OurFacilityPage from "./pages/portfolio/OurFacility";
import GalleryPage from "./pages/portfolio/Gallery";
import TestimonialsPage from "./pages/portfolio/TestimonialsPage";
import AchievementsPage from "./pages/portfolio/Achievements";
import CheeseCookingChallengePage from "@/pages/challenge/CheeseCookingChallengePage";
import CookingChallengeLeaderboardPage from "@/pages/challenge/CookingChallengeLeaderboardPage";

export default function App() {
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith("/admin");
  const [isRouting, setIsRouting] = useState(false);
  const [settings, setSettings] = useState<any>(null);

  // The header is position: fixed, so the space under it has to match its real
  // height (top bar, flash sale banner, nav). Measure it instead of guessing.
  const headerSpacerRef = useRef<HTMLDivElement>(null);
  const [headerHeight, setHeaderHeight] = useState<number | null>(null);

  useEffect(() => {
    if (isAdminPath) return;
    const header = headerSpacerRef.current?.querySelector("header");
    if (!header) return;
    const update = () => setHeaderHeight(header.getBoundingClientRect().height);
    update();
    // ResizeObserver is missing in jsdom (tests) and very old browsers; fall back to window resize
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, [isAdminPath]);

  useEffect(() => {
    setIsRouting(true);
    const timer = setTimeout(() => {
      setIsRouting(false);
    }, 200);

    return () => clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    if (isAdminPath) return;
    const fetchSettings = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/settings`);
        const result = await response.json();
        if (result.success) {
          setSettings(result.data);
        }
      } catch (error) {
        console.error("Error fetching settings in App:", error);
      }
    };
    fetchSettings();
  }, [location.pathname, isAdminPath]);

  const isFlashSaleActive = settings?.flashSaleEnabled && settings.validTime && new Date() < new Date(settings.validTime);

  return (
    <CartProvider>
      {/* {isRouting && <LoaderComponent fullScreen={true} size="lg" label="Loading..." />} */}
      {!isAdminPath && (
        <div
          ref={headerSpacerRef}
          className={isFlashSaleActive
            ? "mb-[160px] sm:mb-[180px] md:mb-[185px]"
            : "mb-[110px] sm:mb-[130px] md:mb-[135px]"
          }
          style={headerHeight !== null ? { marginBottom: headerHeight } : undefined}
        >
          <Header settings={settings} isFlashSaleActive={!!isFlashSaleActive} />
        </div>
      )}
      <ScrollToTop />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/cheese-cooking-challenge" element={<CheeseCookingChallengePage />} />
          <Route path="/cheese-cooking-challenge/leaderboard" element={<CookingChallengeLeaderboardPage />} />
          <Route path="/cooking-challenge" element={<CheeseCookingChallengePage />} />
          <Route path="/cooking-challenge/leaderboard" element={<CookingChallengeLeaderboardPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path={SHOP_PATH} element={<ShopPage />} />
          <Route path="/shop" element={<Navigate to={{ pathname: SHOP_PATH, search: location.search }} replace />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/checkout/status" element={<OrderStatusPage />} />
          <Route path="/thank-you" element={<ThankYouPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/gifts" element={<GiftsPage />} />
          <Route path="/privacy-policy" element={<PrivacyPage />} />
          <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
          <Route path="/return-policy" element={<ReturnPolicyPage />} />
          <Route path="/return" element={<Navigate to="/return-policy" replace />} />
          <Route path="/process" element={<ProcessPage />} />
          <Route path="/products/:slug" element={<ProductPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
          <Route path="/stories" element={<AllBlogs />} />
          <Route path="/stories/:slug" element={<SingleBlogDetails />} />
          <Route path="/terms-of-service" element={<TermsPage />} />
          <Route path="/terms" element={<Navigate to="/terms-of-service" replace />} />
          <Route path="/portfolio/facility" element={<OurFacilityPage />} />
          <Route path="/portfolio/gallery" element={<GalleryPage />} />
          <Route path="/portfolio/testimonials" element={<TestimonialsPage />} />
          <Route path="/portfolio/achievements" element={<AchievementsPage />} />
          <Route path="/user/login" element={<UserLoginPage />} />
          <Route path="/wholesale" element={<WholesalePage />} />
          <Route path="/user" element={<UserDashboardPage />} />
          <Route path="/user/editprofile" element={<EditUserProfile />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/orders" element={<YourOrders />} />
          <Route path="/dummy" element={<DummyPage />} />
          <Route path="/admin" element={<AdminLoginPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          {/* 404 Page */}
          <Route path="*" element={<NotFoundPage />} />
          {/* Gifts landing and other legacy routes can be mapped here if needed */}
        </Routes>
      </main>
      <RouteTracker />
      {!isAdminPath && (
        <>
          <ChatBot />
          <FreshCheesePopup />
          <Footer />
        </>
      )}
      <ToastContainer top={isAdminPath ? 0 : headerHeight ?? 0} />
    </CartProvider>
  );
}
