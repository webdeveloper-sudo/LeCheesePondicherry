const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/.+)$/;

/**
 * Asks Cloudinary for a copy no wider than `width`, in the lightest format and quality the
 * browser supports. Uploaded product photos are 3000px wide, far more than a card needs.
 * Any other URL is returned as it is.
 */
export function cdnImage<T extends string | undefined | null>(src: T, width: number): T {
  if (!src) return src;
  return src.replace(CLOUDINARY_UPLOAD, `$1f_auto,q_auto,c_limit,w_${width}/$2`) as T;
}
