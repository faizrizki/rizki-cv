/**
 * Pembatas percobaan sederhana di memori, per IP.
 *
 * Catatan: di Vercel tiap instance serverless punya memori sendiri, jadi ini
 * bukan pagar mutlak. Tapi instance dipakai ulang untuk banyak request,
 * jadi cukup untuk mematahkan brute force / spam beruntun dari satu sumber.
 */

type Bucket = { count: number; resetAt: number };

const stores = new Map<string, Map<string, Bucket>>();

function storeFor(name: string): Map<string, Bucket> {
  let store = stores.get(name);
  if (!store) {
    store = new Map();
    stores.set(name, store);
  }
  return store;
}

/** Ambil IP klien dari header proxy Vercel. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

export type Limiter = {
  /** Sisa detik sampai boleh mencoba lagi, atau 0 kalau belum kena batas. */
  blockedFor(key: string): number;
  /** Catat satu percobaan. */
  hit(key: string): void;
  /** Hapus catatan (mis. setelah login berhasil). */
  reset(key: string): void;
};

export function createLimiter(name: string, max: number, windowMs: number): Limiter {
  const store = storeFor(name);

  function current(key: string): Bucket | undefined {
    const bucket = store.get(key);
    if (bucket && bucket.resetAt <= Date.now()) {
      store.delete(key);
      return undefined;
    }
    return bucket;
  }

  return {
    blockedFor(key) {
      const bucket = current(key);
      if (!bucket || bucket.count < max) return 0;
      return Math.ceil((bucket.resetAt - Date.now()) / 1000);
    },
    hit(key) {
      const bucket = current(key);
      if (bucket) bucket.count += 1;
      else store.set(key, { count: 1, resetAt: Date.now() + windowMs });

      // Jaga memori tetap kecil kalau ada banyak IP berbeda.
      if (store.size > 5000) {
        const now = Date.now();
        for (const [k, b] of store) if (b.resetAt <= now) store.delete(k);
      }
    },
    reset(key) {
      store.delete(key);
    },
  };
}
