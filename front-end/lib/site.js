// Public origin of the store, for absolute URLs: canonical links, Open Graph,
// JSON-LD and the sitemap. NEXT_PUBLIC_ vars are inlined at build time, and the
// CI build does not pass this one, so the fallback is the production domain
// (a localhost fallback would leak into the deployed sitemap).
export const SITE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL || "https://brendanunes.online"
).replace(/\/$/, "");

export const BRAND = "Brenda Nunes";

// Store address: shown in the footer and published as the seller's
// PostalAddress in the Product JSON-LD.
export const STORE_ADDRESS = {
  street: "R. Sete de Setembro, 127 - Sala 01",
  neighborhood: "Centro",
  city: "Caçapava",
  state: "SP",
  postalCode: "12281-620",
  country: "BR",
};
