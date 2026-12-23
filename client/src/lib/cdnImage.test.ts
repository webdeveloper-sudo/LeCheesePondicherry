import { describe, expect, it } from "vitest";
import { cdnImage } from "./cdnImage";

describe("cdnImage", () => {
  it("resizes Cloudinary uploads and leaves every other URL alone", () => {
    expect(cdnImage("https://res.cloudinary.com/demo/image/upload/v17/shop/a_1.webp", 600)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_600/v17/shop/a_1.webp",
    );
    // Already resized
    const sized = "https://res.cloudinary.com/demo/image/upload/w_100/v17/a.webp";
    for (const src of [sized, "/assets/a.webp", "https://example.com/v17/a.jpg", ""]) expect(cdnImage(src, 600)).toBe(src);
    expect(cdnImage(undefined, 600)).toBeUndefined();
  });
});
