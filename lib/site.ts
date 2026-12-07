/**
 * Alamat publik situs, untuk URL absolut di meta tag (og:image, canonical)
 * dan sitemap. Urutan: NEXT_PUBLIC_SITE_URL (kalau nanti pakai domain
 * sendiri) -> domain produksi dari Vercel -> localhost.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  if (explicit) return /^https?:\/\//.test(explicit) ? explicit : `https://${explicit}`;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return 'http://localhost:3000';
}
