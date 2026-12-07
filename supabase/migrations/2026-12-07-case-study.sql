-- ============================================================================
--  Migrasi 2026-12-07: halaman studi kasus project + konten berbahasa Inggris
--
--  Cara pakai: Supabase -> SQL Editor -> New query -> paste seluruh file ini
--  -> Run. Aman dijalankan ulang (idempoten).
--
--  Bagian 1 WAJIB (tanpa ini admin tidak bisa menyimpan studi kasus).
--  Bagian 2 mengganti teks yang masih berbahasa Indonesia ke bahasa Inggris.
--  Tiap UPDATE hanya mengenai baris yang teksnya masih versi lama, jadi
--  tidak menimpa apa pun yang sudah Anda edit sendiri.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Kolom baru di tabel projects
-- ---------------------------------------------------------------------------
alter table public.projects
  add column if not exists case_study jsonb not null default '{}'::jsonb,
  add column if not exists gallery    jsonb not null default '[]'::jsonb;

-- ---------------------------------------------------------------------------
-- 2. Konten ke bahasa Inggris
-- ---------------------------------------------------------------------------

-- Tagline hero
update public.profile
set tagline = 'Software Engineering graduate from Telkom University. I turn requirements into working products, from database to interface.'
where id = 1 and tagline like 'Fresh graduate Rekayasa Perangkat Lunak%';

-- Nama jurusan: buang keterangan berbahasa Indonesia di dalam kurung
update public.educations
set degree = 'Bachelor of Software Engineering'
where degree = 'Bachelor of Software Engineering (S1 Rekayasa Perangkat Lunak)';

update public.educations
set degree = 'Vocational High School - Software Engineering'
where degree = 'Vocational High School - Software Engineering (RPL)';

-- Project "titik": deskripsi singkat + isi studi kasus dari poin-poin aslinya
update public.projects
set
  description = 'Point-of-sale system for small businesses that keeps selling without internet. The Flutter cashier app stores data on the device (SQLite) and syncs it to a Go + PostgreSQL API as soon as the network is back.',
  case_study = jsonb_build_object(
    'role', '',
    'problem', 'Small businesses need to keep selling when the internet goes down, and every transaction still has to be correct once it reaches the server.',
    'approach', 'The cashier app is offline-first: every sale is written to SQLite on the device and synced to a Go API backed by PostgreSQL when the connection returns. Owners and managers use a separate web admin for sales, stock, and reports.',
    'highlights', jsonb_build_array(
      'Idempotent sync: every operation carries a unique client-generated ID, so resending after a dropped connection never duplicates a transaction.',
      'Returns and voids require a manager PIN, with row locking so two simultaneous returns can never exceed the transaction value.',
      'Money and tax calculations are identical on client and server, tested against the same reference figures.',
      'Security: short-lived JWTs, rotating refresh tokens with reuse detection, tenant isolation, role-based access, team management, and an audit log.',
      'Web admin for owners and managers: sales dashboard, products and stock, transactions with CSV export, and PDF reports.',
      'OpenAPI contract and CI on GitHub Actions. Demo available in the browser and as an Android APK.'
    ),
    'challenges', '',
    'outcome', ''
  )
where title like 'titik%' and description like 'Sistem kasir%';
