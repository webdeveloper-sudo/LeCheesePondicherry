import { useState, useEffect, useRef } from "react";
import { Navigate, useParams } from "react-router-dom";
import { products as staticProducts, Product } from "@/data/products";
import ProductDetailClient from "@/components/ProductDetailClient";
import { FETCH_MODE, API_BASE_URL } from "@/config";
import axios from "axios";
import { Loader } from "lucide-react";
import { trackViewItem } from "@/lib/gtm";
import Seo from "@/components/Seo";
import {
  getProductSeo,
  productPath,
  registerProductUrlSlugs,
  resolveDbSlug,
} from "@/seo/seoConfig";

export default function ProductPage() {
  const { slug: urlSlug } = useParams<{ slug: string }>();
  // URLs use the admin-configured endpoint or SEO slug (e.g. buy-pizza-cheese); lookups use the DB slug.
  const slug = urlSlug ? resolveDbSlug(urlSlug) : urlSlug;
  const productSeo = getProductSeo(slug);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);

  useEffect(() => {
    // Static catalogue ids (e.g. "mozzarella-cheese") differ from DB slugs ("mozzarella"),
    // so compare both sides after resolving them to the DB slug.
    const loadStatic = (dbSlug?: string) => {
      const currentProduct = staticProducts.find(
        (p) => p.id === dbSlug || resolveDbSlug(p.id) === dbSlug,
      );
      if (currentProduct) {
        setProduct(currentProduct);
        setRelatedProducts(
          staticProducts.filter((p) => p.id !== currentProduct.id).slice(0, 4),
        );
      }
    };

    const fetchProductData = async () => {
      setLoading(true);
      try {
        if (FETCH_MODE === "static") {
          loadStatic(resolveDbSlug(urlSlug!));
        } else {
          // Dynamic Mode - fetch from DB
          try {
            const allRes = await axios.get(`${API_BASE_URL}/api/products`);
            const allFetched = allRes.data?.data || allRes.data || [];
            registerProductUrlSlugs(allFetched);
            // Re-resolve now that custom endpoints are known
            const slug = resolveDbSlug(urlSlug!);

            const mapProduct = (p: any) => {
              let hash = 0;
              const pid = p.slug || p._id || "";
              for (let i = 0; i < pid.length; i++) {
                hash = pid.charCodeAt(i) + ((hash << 5) - hash);
              }
              const assignedRating = 4.0 + (Math.abs(hash) % 6) / 10;
              return {
                ...p,
                id: p.slug || p._id,
                slug: p.slug || p._id,
                _id: p._id,
                rating: p.rating && p.rating > 0 ? p.rating : assignedRating,
              };
            };

            const mappedAll: Product[] = allFetched.map(mapProduct);

            // Find current product in mapped dynamic products
            let matchedProduct = mappedAll.find(
              (p: any) =>
                p.urlSlug === urlSlug || p.slug === slug || p._id === slug || p.id === slug
            );

            // If not found yet and slug might be MongoDB ObjectId, try direct endpoint
            if (!matchedProduct && slug && /^[0-9a-fA-F]{24}$/.test(slug)) {
              try {
                const singleRes = await axios.get(`${API_BASE_URL}/api/products/${slug}`);
                if (singleRes.data?.data || singleRes.data) {
                  matchedProduct = mapProduct(singleRes.data.data || singleRes.data);
                }
              } catch (singleErr) {
                console.warn("Direct product lookup error:", singleErr);
              }
            }

            if (matchedProduct) {
              setProduct(matchedProduct);
              setRelatedProducts(
                mappedAll
                  .filter((p: any) => p.id !== matchedProduct?.id && p.slug !== slug)
                  .slice(0, 4)
              );
            } else {
              // Fallback to static if not found in DB
              loadStatic(slug);
            }
          } catch (apiError) {
            console.warn("Failed to fetch dynamic product details, falling back to static:", apiError);
            loadStatic(resolveDbSlug(urlSlug!));
          }
        }
      } catch (error) {
        console.error("Failed to fetch product details:", error);
      } finally {
        setLoading(false);
      }
    };

    if (urlSlug) {
      fetchProductData();
    }
  }, [urlSlug]);

  // view_item once per product opened (the product object can be replaced after a refetch)
  const trackedViewItemId = useRef<string | null>(null);
  useEffect(() => {
    if (!product) return;
    const itemId = String(product.id || product.slug || slug);
    if (trackedViewItemId.current === itemId) return;
    trackedViewItemId.current = itemId;
    trackViewItem({
      item_id: itemId,
      item_name: product.name,
      price: Number(product.price),
      item_category: product.category || undefined,
      item_variant: product.weight || undefined,
    });
  }, [product?.id, product?.name]);

  // Send old/alias URLs to the product's current endpoint
  const canonicalPath = slug ? productPath(slug) : "";
  if ((productSeo || product) && canonicalPath && `/products/${urlSlug}` !== canonicalPath) {
    return <Navigate to={canonicalPath} replace />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-pattern">
        <Loader className="animate-spin text-brand-green" size={48} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-pattern">
        <p className="text-lg text-[#6B6B6B]">Product not found.</p>
      </div>
    );
  }

  const displayProduct = productSeo
    ? { ...product, name: productSeo.productName, description: productSeo.productDescription }
    : product;

  // Fallback schema for products without an entry in schema.md
  const fallbackSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: displayProduct.name,
    image: displayProduct.image,
    description: displayProduct.description,
    brand: {
      "@type": "Brand",
      name: "Le Pondicherry Cheese",
    },
    offers: {
      "@type": "Offer",
      url: `https://www.lepondicheese.com${canonicalPath}`,
      priceCurrency: "INR",
      price: product.price,
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <Seo
        title={productSeo?.title || `${displayProduct.name} | Le Pondicherry Cheese`}
        description={productSeo?.description || displayProduct.shortDescription || displayProduct.description}
        keywords={productSeo?.keywords}
        ogTitle={productSeo?.ogTitle}
        ogImage={displayProduct.image}
        path={canonicalPath}
        schema={productSeo?.schema || fallbackSchema}
      />
      <ProductDetailClient
        product={displayProduct}
        relatedProducts={relatedProducts}
      />
    </>
  );
}
