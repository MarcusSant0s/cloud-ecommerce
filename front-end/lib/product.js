// Product helpers shared by the server page (metadata, JSON-LD) and the client
// component (gallery, price), so both always agree on the main image and price.

// Main image first, then the rest in a stable order (the API returns a Set).
export function sortProductImages(product) {
  if (!product?.images?.length) return [];
  return [...product.images].sort(
    (a, b) => Number(!!b.main) - Number(!!a.main) || (a.id ?? 0) - (b.id ?? 0)
  );
}

// priceDiscount is a fraction (e.g. 0.10 = 10% off), not an absolute price.
// finalPrice is the discounted price (null when there's no discount).
export function productPricing(product) {
  const hasDiscount =
    typeof product?.priceDiscount === "number" && product.priceDiscount > 0;
  return {
    price: product?.finalPrice ?? product?.priceOriginal ?? 0,
    originalPrice: hasDiscount ? product?.priceOriginal : null,
    discountPercentage: hasDiscount ? Math.round(product.priceDiscount * 100) : 0,
  };
}
