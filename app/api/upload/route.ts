import { fail, guard, ok, withErrors } from '@/lib/api';
import { STORAGE_BUCKET, adminClient } from '@/lib/supabase';

export const runtime = 'nodejs';

const ALLOWED = ['image/webp', 'image/jpeg', 'image/png'];
const MAX_BYTES = 512 * 1024; // gambar sudah dikompres di browser
/** Batas bucket 4 MB (schema.sql); di bawah batas body request Vercel 4,5 MB. */
const MAX_PDF_BYTES = 4 * 1024 * 1024;
const FOLDERS = ['projects', 'profile', 'cv'] as const;

function isManagedPath(path: string): boolean {
  return FOLDERS.some((folder) => path.startsWith(`${folder}/`));
}

/** "Muhammad Rizki CV (final).pdf" -> "Muhammad-Rizki-CV-final" */
function safeBaseName(name: string): string {
  const base = name
    .replace(/\.pdf$/i, '')
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || 'CV';
}

/**
 * CV disimpan dengan nama aslinya (plus akhiran acak) supaya file yang
 * diunduh pengunjung tetap bernama wajar, mis. Muhammad-Rizki-CV-1a2b3c4d.pdf.
 */
async function uploadCv(file: File) {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
    return fail('CV harus berupa file PDF.');
  }
  if (file.size > MAX_PDF_BYTES) return fail('Ukuran PDF maksimal 4 MB.');

  const bytes = new Uint8Array(await file.arrayBuffer());
  const magic = new TextDecoder().decode(bytes.slice(0, 5));
  if (magic !== '%PDF-') return fail('File ini bukan PDF yang valid.');

  const path = `cv/${safeBaseName(file.name)}-${crypto.randomUUID().slice(0, 8)}.pdf`;
  const supabase = adminClient();
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, bytes, {
    contentType: 'application/pdf',
    cacheControl: '3600',
    upsert: false,
  });
  if (error) {
    const hint = /mime|size|exceed/i.test(error.message)
      ? ' Jalankan dulu supabase/migrations/2026-12-07-cv-upload.sql di Supabase SQL Editor.'
      : '';
    return fail(`Upload gagal: ${error.message}.${hint}`, 500);
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return ok({ url: data.publicUrl, path, bytes: file.size });
}

const POST = withErrors(async (request: Request) => {
  const denied = await guard();
  if (denied) return denied;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail('Upload tidak valid.');
  }

  const file = form.get('file');
  if (!(file instanceof File)) return fail('File tidak ditemukan.');

  const requested = String(form.get('folder') ?? 'projects');
  if (requested === 'cv') return uploadCv(file);

  if (!ALLOWED.includes(file.type)) return fail('Format harus WebP, JPEG, atau PNG.');
  if (file.size > MAX_BYTES) {
    return fail('Ukuran gambar masih di atas 512 KB. Coba gambar lain.');
  }

  const folder = (FOLDERS as readonly string[]).includes(requested) ? requested : 'projects';

  const ext = file.type === 'image/webp' ? 'webp' : file.type === 'image/png' ? 'png' : 'jpg';
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;

  const supabase = adminClient();
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) return fail(`Upload gagal: ${error.message}`, 500);

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return ok({ url: data.publicUrl, path, bytes: file.size });
});

/** Hapus file (gambar/CV) yang sudah di-upload tapi batal dipakai. */
const DELETE = withErrors(async (request: Request) => {
  const denied = await guard();
  if (denied) return denied;

  const path = new URL(request.url).searchParams.get('path');
  if (!path || !isManagedPath(path)) return fail('Path tidak valid.');

  const { error } = await adminClient().storage.from(STORAGE_BUCKET).remove([path]);
  if (error) return fail(error.message, 500);
  return ok();
});

export { POST, DELETE };
