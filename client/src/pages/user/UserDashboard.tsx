"use client";

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useUserStore } from "@/store/useUserStore";
import { LogOut, Settings } from "lucide-react";
import { useCart } from "@/context/CartContext";
import Icon3D, { type Icon3DName } from "@/components/ui/Icon3D";
import YourPicks from "../../components/YourPicks";

export default function UserDashboard() {
  const navigate = useNavigate();
  const { uid, name, email, photoURL, logout, syncProfile, addresses, wishlistCount } =
    useUserStore();
  const { totalItems } = useCart();
  const [loading, setLoading] = useState(true);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [photoURL]);

  useEffect(() => {
    const init = async () => {
      if (!uid) {
        navigate("/user/login");
        return;
      }

      await syncProfile();
      setLoading(false);
    };

    init();
  }, [uid, navigate, syncProfile]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/user/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-cream-light">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-green"></div>
      </div>
    );

  const addressCount = addresses?.length || 0;
  const tiles: { to: string; icon: Icon3DName; title: string; text: string }[] = [
    { to: "/orders", icon: "package", title: "Your Orders", text: "Track and view past orders" },
    {
      to: "/cart",
      icon: "cart",
      title: "Your Cart",
      text: totalItems > 0 ? `${totalItems} ${totalItems === 1 ? "item" : "items"} waiting` : "Nothing in it yet",
    },
    {
      to: "/wishlist",
      icon: "heart",
      title: "Wishlist",
      text: wishlistCount > 0 ? `${wishlistCount} ${wishlistCount === 1 ? "cheese" : "cheeses"} saved` : "Save your favourites",
    },
    {
      to: "/user/editprofile",
      icon: "pin",
      title: "Addresses",
      text: addressCount > 0 ? `${addressCount} saved` : "Add a delivery address",
    },
  ];

  return (
    <div className="min-h-screen bg-bg-cream-light py-10 md:py-14">
      <div className="max-w-6xl mx-auto px-4">
        {/* Profile header */}
        <div className="soft-card p-6 md:p-8 flex flex-col md:flex-row items-center gap-6">
          <div className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-brand-gold/40 bg-brand-green text-white shrink-0 flex items-center justify-center text-3xl font-bold">
            {photoURL && !avatarError ? (
              <img
                src={photoURL}
                alt={name || "User"}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
              />
            ) : (
              name?.charAt(0).toUpperCase() || "U"
            )}
          </div>

          <div className="flex-1 min-w-0 max-w-full text-center md:text-left">
            <h1 className="text-3xl md:text-4xl text-text-primary">Welcome, {name}</h1>
            <p className="mt-1 text-text-secondary break-words">{email}</p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/user/editprofile"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-green text-white text-sm font-semibold hover:bg-brand-green-dark transition-colors"
            >
              <Settings size={16} /> Edit Profile
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-bg-cream text-sm font-semibold text-text-secondary hover:border-red-200 hover:text-red-600 transition-colors"
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>

        {/* Shortcuts */}
        <nav aria-label="Your account" className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
          {tiles.map((tile) => (
            <Link key={tile.title} to={tile.to} className="soft-card p-5 md:p-6">
              <Icon3D name={tile.icon} className="w-12 h-12 md:w-14 md:h-14" />
              <h2 className="mt-3 text-xl md:text-2xl text-text-primary">{tile.title}</h2>
              <p className="text-sm text-text-secondary">{tile.text}</p>
            </Link>
          ))}
        </nav>

        <div className="-mx-4">
          <YourPicks />
        </div>
      </div>
    </div>
  );
}
