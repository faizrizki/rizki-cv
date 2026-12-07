-- ============================================================================
--  Migrasi 2026-12-07: upload CV (PDF) dari admin
--
--  Cara pakai: Supabase -> SQL Editor -> New query -> paste file ini -> Run.
--  Aman dijalankan ulang.
--
--  Bucket project-images sekarang juga menerima PDF, dan batas ukuran file
--  naik ke 4 MB. Gambar tetap dibatasi 512 KB oleh /api/upload.
-- ============================================================================
update storage.buckets
set file_size_limit    = 4194304,
    allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png', 'application/pdf']
where id = 'project-images';
