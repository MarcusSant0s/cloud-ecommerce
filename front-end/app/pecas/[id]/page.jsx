import { notFound } from "next/navigation";
import { cache } from "react";

import ProductDetailClient from "@/components/ProductDetailClient";
import { productPricing, sortProductImages } from "@/lib/product";
import { FETCH_TIMEOUT, SERVER_API_URL } from "@/lib/server-api";
import { BRAND, SITE_URL, STORE_ADDRESS } from "@/lib/site";

// Price and stock must be current on every request.
export const dynamic = "force-dynamic";

// Fetched on the server so the first HTML response already carries the name,
// price and description — that is what a crawler indexes.
//
// Unlike fetchJson, this keeps "does not exist" apart from "API failed":
// 404/400 → null → notFound() (a real 404, safe to drop from the index);
// anything else throws → error.jsx (a 5xx, so an outage never looks to Google
// like the product was removed).
//
// cache() dedupes the call between generateMetadata and the page.
const getProduct = cache(async (id) => {
  if (!/^\d+$/.test(id)) return null;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
  try {
    const res = await fetch(`${SERVER_API_URL}/product/${id}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (res.status === 404 || res.status === 400) return null;
    if (!res.ok) throw new Error(`API respondeu ${res.status} para /product/${id}`);
    return await res.json();
  } finally {
    clearTimeout(timeoutId);
  }
});

function summarize(text, max = 160) {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return { title: "Peça não encontrada", robots: { index: false } };
  }

  const description =
    summarize(product.description) ||
    `${product.name} — semijoia ${BRAND} com banho de ouro 18k ou prata 925.`;
  const mainImage = sortProductImages(product)[0]?.url;
  const images = mainImage ? [{ url: mainImage, alt: product.name }] : undefined;
  const path = `/pecas/${product.id}`;

  return {
    title: product.name,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      title: product.name,
      description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description,
      images: mainImage ? [mainImage] : undefined,
    },
  };
}

function productJsonLd(product) {
  const { price } = productPricing(product);
  const url = `${SITE_URL}/pecas/${product.id}`;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || undefined,
    image: sortProductImages(product).map((img) => img.url),
    sku: String(product.id),
    url,
    brand: { "@type": "Brand", name: BRAND },
    category: product.categories?.[0]?.name,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "BRL",
      price: Number(price).toFixed(2),
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: BRAND,
        url: SITE_URL,
        address: {
          "@type": "PostalAddress",
          streetAddress: STORE_ADDRESS.street,
          addressLocality: STORE_ADDRESS.city,
          addressRegion: STORE_ADDRESS.state,
          postalCode: STORE_ADDRESS.postalCode,
          addressCountry: STORE_ADDRESS.country,
        },
      },
      availability:
        product.quantity > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };
}

export default async function ProductPage({ params }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  // Escape "<" so a product name or description can never close the script tag.
  const jsonLd = JSON.stringify(productJsonLd(product)).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <ProductDetailClient product={product} />
    </>
  );
}
