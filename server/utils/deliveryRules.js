/**
 * Location rules for perishable products, enforced when a payment session is created.
 * Keep in step with client/src/lib/deliveryRules.ts (a client test compares the two).
 */

// Keyed by product slug. Products that are not listed here deliver everywhere.
const DELIVERY_RULES = {
  paneer: { only: ["south-india"], except: ["delhi"] },
  pizzaella: { only: ["south-india"], except: ["delhi"] },
  hallomi: { only: ["south-india"] },
  bocconcini: { only: ["south-india"], except: ["delhi"] },
  mozzarella: { only: ["south-india"], except: ["delhi"] },
  ricotta: { only: ["bangalore", "tamil-nadu"], except: ["delhi"] },
  burrata: { only: ["bangalore", "tamil-nadu"], except: ["delhi"] },
};

const lettersOnly = (value) => String(value || "").toLowerCase().replace(/[^a-z]/g, "");

// Static catalogue ids ("paneer-cheese", "halloumi-cheese") -> product slug
const toSlug = (value) => {
  const slug = String(value || "").toLowerCase().replace(/-cheese$/, "");
  return slug === "halloumi" ? "hallomi" : slug;
};

/**
 * The PIN code decides when it is valid, because city and state are typed by hand.
 * "tamil-nadu" includes Puducherry: its 605xxx PIN codes are shared with Tamil Nadu.
 */
const deliveryZones = ({ city, state, pincode } = {}) => {
  const cityText = lettersOnly(city);
  const stateText = lettersOnly(state);
  const inBangaloreCity = /bangalore|bengaluru/.test(cityText);
  const pin = String(pincode || "").replace(/\s/g, "");
  const zones = [];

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
};

const canDeliver = (slug, location) => {
  const key = toSlug(slug);
  const rule = Object.hasOwn(DELIVERY_RULES, key) ? DELIVERY_RULES[key] : null;
  if (!rule) return true;
  const zones = deliveryZones(location);
  return (
    rule.only.some((zone) => zones.includes(zone)) &&
    !(rule.except || []).some((zone) => zones.includes(zone))
  );
};

module.exports = { DELIVERY_RULES, deliveryZones, canDeliver };
