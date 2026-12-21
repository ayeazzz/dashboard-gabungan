-- SMUP/PMB. Kode jalur berasal dari Excel, sedangkan jenjang dicocokkan
-- dengan nama master karena ID jenjang internal berbeda dari kode sumber.
BEGIN;

CREATE TEMP TABLE jalur_kerja_sama_mapping (
  jalur_id smallint PRIMARY KEY,
  nama text NOT NULL UNIQUE,
  jenjang text NOT NULL
) ON COMMIT DROP;

INSERT INTO jalur_kerja_sama_mapping (jalur_id, nama, jenjang) VALUES
  (18, 'S1 Kerja Sama', 'Sarjana'),
  (19, 'S2 Kerja Sama', 'Magister'),
  (20, 'S3 Kerja Sama', 'Doktor'),
  (24, 'D4 Kerja Sama', 'Sarjana Terapan'),
  (37, 'S1 Nilai UTBK (Kerja Sama)', 'Sarjana'),
  (50, 'Spesialis Kerjasama', 'Spesialis'),
  (54, 'D4 Nilai UTBK (Kerja Sama)', 'Sarjana Terapan'),
  (63, 'S1 Ujian SMUP (Kerja Sama)', 'Sarjana'),
  (74, 'D4 Ujian SMUP (Kerja Sama)', 'Sarjana Terapan');

INSERT INTO public.jalur_masuk (id, nama)
SELECT jalur_id, nama FROM pg_temp.jalur_kerja_sama_mapping
ORDER BY jalur_id
ON CONFLICT DO NOTHING;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_temp.jalur_kerja_sama_mapping m
    LEFT JOIN public.jalur_masuk jm ON jm.id = m.jalur_id AND jm.nama = m.nama
    LEFT JOIN public.jenjang j ON j.nama = m.jenjang
    WHERE jm.id IS NULL OR j.id IS NULL
  ) THEN
    RAISE EXCEPTION 'Kode/nama jalur Kerja Sama bertabrakan atau master jenjang belum lengkap.';
  END IF;
END;
$$;

-- Petakan baris lama hanya bila nama detail dan jenjang keduanya cocok.
UPDATE public.pendaftaran p
SET jalur_id = m.jalur_id
FROM pg_temp.jalur_kerja_sama_mapping m
JOIN public.jenjang j ON j.nama = m.jenjang
WHERE p.jenjang_id = j.id
  AND lower(btrim(p.jalur_detail)) = lower(m.nama)
  AND p.jalur_id IS DISTINCT FROM m.jalur_id;

COMMIT;
