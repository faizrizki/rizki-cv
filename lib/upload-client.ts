import { compressImage, formatBytes } from './compress';

export type UploadedImage = { url: string; path: string; info: string };

/** Kompres di browser lalu upload ke /api/upload. Dipakai picker thumbnail & galeri. */
export async function uploadImage(
  file: File,
  folder: 'projects' | 'profile',
  maxSize: number
): Promise<UploadedImage> {
  const compressed = await compressImage(file, { maxSize });

  const form = new FormData();
  form.append('file', compressed.file);
  form.append('folder', folder);
  const res = await fetch('/api/upload', { method: 'POST', body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? 'Upload gagal.');

  return {
    url: json.url,
    path: json.path,
    info:
      `${formatBytes(compressed.originalBytes)} -> ${formatBytes(compressed.bytes)} ` +
      `(${compressed.width}x${compressed.height} px)`,
  };
}

/** Hapus upload yang tidak jadi dipakai. Gagal pun tidak masalah. */
export async function discardUpload(path: string): Promise<void> {
  await fetch(`/api/upload?path=${encodeURIComponent(path)}`, { method: 'DELETE' }).catch(() => {});
}

/** Upload CV (PDF) apa adanya, tanpa kompresi. */
export async function uploadCv(file: File): Promise<{ url: string; path: string }> {
  const form = new FormData();
  form.append('file', file);
  form.append('folder', 'cv');
  const res = await fetch('/api/upload', { method: 'POST', body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? 'Upload CV gagal.');
  return { url: json.url, path: json.path };
}
