-- Data simulasi untuk database demo lokal SMUP/PMB.
-- Jalankan setelah migrasi master Kerja Sama dan Fast Track.
BEGIN;

ALTER TABLE public.pendaftaran DROP CONSTRAINT IF EXISTS pendaftaran_sumber_check;
ALTER TABLE public.pendaftaran ADD CONSTRAINT pendaftaran_sumber_check
  CHECK (sumber IN ('pasca_asli', 'sarjana_dummy', 'jalur_demo'));

CREATE TEMP TABLE jalur_demo_input ON COMMIT DROP AS
SELECT dt.prodi_id, dt.tahun, r.jalur_id, r.buat_pendaftar,
       ps.jenjang_id, ps.fakultas_id, jm.nama,
       greatest(1, least(10, dt.daya_tampung / 5)) AS kuota_dummy
FROM (VALUES
  (18, 'Sarjana', true), (37, 'Sarjana', true), (63, 'Sarjana', true),
  (24, 'Sarjana Terapan', true), (54, 'Sarjana Terapan', true), (74, 'Sarjana Terapan', true),
  (50, 'Spesialis', true),
  (19, 'Magister', false), (20, 'Doktor', false),
  (93, 'Magister', false), (15, 'Doktor', false)
) r(jalur_id, jenjang, buat_pendaftar)
JOIN public.jalur_masuk jm ON jm.id = r.jalur_id
JOIN public.jenjang j ON j.nama = r.jenjang
JOIN public.program_studi ps ON ps.jenjang_id = j.id
JOIN public.daya_tampung dt ON dt.prodi_id = ps.id
WHERE dt.tahun BETWEEN 2020 AND 2025 AND dt.daya_tampung > 0;

INSERT INTO public.pendaftaran (
  no_pendaftaran, tahun_masuk, gelombang, jalur_detail, jenjang_id, jalur_id,
  fakultas_id, prodi_id, flag_lulus, flag_regist, tgl_daftar, status_verifikasi, sumber
)
SELECT generated.no_pendaftaran, d.tahun, 1, d.nama, d.jenjang_id, d.jalur_id,
       d.fakultas_id, d.prodi_id,
       CASE WHEN n <= d.kuota_dummy THEN 1 ELSE 0 END,
       CASE WHEN n <= greatest(1, d.kuota_dummy - 1) THEN 1 ELSE 0 END,
       make_date(d.tahun, 7, 1) + ((n + d.prodi_id) % 28),
       CASE WHEN n <= d.kuota_dummy THEN 'Terverifikasi'
            WHEN n % 2 = 0 THEN 'Menunggu' ELSE 'Ditolak' END,
       'jalur_demo'
FROM pg_temp.jalur_demo_input d
CROSS JOIN LATERAL generate_series(1, 2 * d.kuota_dummy) AS g(n)
CROSS JOIN LATERAL (
  SELECT -(d.tahun::bigint * 1000000000000 + d.prodi_id::bigint * 100000 + d.jalur_id * 1000 + n) AS no_pendaftaran
) generated
WHERE d.buat_pendaftar
  AND NOT EXISTS (
    SELECT 1 FROM public.pendaftaran p WHERE p.no_pendaftaran = generated.no_pendaftaran
  );

INSERT INTO public.daya_tampung_jalur (prodi_id, jalur_id, tahun, peminat, daya_tampung)
SELECT d.prodi_id, d.jalur_id, d.tahun, coalesce(p.jumlah, 0), d.kuota_dummy
FROM pg_temp.jalur_demo_input d
LEFT JOIN (
  SELECT prodi_id, jalur_id, tahun_masuk, count(*)::int AS jumlah
  FROM public.pendaftaran
  WHERE flag_tahun_teks = 0
  GROUP BY prodi_id, jalur_id, tahun_masuk
) p ON p.prodi_id = d.prodi_id AND p.jalur_id = d.jalur_id AND p.tahun_masuk = d.tahun
ON CONFLICT (prodi_id, jalur_id, tahun) DO NOTHING;

COMMIT;
