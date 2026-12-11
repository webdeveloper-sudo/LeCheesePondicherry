/** Pack size that `product.price` refers to. */
export function defaultPackWeight(product: { id?: string; name?: string; weight?: string }): string {
  const key = `${product.id || ""} ${product.name || ""}`.toLowerCase();
  if (key.includes("burrata")) return "150g";
  if (key.includes("bocconcini")) return "100g";
  return product.weight || "200g";
}
