'use client';

import { ArrowLeft, ArrowRight, ImagePlus, Loader2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { discardUpload, uploadImage } from '@/lib/upload-client';
import type { GalleryImage } from '@/lib/types';

const MAX_IMAGES = 8;

/**
 * Galeri screenshot untuk halaman studi kasus. Sama seperti ImagePicker:
 * gambar yang sudah tersimpan di database (`savedPaths`) tidak dihapus di
 * sini; server yang menghapusnya setelah perubahan disimpan.
 */
export default function GalleryPicker({
  value,
  onChange,
  savedPaths,
}: {
  value: GalleryImage[];
  onChange: (next: GalleryImage[]) => void;
  savedPaths: string[];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, MAX_IMAGES - value.length);
    event.target.value = '';
    if (!files.length) return;

    setBusy(true);
    setError('');
    const added: GalleryImage[] = [];
    try {
      for (const file of files) {
        const uploaded = await uploadImage(file, 'projects', 1600);
        added.push({ url: uploaded.url, path: uploaded.path });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      if (added.length) onChange([...value, ...added]);
      setBusy(false);
    }
  }

  function remove(index: number) {
    const img = value[index];
    onChange(value.filter((_, i) => i !== index));
    if (!savedPaths.includes(img.path)) void discardUpload(img.path);
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div>
      <span className="field-label">Galeri Screenshot</span>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {value.map((img, i) => (
          <div
            key={img.path}
            className="group relative aspect-video overflow-hidden rounded-lg border border-white/10 bg-slate-900"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt={`Screenshot ${i + 1}`} className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-slate-950/80 p-1">
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label="Geser ke kiri"
                  className="rounded p-1 text-slate-300 hover:text-white disabled:opacity-30"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === value.length - 1}
                  aria-label="Geser ke kanan"
                  className="rounded p-1 text-slate-300 hover:text-white disabled:opacity-30"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => remove(i)}
                aria-label="Hapus gambar"
                className="rounded p-1 text-rose-300 hover:text-rose-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        {value.length < MAX_IMAGES && (
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="flex aspect-video flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/15 text-xs text-slate-500 transition-colors hover:border-indigo-500/40 hover:text-indigo-300 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
            {busy ? 'Mengupload...' : 'Tambah'}
          </button>
        )}
      </div>

      <p className="mt-2 text-xs text-slate-500">
        Maksimal {MAX_IMAGES} gambar, bisa pilih beberapa sekaligus. Tampil di bagian Gallery halaman studi
        kasus. Otomatis di-resize maks 1600 px dan dikompres ke WebP.
      </p>
      {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFiles}
        className="hidden"
      />
    </div>
  );
}
