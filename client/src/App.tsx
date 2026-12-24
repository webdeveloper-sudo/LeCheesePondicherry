import { lazy, Suspense, useState, useEffect, useRef } from "react";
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
import { Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { SHOP_PATH } from "@/seo/seoConfig";
import { API_BASE_URL } from "@/config";

import HomePage from "@/pages/HomePage";
import ShopPage from "@/pages/products/AllProductsShopPage";

// Every other page is downloaded only when it is opened
const AboutPage = lazy(() => import("@/pages/AboutPage"));
const CartPage = lazy(() => import("@/pages/CartPage"));
const CheckoutPage = lazy(() => import("@/pages/CheckoutPage"));
const ContactPage = lazy(() => import("@/pages/Contact"));
const FaqPage = lazy(() => import("@/pages/FaqPage"));
const GiftsPage = lazy(() => import("@/pages/GiftsPage"));
const PrivacyPage = lazy(() => import("@/pages/PrivacyPage"));
const ProcessPage = lazy(() => import("@/pages/ProcessPage"));
const ProductPage = lazy(() => import("@/pages/products/SingleProductPage"));
const RefundPolicyPage = lazy(() => import("@/pages/RefundPolicyPage"));
const ShippingPolicyPage = lazy(() => import("@/pages/ShippingPolicyPage"));
const TermsPage = lazy(() => import("@/pages/TermsPage"));
const UserLoginPage = lazy(() => import("@/app/user/login/page"));
const UserDashboardPage = lazy(() => import("@/app/user/page"));
const WholesalePage = lazy(() => import("@/pages/WholeSale"));
const DummyPage = lazy(() => import("@/app/dummy/page"));
const WishlistPage = lazy(() => import("@/pages/WishListPage"));
const EditUserProfile = lazy(() => import("./pages/user/EditUserProfile"));
const AllBlogs = lazy(() => import("./pages/blogs/AllBlogs"));
const SingleBlogDetails = lazy(() => import("./pages/blogs/SingleBlogDetails"));
const AdminLoginPage = lazy(() => import("./pages/admin/AdminLoginPage"));
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage"));
const OrderStatusPage = lazy(() => import("./pages/OrderStatusPage"));
const ThankYouPage = lazy(() => import("./pages/ThankYouPage"));
const YourOrders = lazy(() => import("./pages/user/YourOrders"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const ReturnPolicyPage = lazy(() => import("./pages/ReturnPolicyPage"));
const OurFacilityPage = lazy(() => import("./pages/portfolio/OurFacility"));
const GalleryPage = lazy(() => import("./pages/portfolio/Gallery"));
const TestimonialsPage = lazy(() => import("./pages/portfolio/TestimonialsPage"));
const AchievementsPage = lazy(() => import("./pages/portfolio/Achievements"));
const CheeseCookingChallengePage = lazy(() => import("@/pages/challenge/CheeseCookingChallengePage"));
const CookingChallengeLeaderboardPage = lazy(() => import("@/pages/challenge/CookingChallengeLeaderboardPage"));

/** Blog posts used to live under /stories, then /blogs. */
function OldBlogUrl() {
  const { slug } = useParams();
  return <Navigate to={slug ? `/blog/${slug}` : "/blog"} replace />;
}

export default function App() {
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith("/admin");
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

  // Fetch the pages shoppers usually open next, once the current one has settled
  useEffect(() => {
    if (isAdminPath || import.meta.env.MODE === "test") return;
    const timer = setTimeout(() => {
      Promise.all([import("@/pages/products/SingleProductPage"), import("@/pages/CartPage")]).catch(() => {});
    }, 4000);
    return () => clearTimeout(timer);
  }, [isAdminPath]);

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
        <Suspense fallback={<div className="min-h-screen"><LoaderComponent /></div>}>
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
          <Route path="/blog" element={<AllBlogs />} />
          <Route path="/blog/:slug" element={<SingleBlogDetails />} />
          {["/stories", "/journal", "/journals", "/blogs"].flatMap((old) => [
            <Route key={old} path={old} element={<OldBlogUrl />} />,
            <Route key={`${old}/:slug`} path={`${old}/:slug`} element={<OldBlogUrl />} />,
          ])}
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
        {/* Inside Suspense, so it runs after a lazy page has set its title */}
        <RouteTracker />
        </Suspense>
      </main>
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
