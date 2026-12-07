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
import { normalizeProject } from '@/lib/projects';
import { adminClient } from '@/lib/supabase';
import type { Project } from '@/lib/types';

export const runtime = 'nodejs';

const GET = withErrors(async () => {
  const denied = await guard();
  if (denied) return denied;

  const { data, error } = await adminClient()
    .from('projects')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) return fail(error.message, 500);
  return ok({ projects: (data as Project[]).map(normalizeProject) });
});

const POST = withErrors(async (request: Request) => {
  const denied = await guard();
  if (denied) return denied;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail('Request tidak valid.');
  }

  const title = asString(body.title, 160);
  if (!title) return fail('Judul project wajib diisi.');

  const payload = {
    title,
    description: asString(body.description, 2000),
    url: asUrl(body.url),
    repo_url: asUrl(body.repo_url),
    thumbnail_url: asString(body.thumbnail_url, 600),
    thumbnail_path: asString(body.thumbnail_path, 300),
    tech: asTechArray(body.tech),
    category: asString(body.category, 60) || 'Web App',
    project_date: asString(body.project_date, 60),
    featured: Boolean(body.featured),
    sort_order: Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0,
    // Hanya dikirim kalau diisi, supaya membuat project tetap jalan walau
    // migrasi studi kasus belum dijalankan.
    ...('case_study' in body ? { case_study: asCaseStudy(body.case_study) } : {}),
    ...('gallery' in body ? { gallery: asGallery(body.gallery) } : {}),
  };

  const { data, error } = await adminClient().from('projects').insert(payload).select().single();
  if (error) return fail(dbErrorMessage(error.message), 500);

  revalidatePath('/', 'layout');
  return ok({ project: data });
});

export { GET, POST };
