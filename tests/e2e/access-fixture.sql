INSERT INTO jenjang (id, nama) VALUES (1, 'Sarjana');
INSERT INTO jalur_masuk (id, nama) VALUES (1, 'SNBP');
INSERT INTO fakultas (id, nama_lengkap, nama_singkat) VALUES
  (2, '12 - Ekonomi dan Bisnis', 'Ekonomi dan Bisnis'),
  (5, '22 - Keperawatan', 'Keperawatan');
INSERT INTO program_studi (id, nama_prodi, jenjang_id, fakultas_id, label) VALUES
  (16, 'Akuntansi', 1, 2, 'Akuntansi (Sarjana)'),
  (118, 'Keperawatan', 1, 5, 'Keperawatan (Sarjana)');
INSERT INTO daya_tampung (prodi_id, tahun, daya_tampung) VALUES
  (118, 2024, 11), (16, 2025, 19);

-- Include a row with conflicting faculty and program codes to verify that its
-- presence does not reveal the other program to a faculty account.
INSERT INTO pendaftaran (
  no_pendaftaran, tahun_masuk, jenjang_id, jalur_id, fakultas_id, prodi_id,
  flag_lulus, flag_regist, dup_keep, tgl_daftar, status_verifikasi, sumber, flag_tahun_teks
) VALUES
  (1, 2024, 1, 1, 5, 118, 1, 1, 1, '2024-07-01', 'Terverifikasi', 'sarjana_dummy', 0),
  (2, 2024, 1, 1, 5, 118, 0, 0, 0, '2024-07-02', 'Menunggu', 'sarjana_dummy', 0),
  (3, 2023, 1, 1, 5, 118, 1, 0, 1, '2023-07-01', 'Terverifikasi', 'sarjana_dummy', 1),
  (4, 2025, 1, 1, 2,  16, 1, 1, 1, '2025-07-01', 'Terverifikasi', 'sarjana_dummy', 0),
  (5, 2025, 1, 1, 2,  16, 1, 0, 1, '2025-07-02', 'Terverifikasi', 'sarjana_dummy', 0),
  (6, 2025, 1, 1, 2,  16, 0, 0, 1, '2025-07-03', 'Ditolak', 'sarjana_dummy', 0),
  (7, 2025, 1, 1, 5,  16, 1, 1, 1, '2025-07-04', 'Terverifikasi', 'sarjana_dummy', 0);

INSERT INTO mahasiswa_aktif (
  nim, tahun_masuk, prodi_id, fakultas_id, jenjang_id,
  status_herregistrasi, jenis_herregistrasi, status_krs
)
SELECT
  'uji-' || id, tahun_masuk, prodi_id, fakultas_id, jenjang_id,
  CASE WHEN flag_lulus = 1 THEN 'Herregistrasi' ELSE 'Tidak Herregistrasi' END,
  CASE WHEN flag_lulus = 1 THEN 'Bayar Mandiri' END,
  CASE WHEN flag_regist = 1 THEN 'KRS' ELSE 'Tidak KRS' END
FROM pendaftaran;

INSERT INTO nilai_mahasiswa (prodi_id, fakultas_id, jenjang_id, mata_kuliah, jenis_nilai, status_nilai, tahun_masuk)
SELECT prodi_id, fakultas_id, jenjang_id, 'Mata Kuliah Uji',
       CASE WHEN flag_lulus = 1 THEN 'A' END,
       CASE WHEN flag_lulus = 1 THEN 'Lengkap' ELSE 'Null' END,
       tahun_masuk
FROM pendaftaran;
