-- Migrasi untuk Database Nilai Mahasiswa yang sudah ada (Supabase Nilai).
-- Menambahkan kolom tahun_masuk dan indeksnya secara idempoten.

ALTER TABLE public.nilai_mahasiswa
  ADD COLUMN IF NOT EXISTS tahun_masuk smallint;

-- Isi data lama yang masih NULL secara merata untuk tahun masuk dummy 2020–2025.
UPDATE public.nilai_mahasiswa
SET tahun_masuk = (2020 + (id % 6))::smallint
WHERE tahun_masuk IS NULL;

ALTER TABLE public.nilai_mahasiswa
  ALTER COLUMN tahun_masuk SET DEFAULT 2025,
  ALTER COLUMN tahun_masuk SET NOT NULL;

CREATE INDEX IF NOT EXISTS ix_nm_tahun_masuk
  ON public.nilai_mahasiswa (tahun_masuk);
