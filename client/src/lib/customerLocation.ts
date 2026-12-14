import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import type { DeliveryLocation } from "./deliveryRules";

const GPS_KEY = "lepondy_real_location";
/** Fired by the top bar when the GPS location changes */
export const LOCATION_EVENT = "lepondy:location";

export interface CustomerLocation extends DeliveryLocation {
  /** "address" is a saved delivery address; "gps" is only where the browser is */
  source: "address" | "gps";
}

function readGpsLocation(): DeliveryLocation | null {
  try {
    const saved = JSON.parse(localStorage.getItem(GPS_KEY) || "null");
    return saved?.pincode ? { city: saved.district, state: saved.state, pincode: saved.pincode } : null;
  } catch {
    return null;
  }
}

/** Where the customer's order would go: their delivery address, or else their GPS location. */
export function useCustomerLocation(): CustomerLocation | null {
  const { deliveryAddress } = useCart();
  const [gps, setGps] = useState(readGpsLocation);

  useEffect(() => {
    const update = () => setGps(readGpsLocation());
    window.addEventListener(LOCATION_EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(LOCATION_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  if (deliveryAddress) {
    const { city, state, pincode } = deliveryAddress;
    return { city, state, pincode, source: "address" };
  }
  return gps ? { ...gps, source: "gps" } : null;
}
