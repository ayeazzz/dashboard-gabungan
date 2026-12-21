-- SMUP/PMB. Kode dari PJalurMasuk pada sheet Raw Pasca di DBSmup_@.xlsx.
BEGIN;

CREATE TEMP TABLE jalur_fast_track_mapping (
  jalur_id smallint PRIMARY KEY,
  nama text NOT NULL UNIQUE,
  jenjang text NOT NULL
) ON COMMIT DROP;

INSERT INTO jalur_fast_track_mapping (jalur_id, nama, jenjang) VALUES
  (15, 'Fast Track S2 ke S3', 'Doktor'),
  (93, 'Fast Track S1 ke S2', 'Magister');

INSERT INTO public.jalur_masuk (id, nama)
SELECT jalur_id, nama FROM pg_temp.jalur_fast_track_mapping
ORDER BY jalur_id
ON CONFLICT DO NOTHING;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_temp.jalur_fast_track_mapping m
    LEFT JOIN public.jalur_masuk jm ON jm.id = m.jalur_id AND jm.nama = m.nama
    LEFT JOIN public.jenjang j ON j.nama = m.jenjang
    WHERE jm.id IS NULL OR j.id IS NULL
  ) THEN
    RAISE EXCEPTION 'Kode/nama jalur Fast Track bertabrakan atau master jenjang belum lengkap.';
  END IF;
END;
$$;

-- Persamaan nama setelah normalisasi hanya mencakup kedua label sumber.
UPDATE public.pendaftaran p
SET jalur_id = m.jalur_id
FROM pg_temp.jalur_fast_track_mapping m
JOIN public.jenjang j ON j.nama = m.jenjang
WHERE p.jenjang_id = j.id
  AND lower(btrim(p.jalur_detail)) = lower(m.nama)
  AND p.jalur_id IS DISTINCT FROM m.jalur_id;

COMMIT;
