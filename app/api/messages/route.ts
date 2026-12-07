import { asString, fail, guard, ok, withErrors } from '@/lib/api';
import { clientIp, createLimiter } from '@/lib/rate-limit';
import { adminClient } from '@/lib/supabase';

export const runtime = 'nodejs';

/** Maksimal 3 pesan per IP dalam 10 menit. */
const perIp = createLimiter('contact', 3, 10 * 60 * 1000);
/** Pagar terakhir kalau spam datang dari banyak IP: maksimal pesan per jam. */
const MAX_PER_HOUR = 30;
/** Manusia butuh lebih dari ini untuk mengisi form. */
const MIN_FILL_MS = 3000;

/** Publik: kirim pesan dari form kontak. */
const POST = withErrors(async (request: Request) => {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail('Invalid request.');
  }

  // Jebakan bot: field "website" tersembunyi dari manusia, dan form yang
  // dikirim terlalu cepat. Balas seolah sukses supaya bot tidak belajar.
  const startedAt = Number(body.started_at);
  if (
    asString(body.website, 200) ||
    !Number.isFinite(startedAt) ||
    Date.now() - startedAt < MIN_FILL_MS
  ) {
    return ok();
  }

  const ip = clientIp(request);
  if (perIp.blockedFor(ip) > 0) {
    return fail('Too many messages in a short time. Please try again in a few minutes.', 429);
  }

  const name = asString(body.name, 120);
  const email = asString(body.email, 200);
  const text = asString(body.body, 4000);

  if (!name || !email || !text) return fail('Name, email, and message are required.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Please enter a valid email address.');

  const supabase = adminClient();
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await supabase
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', hourAgo);
  if (!countError && (count ?? 0) >= MAX_PER_HOUR) {
    return fail('The inbox is busy right now. Please try again later or send an email instead.', 429);
  }

  perIp.hit(ip);

  const { error } = await supabase.from('messages').insert({
    name,
    email,
    subject: asString(body.subject, 200),
    body: text,
  });

  if (error) return fail('Your message could not be sent. Please try again later.', 500);
  return ok();
});

/** Admin: daftar pesan masuk. */
const GET = withErrors(async () => {
  const denied = await guard();
  if (denied) return denied;

  const { data, error } = await adminClient()
    .from('messages')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) return fail(error.message, 500);
  return ok({ messages: data });
});

export { POST, GET };
