import { createRequire } from "node:module";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { DELIVERY_RULES, canDeliver, deliveryZones } from "./deliveryRules";

const server = createRequire(import.meta.url)(
  resolve(process.cwd(), "../server/utils/deliveryRules.js"),
);

const places = {
  chennai: { city: "Chennai", state: "Tamil Nadu", pincode: "600001" },
  puducherry: { city: "Puducherry", state: "Puducherry", pincode: "605001" },
  bangalore: { city: "Bengaluru", state: "Karnataka", pincode: "560001" },
  bangaloreRural: { city: "Bangalore", state: "Karnataka", pincode: "562157" },
  kolar: { city: "Kolar", state: "Karnataka", pincode: "563101" },
  mysore: { city: "Mysuru", state: "Karnataka", pincode: "570001" },
  kochi: { city: "Kochi", state: "Kerala", pincode: "682001" },
  hyderabad: { city: "Hyderabad", state: "Telangana", pincode: "500001" },
  vizag: { city: "Visakhapatnam", state: "Andhra Pradesh", pincode: "530001" },
  delhi: { city: "New Delhi", state: "Delhi", pincode: "110001" },
  mumbai: { city: "Mumbai", state: "Maharashtra", pincode: "400001" },
  goa: { city: "Panaji", state: "Goa", pincode: "403001" },
  textOnlyTamilNadu: { city: "Madurai", state: "Tamil Nadu", pincode: "" },
  textOnlyMumbai: { city: "Mumbai", state: "Maharashtra", pincode: "123" },
  pinBeatsText: { city: "Chennai", state: "Tamil Nadu", pincode: "400001" },
  unknown: {},
};

const southOnly = ["paneer", "pizzaella", "hallomi", "bocconcini", "mozzarella"];
const bangaloreAndTamilNadu = ["ricotta", "burrata"];

describe("deliveryRules", () => {
  it.each(["chennai", "puducherry", "bangalore", "bangaloreRural"] as const)(
    "delivers everything to %s",
    (place) => {
      for (const slug of [...southOnly, ...bangaloreAndTamilNadu, "baby-swiss"]) {
        expect(canDeliver(slug, places[place])).toBe(true);
      }
    },
  );

  it.each(["kolar", "mysore", "kochi", "hyderabad", "vizag"] as const)(
    "delivers South India products but not ricotta and burrata to %s",
    (place) => {
      for (const slug of southOnly) expect(canDeliver(slug, places[place])).toBe(true);
      for (const slug of bangaloreAndTamilNadu) expect(canDeliver(slug, places[place])).toBe(false);
    },
  );

  it.each(["delhi", "mumbai", "goa", "textOnlyMumbai", "pinBeatsText", "unknown"] as const)(
    "delivers only unrestricted products to %s",
    (place) => {
      for (const slug of [...southOnly, ...bangaloreAndTamilNadu]) {
        expect(canDeliver(slug, places[place])).toBe(false);
      }
      expect(canDeliver("baby-swiss", places[place])).toBe(true);
      expect(canDeliver("feta", places[place])).toBe(true);
    },
  );

  it("recognises the product page URLs and static ids", () => {
    for (const id of ["buy-paneer-online", "buy-pizza-cheese", "buy-halloumi-cheese", "paneer-cheese"]) {
      expect(canDeliver(id, places.mumbai)).toBe(false);
    }
  });

  it("matches the rules enforced by the server", () => {
    expect(server.DELIVERY_RULES).toEqual(DELIVERY_RULES);
    for (const place of Object.values(places)) {
      expect(server.deliveryZones(place)).toEqual(deliveryZones(place));
      for (const id of ["halloumi-cheese", "paneer-cheese", "burrata", "baby-swiss"]) {
        expect(server.canDeliver(id, place)).toBe(canDeliver(id, place));
      }
    }
  });
});
