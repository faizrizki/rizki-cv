/**
 * Bahan bersama untuk gambar preview (og:image) yang muncul saat link situs
 * dibagikan di LinkedIn, WhatsApp, X, dan sebagainya.
 */

export const OG_SIZE = { width: 1200, height: 630 };

export const OG_COLORS = {
  bg: '#020617',
  text: '#ffffff',
  muted: '#94a3b8',
  faint: '#64748b',
  indigo: '#818cf8',
  cyan: '#22d3ee',
};

/**
 * Renderer gambar OG tidak bisa membaca WebP, sedangkan semua upload kita
 * WebP. Jadi gambarnya diunduh dan dikonversi ke PNG dulu. Kalau gagal,
 * kembalikan null dan gambar preview tetap dibuat tanpa foto.
 */
export async function loadImageAsPng(url: string, width: number): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const input = Buffer.from(await res.arrayBuffer());
    const sharp = (await import('sharp')).default;
    const png = await sharp(input).resize({ width, withoutEnlargement: true }).png().toBuffer();
    return `data:image/png;base64,${png.toString('base64')}`;
  } catch (err) {
    console.error('[og] gagal memuat gambar:', err);
    return null;
  }
}

/** Ambil font Inter dari Google Fonts (format TTF). Null kalau gagal. */
async function loadInter(weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Inter:wght@${weight}`)
    ).text();
    const src = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
    if (!src) return null;
    const res = await fetch(src);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export async function loadOgFonts() {
  const [regular, bold] = await Promise.all([loadInter(500), loadInter(800)]);
  const fonts: { name: string; data: ArrayBuffer; weight: 500 | 800; style: 'normal' }[] = [];
  if (regular) fonts.push({ name: 'Inter', data: regular, weight: 500, style: 'normal' });
  if (bold) fonts.push({ name: 'Inter', data: bold, weight: 800, style: 'normal' });
  return fonts;
}

/** "https://rizki-cv.vercel.app" -> "rizki-cv.vercel.app" */
export function displayHost(url: string): string {
  return url.replace(/^https?:\/\//, '');
}

/** Latar gelap dengan dua cahaya gradient, senada dengan hero situs. */
export function OgBackground({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        backgroundColor: OG_COLORS.bg,
        backgroundImage:
          'radial-gradient(circle at 12% 18%, rgba(99,102,241,0.35), transparent 45%), radial-gradient(circle at 88% 85%, rgba(34,211,238,0.22), transparent 45%)',
        color: OG_COLORS.text,
        fontFamily: 'Inter',
        padding: 72,
      }}
    >
      {children}
    </div>
  );
}

/** Potong teks di batas kata supaya tidak meluber di gambar. */
export function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).replace(/[\s,.;:—–-]+$/, '')}…`;
}
