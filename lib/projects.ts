import { EMPTY_CASE_STUDY, type CaseStudy, type GalleryImage, type Project } from './types';

/**
 * Lengkapi baris project dari database. Kolom `case_study` dan `gallery`
 * baru ada setelah migrasi dijalankan, jadi baris lama bisa tidak punya
 * keduanya; halaman tetap harus tampil normal.
 */
/**
 * Pecah daftar teknologi. Dipisah koma, titik tengah, bullet, atau garis
 * tegak, karena data lama ada yang tersimpan sebagai satu teks
 * "Flutter · Go · PostgreSQL".
 */
export function splitTech(value: unknown): string[] {
  const list = Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
  const out: string[] = [];
  for (const item of list) {
    for (const part of String(item).split(/\s*[,·•|]\s*/)) {
      const t = part.trim();
      if (t && !out.includes(t)) out.push(t);
    }
  }
  return out.slice(0, 12);
}

export function normalizeProject(row: Partial<Project> & { id: string; title: string }): Project {
  const raw = (row.case_study ?? {}) as Partial<CaseStudy>;
  const caseStudy: CaseStudy = {
    ...EMPTY_CASE_STUDY,
    ...raw,
    highlights: Array.isArray(raw.highlights) ? raw.highlights.filter(Boolean) : [],
  };
  const gallery = Array.isArray(row.gallery)
    ? (row.gallery as GalleryImage[]).filter((img) => img && typeof img.url === 'string' && img.url)
    : [];

  return {
    description: '',
    url: '',
    repo_url: '',
    thumbnail_url: '',
    thumbnail_path: '',
    category: '',
    project_date: '',
    featured: false,
    sort_order: 0,
    created_at: '',
    updated_at: '',
    ...row,
    tech: splitTech(row.tech),
    case_study: caseStudy,
    gallery,
  } as Project;
}

/** "titik — Offline-first POS" -> "titik": subjudul setelah tanda pisah dibuang. */
function slugify(title: string): string {
  const text = title.split(/\s+[—–-]\s+/)[0] || title;
  return (
    text
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
      .replace(/-+$/g, '') || 'project'
  );
}

/**
 * Slug URL project, diturunkan dari judul. Kalau dua project punya judul
 * yang menghasilkan slug sama, yang kedua diberi akhiran potongan id.
 */
export function projectSlug(project: Project, all: Project[]): string {
  const base = slugify(project.title);
  const first = all.find((p) => slugify(p.title) === base);
  return !first || first.id === project.id ? base : `${base}-${project.id.slice(0, 6)}`;
}

/** Cari project dari slug (atau id, untuk link lama yang memakai id). */
export function findProjectBySlug(slug: string, all: Project[]): Project | undefined {
  return all.find((p) => projectSlug(p, all) === slug) ?? all.find((p) => p.id === slug);
}

/** Apakah project punya isi studi kasus di luar deskripsi singkat. */
export function hasCaseStudy(project: Project): boolean {
  const cs = project.case_study;
  return Boolean(
    cs.role || cs.problem || cs.approach || cs.challenges || cs.outcome || cs.highlights.length || project.gallery.length
  );
}
