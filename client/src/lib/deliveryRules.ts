/**
 * Location rules for perishable products.
 *
 * The server enforces the same rules when a payment session is created, so keep
 * server/utils/deliveryRules.js in step (deliveryRules.test.ts compares the two).
 */
import { resolveDbSlug } from "@/seo/seoConfig";

export type DeliveryZone = "south-india" | "tamil-nadu" | "bangalore" | "delhi";

export interface DeliveryLocation {
  city?: string;
  state?: string;
  pincode?: string;
}

interface DeliveryRule {
  /** Deliver only inside at least one of these zones. */
  only: DeliveryZone[];
  /** Never deliver inside these zones, even if `only` is widened later. */
  except?: DeliveryZone[];
}

/** Keyed by DB slug. Products that are not listed here deliver everywhere. */
export const DELIVERY_RULES: Record<string, DeliveryRule> = {
  paneer: { only: ["south-india"], except: ["delhi"] },
  pizzaella: { only: ["south-india"], except: ["delhi"] },
  hallomi: { only: ["south-india"] },
  bocconcini: { only: ["south-india"], except: ["delhi"] },
  mozzarella: { only: ["south-india"], except: ["delhi"] },
  ricotta: { only: ["bangalore", "tamil-nadu"], except: ["delhi"] },
  burrata: { only: ["bangalore", "tamil-nadu"], except: ["delhi"] },
};

const lettersOnly = (value?: string) => (value || "").toLowerCase().replace(/[^a-z]/g, "");

/**
 * The PIN code decides when it is valid, because city and state are typed by hand.
 * "tamil-nadu" includes Puducherry: its 605xxx PIN codes are shared with Tamil Nadu.
 */
export function deliveryZones({ city, state, pincode }: DeliveryLocation): DeliveryZone[] {
  const cityText = lettersOnly(city);
  const stateText = lettersOnly(state);
  const inBangaloreCity = /bangalore|bengaluru/.test(cityText);
  const pin = (pincode || "").replace(/\s/g, "");
  const zones: DeliveryZone[] = [];

  if (/^[1-9]\d{5}$/.test(pin)) {
    // 50 Telangana, 51-53 Andhra Pradesh, 56-59 Karnataka, 60-64 Tamil Nadu + Puducherry, 67-69 Kerala
    if (/^(5[0-3]|5[6-9]|6[0-4]|6[7-9])/.test(pin)) zones.push("south-india");
    if (/^6[0-4]/.test(pin)) zones.push("tamil-nadu");
    // 561/562 also cover neighbouring districts, so the city has to say Bangalore
    if (/^560/.test(pin) || (/^56[12]/.test(pin) && inBangaloreCity)) zones.push("bangalore");
    if (/^110/.test(pin)) zones.push("delhi");
    return zones;
  }

  const inTamilNadu =
    /tamilnadu|tamilandu|puducherry|pondicherry/.test(stateText) ||
    /puducherry|pondicherry/.test(cityText);
  if (inTamilNadu || inBangaloreCity || /kerala|karnataka|andhra|telangana/.test(stateText)) {
    zones.push("south-india");
  }
  if (inTamilNadu) zones.push("tamil-nadu");
  if (inBangaloreCity) zones.push("bangalore");
  if (/delhi/.test(stateText) || /delhi/.test(cityText)) zones.push("delhi");
  return zones;
}

/** `slugOrId` is any slug the site knows for the product (DB slug, SEO slug or alias). */
export function canDeliver(slugOrId: string, location: DeliveryLocation): boolean {
  const rule = DELIVERY_RULES[resolveDbSlug(slugOrId)];
  if (!rule) return true;
  const zones = deliveryZones(location);
  return (
    rule.only.some((zone) => zones.includes(zone)) &&
    !rule.except?.some((zone) => zones.includes(zone))
  );
}

/** Short name for messages: "Mumbai - 400001", or whichever part is known. */
export function locationLabel({ city, pincode }: DeliveryLocation): string {
  return [city?.trim(), pincode?.trim()].filter(Boolean).join(" - ") || "your location";
}

/** Toast shown when the customer is sent to the cart to review restricted items. */
export function restrictedItemsMessage(location: DeliveryLocation): string {
  return `Some items in your cart can't be delivered to ${locationLabel(location)}.`;
}
