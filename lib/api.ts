import { NextResponse } from 'next/server';
import { isAdmin } from './session';

export function ok(data: unknown = { ok: true }) {
  return NextResponse.json(data);
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * Bungkus route handler supaya error tak terduga (mis. env Supabase belum
 * diisi) tetap balik sebagai JSON, bukan HTML 500 kosong.
 */
export function withErrors<H extends (...args: never[]) => Promise<NextResponse>>(handler: H): H {
  return (async (...args: never[]) => {
    try {
      return await handler(...args);
    } catch (err) {
      console.error('[api]', err);
      const message = err instanceof Error ? err.message : '';
      // Pesan konfigurasi boleh ditampilkan; error lain disembunyikan.
      return fail(
        message.startsWith('Env ') ? message : 'Something went wrong on the server. Please try again later.',
        500
      );
    }
  }) as H;
}

/** Kembalikan response 401 kalau bukan admin, atau null kalau lolos. */
export async function guard(): Promise<NextResponse | null> {
  return (await isAdmin()) ? null : fail('Tidak punya akses. Silakan login ulang.', 401);
}

export function asString(value: unknown, max = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/** "React, PHP, Supabase" atau ["React"] -> ["React","PHP","Supabase"] */
export function asTechArray(value: unknown): string[] {
  const list = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : [];
  return list
    .map((v) => String(v).trim())
    .filter(Boolean)
    .slice(0, 12);
}

/** Terima URL http/https saja; sisanya dianggap kosong. */
export function asUrl(value: unknown): string {
  const raw = asString(value, 500);
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

/** Rapikan isi studi kasus dari form admin. */
export function asCaseStudy(value: unknown) {
  const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const highlights = (Array.isArray(raw.highlights)
    ? raw.highlights
    : typeof raw.highlights === 'string'
      ? raw.highlights.split('\n')
      : []
  )
    .map((item) => asString(item, 400).replace(/^[-•*]\s*/, ''))
    .filter(Boolean)
    .slice(0, 12);

  return {
    role: asString(raw.role, 300),
    problem: asString(raw.problem, 3000),
    approach: asString(raw.approach, 3000),
    highlights,
    challenges: asString(raw.challenges, 3000),
    outcome: asString(raw.outcome, 3000),
  };
}

const MAX_GALLERY = 8;

/** Terima hanya gambar dari folder projects/ di bucket kita, maksimal 8. */
export function asGallery(value: unknown): { url: string; path: string }[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: { url: string; path: string }[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const url = asUrl((item as Record<string, unknown>).url);
    const path = asString((item as Record<string, unknown>).path, 300);
    if (!url || !path.startsWith('projects/') || seen.has(path)) continue;
    seen.add(path);
    result.push({ url, path });
    if (result.length >= MAX_GALLERY) break;
  }
  return result;
}

/** Pesan yang lebih jelas kalau migrasi studi kasus belum dijalankan. */
export function dbErrorMessage(message: string): string {
  return /case_study|gallery/.test(message)
    ? 'Kolom studi kasus belum ada. Jalankan supabase/migrations/2026-12-07-case-study.sql di Supabase SQL Editor.'
    : message;
}
