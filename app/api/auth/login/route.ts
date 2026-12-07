import { NextResponse } from 'next/server';
import { SESSION_COOKIE, checkPassword, createSessionToken } from '@/lib/auth';
import { fail } from '@/lib/api';
import { clientIp, createLimiter } from '@/lib/rate-limit';

export const runtime = 'nodejs';

/** Maksimal 5 password salah per IP dalam 15 menit. */
const failedLogins = createLimiter('login', 5, 15 * 60 * 1000);

export async function POST(request: Request) {
  const ip = clientIp(request);
  const wait = failedLogins.blockedFor(ip);
  if (wait > 0) {
    const minutes = Math.ceil(wait / 60);
    return NextResponse.json(
      { error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${minutes} menit.` },
      { status: 429, headers: { 'Retry-After': String(wait) } }
    );
  }

  let password: unknown;
  try {
    ({ password } = await request.json());
  } catch {
    return fail('Request tidak valid.');
  }

  if (!process.env.ADMIN_PASSWORD || !process.env.AUTH_SECRET) {
    return fail('Server belum dikonfigurasi: set ADMIN_PASSWORD dan AUTH_SECRET.', 500);
  }

  if (!checkPassword(password)) {
    // Dicatat sebelum jeda, supaya request paralel ikut terhitung.
    failedLogins.hit(ip);
    await new Promise((r) => setTimeout(r, 600));
    return fail('Password salah.', 401);
  }

  failedLogins.reset(ip);

  const { value, maxAge } = await createSessionToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  });
  return response;
}
