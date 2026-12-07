import { revalidatePath } from 'next/cache';
import {
  asCaseStudy,
  asGallery,
  asString,
  asTechArray,
  asUrl,
  dbErrorMessage,
  fail,
  guard,
  ok,
  withErrors,
} from '@/lib/api';
import { STORAGE_BUCKET, adminClient } from '@/lib/supabase';

export const runtime = 'nodejs';

type Params = { params: Promise<{ id: string }> };

const PATCH = withErrors(async (request: Request, { params }: Params) => {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail('Request tidak valid.');
  }

  const supabase = adminClient();
  const patch: Record<string, unknown> = {};

  if ('title' in body) {
    const title = asString(body.title, 160);
    if (!title) return fail('Judul project wajib diisi.');
    patch.title = title;
  }
  if ('description' in body) patch.description = asString(body.description, 2000);
  if ('url' in body) patch.url = asUrl(body.url);
  if ('repo_url' in body) patch.repo_url = asUrl(body.repo_url);
  if ('tech' in body) patch.tech = asTechArray(body.tech);
  if ('category' in body) patch.category = asString(body.category, 60) || 'Web App';
  if ('project_date' in body) patch.project_date = asString(body.project_date, 60);
  if ('featured' in body) patch.featured = Boolean(body.featured);
  if ('sort_order' in body) {
    patch.sort_order = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
  }
  if ('case_study' in body) patch.case_study = asCaseStudy(body.case_study);

  // Gambar yang diganti/dihapus dicatat dulu, tapi file-nya baru dihapus
  // setelah update berhasil. Kalau update gagal, project tetap menunjuk ke
  // file yang masih ada.
  const stalePaths: string[] = [];

  if ('thumbnail_url' in body) {
    const { data: current } = await supabase
      .from('projects')
      .select('thumbnail_path')
      .eq('id', id)
      .maybeSingle();

    const oldPath = (current?.thumbnail_path as string | undefined) ?? '';
    const newPath = asString(body.thumbnail_path, 300);
    if (oldPath && oldPath !== newPath) stalePaths.push(oldPath);

    patch.thumbnail_url = asString(body.thumbnail_url, 600);
    patch.thumbnail_path = newPath;
  }

  if ('gallery' in body) {
    const { data: current, error: readError } = await supabase
      .from('projects')
      .select('gallery')
      .eq('id', id)
      .maybeSingle();
    if (readError) return fail(dbErrorMessage(readError.message), 500);

    const gallery = asGallery(body.gallery);
    const keep = new Set(gallery.map((img) => img.path));
    for (const img of asGallery(current?.gallery)) {
      if (!keep.has(img.path)) stalePaths.push(img.path);
    }
    patch.gallery = gallery;
  }

  if (Object.keys(patch).length === 0) return fail('Tidak ada perubahan.');

  const { data, error } = await supabase.from('projects').update(patch).eq('id', id).select().single();
  if (error) return fail(dbErrorMessage(error.message), 500);

  if (stalePaths.length) await supabase.storage.from(STORAGE_BUCKET).remove(stalePaths);

  revalidatePath('/', 'layout');
  return ok({ project: data });
});

const DELETE = withErrors(async (_request: Request, { params }: Params) => {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const supabase = adminClient();

  // select('*') supaya tetap jalan walau kolom gallery belum dimigrasi.
  const { data: current } = await supabase.from('projects').select('*').eq('id', id).maybeSingle();

  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) return fail(error.message, 500);

  // Bersihkan thumbnail dan galeri setelah barisnya benar-benar terhapus.
  const paths = [
    (current?.thumbnail_path as string | undefined) ?? '',
    ...asGallery(current?.gallery).map((img) => img.path),
  ].filter(Boolean);
  if (paths.length) await supabase.storage.from(STORAGE_BUCKET).remove(paths);

  revalidatePath('/', 'layout');
  return ok();
});

export { PATCH, DELETE };
