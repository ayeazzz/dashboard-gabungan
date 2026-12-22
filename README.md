# Portal Analitik Akademik Unpad

Empat dashboard membaca dan merangkum data dari PostgreSQL.

- `/` — Keketatan SMUP (pendaftar, diterima, registrasi, daya tampung, rasio, historis)
- `/pmb` — Snapshot PMB (tren harian, status verifikasi berkas)
- `/herregistrasi` — Herregistrasi dan KRS
- `/nilai` — Kelengkapan data nilai

SMUP dan PMB mengikuti sheet `Dashboard` pada
`V2_FiturBaru_DataBaru_SMUP_PMB_Dummy (2).xlsx`; arti tiap metrik mengikuti sheet
`Calc` / `Calc_Prodi` di workbook yang sama.

## Status saat ini

| Database Supabase | Data yang dibaca aplikasi |
| --- | --- |
| SMUP/PMB | Pendaftaran, daya tampung, dan master akademik. Akun, sesi, dan hak akses tersimpan di skema `dashboard_access` pada database yang sama. |
| Herregistrasi | Data mahasiswa aktif, herregistrasi, dan KRS |
| Nilai | Data transaksi nilai yang sudah ada di database |

Empat akun awal sudah dibuat di Supabase SMUP/PMB. Saat login diaktifkan,
jumlah baris akademik yang diperiksa tetap sama. Langkah berikutnya adalah
[uji Preview di Vercel](#preview-di-vercel).

## Menjalankan aplikasi dengan Supabase

```bash
npm install
npm run dev
```

Gunakan empat URL koneksi di `.env.local`, lalu buka
`http://localhost:3000/login` atau port yang ditampilkan di terminal.
Masuk dengan kata sandi terakhir yang berlaku. Akun yang masih memakai kata
sandi sementara diminta menggantinya setelah login.

## Preview di Vercel

1. Dari folder repo, jalankan `npx vercel link` dan pilih project Vercel yang
   akan digunakan. Preset framework memakai **Next.js** dengan build standar
   Next.js atau `npm run build`. [Dokumentasi Vercel CLI](https://vercel.com/docs/projects/deploy-from-cli)
2. Buka **Project Settings → Environment Variables** dan isi variabel berikut
   untuk lingkungan **Preview**. Simpan keempat URL sebagai variabel
   **Sensitive**. [Pengaturan variabel Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables) · [Variabel sensitif](https://vercel.com/docs/environment-variables/sensitive-environment-variables)

   | Variabel server | Isi |
   | --- | --- |
   | `DATABASE_URL_SMUP` | URL Supabase untuk SMUP dan PMB |
   | `DATABASE_URL_HERREG` | URL Supabase untuk Herregistrasi |
   | `DATABASE_URL_NILAI` | URL Supabase untuk Nilai |
   | `DATABASE_URL_AUTH` | Salin nilai `DATABASE_URL_SMUP` untuk menggunakan akun yang sudah dibuat |
   | `SUPABASE_DB_CA` | Isi lengkap file sertifikat CA Supabase dalam format PEM |

   Untuk keempat URL, gunakan **Transaction pooler** Supabase pada port
   `6543`. Gunakan URL yang sama dengan konfigurasi lokal, lalu hapus
   parameter `sslrootcert` dari salinan untuk Vercel karena path tersebut
   menunjuk ke file di laptop. Aplikasi memakai isi PEM dari
   `SUPABASE_DB_CA` untuk memverifikasi koneksi. Tempel seluruh teks dari
   `BEGIN CERTIFICATE` sampai `END CERTIFICATE` dengan baris aslinya.
   Sertifikat bisa diambil dari **Database Settings → SSL Configuration**
   di Supabase. [Panduan SSL Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement)

3. Buat deployment Preview dari folder repo.

   ```bash
   npx vercel deploy --environment=preview
   ```

   Jika memakai integrasi Git yang sudah terhubung, alternatifnya adalah
   commit dan push ke branch non-produksi setelah variabel Preview tersedia.
   Perubahan variabel baru berlaku pada deployment berikutnya. [Preview Deployment](https://vercel.com/docs/deployments/environments) · [Deploy melalui CLI](https://vercel.com/docs/cli/deploy)
4. Buka URL Preview di `/login`. Uji Super Admin, Admin, dan satu Akun
   Fakultas. Periksa data di keempat dashboard serta akses langsung ke
   `/kelola-akun`. Admin dan Akun Fakultas harus ditolak dari halaman itu.

Preview menggunakan database dan akun Supabase yang sama dengan aplikasi
lokal. Perubahan kata sandi atau role lewat **Kelola Akun** di Preview juga
berlaku saat masuk dari aplikasi lokal. Akun awal sudah tersedia, sehingga
build Vercel cukup menjalankan build aplikasi, tanpa migrasi atau seed.
Simpan URL dan kata sandi di luar Git dan gunakan variabel server tanpa
awalan `NEXT_PUBLIC_`.

## Akun dan akses

| Username awal | Akses |
| --- | --- |
| `superadmin` | Semua fakultas dan Kelola Akun |
| `admin` | Semua fakultas |
| `admin.keperawatan` | 22 - Keperawatan |
| `admin.feb` | 12 - Ekonomi dan Bisnis |

Super Admin dapat membuat akun, mengubah role dan fakultas, mereset kata
sandi, serta mengaktifkan atau menonaktifkan akun. Kata sandi sementara
ditampilkan saat akun dibuat atau direset dan harus diganti saat login.
Reset dan penonaktifan mengakhiri semua sesi akun terkait.

Untuk Akun Fakultas, Super Admin dapat memilih akses ke **SMUP dan PMB**,
**Herregistrasi dan KRS**, dan **Nilai Mahasiswa** secara terpisah. Akun lama
mendapat semua akses dashboard saat migrasi dijalankan. Setiap pengguna
dapat mengganti kata sandinya sendiri dari menu profil di navbar dengan
memasukkan kata sandi saat ini. Proses itu mengakhiri sesi lain milik akun.

Untuk memperbarui database akun yang sudah ada, jalankan `npm run db:migrate:auth`
sebelum menjalankan versi aplikasi yang baru. Seed akun tidak diperlukan
untuk memperbarui hak akses.

## Setup akun untuk database baru

Untuk menyiapkan database akun yang masih kosong, atur `DATABASE_URL_AUTH`
ke PostgreSQL tujuan dan jalankan perintah dari mesin yang memiliki
koneksi pemilik skema. Seed akun membaca
tabel master fakultas dari `DATABASE_URL_SMUP` (atau `DATABASE_URL`),
`DATABASE_URL_HERREG`, dan `DATABASE_URL_NILAI`. Untuk menjalankan perintah
ini terhadap Supabase dari mesin lokal, gunakan `sslmode=verify-full` dan
`sslrootcert` yang menunjuk ke file CA di mesin tersebut. Isi kata sandi awal
yang unik dengan panjang 12 hingga 128 karakter.

| Username | Variabel kata sandi | Akses |
| --- | --- | --- |
| `superadmin` | `AUTH_SEED_SUPERADMIN_PASSWORD` | Super Admin |
| `admin` | `AUTH_SEED_ADMIN_PASSWORD` | Admin |
| `admin.keperawatan` | `AUTH_SEED_KEPERAWATAN_PASSWORD` | Keperawatan |
| `admin.feb` | `AUTH_SEED_FEB_PASSWORD` | Ekonomi dan Bisnis |

```bash
npm run db:migrate:auth
npm run db:seed:auth
```

Seed akun menyimpan hash kata sandi dan mempertahankan akun yang sudah ada
jika dijalankan ulang. Di sisi lain, `db:setup`, `db:setup:herreg`, dan
`db:setup:nilai` membuat ulang tabel akademik. Gunakan ketiganya hanya untuk
database uji yang memang akan diisi ulang.

## Demo lokal jalur Kerja Sama dan Fast Track

Jalankan `npm run dev:smup-demo` untuk membuka salinan dashboard dengan
database lokal sementara. Terminal menampilkan alamat dan akun demo.
Pendaftar dummy dibuat untuk tujuh varian Kerja Sama S1, D4, dan Spesialis.
Kuota dummy Kerja Sama dan Fast Track tersedia untuk prodi dan tahun 2020–2025
yang memiliki kuota tahunan positif pada data acuan. Angka kuota di mode demo
adalah simulasi. Database demo dibuat ulang setiap kali perintah dijalankan.

## Verifikasi akses secara lokal

```bash
npm install
npx playwright install chromium
npm run lint
npm run test:access
```

`test:access` membangun aplikasi Next.js dan mengujinya di Chromium dengan
PostgreSQL PGlite sementara. Semua URL database pada proses uji diarahkan ke
loopback. Tes memakai empat akun seed dengan kata sandi acak serta data akademik
contoh. Docker dan layanan database eksternal tidak diperlukan. Jika Chromium
sudah tersedia, `PLAYWRIGHT_EXECUTABLE_PATH` dapat diisi dengan path executable.

Tes memeriksa login pertama, batas percobaan, sesi kedaluwarsa dan dicabut,
pemisahan fakultas di keempat dashboard, perubahan filter, akses Kelola Akun
melalui halaman dan Server Action, serta dua perubahan akun yang bersamaan.
Tes terpisah `npm test` memeriksa angka acuan workbook dan konsistensi data mock.
Untuk mengulangnya secara lokal, arahkan `DATABASE_URL` dan `DATABASE_URL_SMUP`
ke database SMUP uji yang sudah diisi dengan `db:setup`.

## Pemulihan rilis

Jika deployment gagal, pulihkan versi terakhir yang tetap melindungi
dashboard atau gunakan halaman pemeliharaan. Pertahankan skema akun dan
data yang sudah ada. Setelah perbaikan, uji login, akses per role, serta
pencabutan sesi pada URL deployment.

## Filter

Enam filter, semuanya tersimpan di URL sehingga bisa dibagikan:

| Param      | Nilai                                                 |
| ---------- | ----------------------------------------------------- |
| `jenjang`  | nama jenjang, kosong = semua                          |
| `jalur`    | nama jalur masuk                                      |
| `fakultas` | `nama_lengkap` (mis. `13 - Kedokteran`)               |
| `prodi`    | label `Prodi (Jenjang)`                               |
| `tahun`    | angka tahun masuk                                     |
| `mode`     | `dedup` untuk membuang nomor pendaftaran ganda        |

## Arsitektur

- Modul kueri di `lib/dashboard/` menghitung agregat di SQL. Browser menerima
  hasil yang sudah dibatasi sesuai akses akun.
- Rute di `app/(dashboard)/` memeriksa sesi di server. `<Suspense>` memisahkan
  shell dari hasil yang dimuat pada saat permintaan.
- Filter bar menyimpan pilihan pengguna di URL. Kode fakultas akun diambil
  dari sesi server sebelum kueri dashboard berjalan.

## Arti angka

- **KPI & chart SMUP** memakai baris dengan `flag_tahun_teks = 0`. Data acuan
  sebelum tambahan dummy mencatat 40.049 dari 43.832 baris.
- **Tabel 211 prodi, peringkat, dan matriks historis** memakai seluruh baris — sama
  seperti `Calc_Prodi` di workbook. Karena itu total kolomnya bisa melebihi KPI.
- **Daya tampung efektif** memakai jumlah rincian jalur umum bila tersedia
  atau kuota tahunan prodi (`daya_tampung`). Total acuan 2025 adalah 14.471.
  Rincian khusus Kerja Sama dan Fast Track dipakai saat jalur itu dipilih.
- **Mode Dedup** hanya membuang baris dengan `dup_keep = 0` (27 baris).
- **Status verifikasi** dicocokkan dengan awalan `Terverifikasi*`, `Menunggu*`,
  `Ditolak*`. Tiga kategori ini mencakup seluruh baris (termasuk tahun-teks) dan
  berjumlah 43.157; 675 baris berstatus lain tidak dihitung.

## Selisih yang diketahui terhadap workbook

1. Sebagian baris di workbook punya label prodi alias yang tidak masuk tabel
   `Calc_Prodi`, sehingga total tabelnya 42.980 (bukan 43.830) dan rata-rata
   keketatan 54,49%. Dari database hasilnya 54,6%.
2. Tanggal pendaftaran pada data dummy dibangkitkan acak, jadi tren harian tidak
   bisa sama persis dengan `Calc!B100:B129`. Angka dihitung dari `tgl_daftar`.
3. Chart fakultas di workbook hanya memuat 17 dari 19 fakultas; di sini semua
   fakultas berdata ditampilkan.
4. Dua baris tanpa `prodi_id` (`Kebidanan`, `Kearsipan Digital`) tidak punya
   pemetaan di tabel master, jadi tidak masuk tabel per prodi.
