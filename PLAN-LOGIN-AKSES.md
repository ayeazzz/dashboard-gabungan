# Rencana implementasi login dan hak akses dashboard Unpad

Fase 1–5 sudah diuji secara lokal. Koneksi ke tiga database Supabase
dan login akun awal juga sudah diverifikasi dari aplikasi yang berjalan di
laptop. Verifikasi di Vercel masih terbuka.

## Ruang lingkup

Pengguna masuk dengan username dan kata sandi dari halaman `/login`. Aplikasi mengelola login dan sesi, sedangkan PostgreSQL di Supabase menyimpan akun dan hak akses. Super Admin membuat akun langsung dari menu **Kelola Akun**. Alur versi pertama berjalan tanpa undangan atau verifikasi email.

| Role | Data dan fitur dashboard | Pengelolaan akun |
| --- | --- | --- |
| Super Admin | Empat dashboard dan semua fakultas | Lihat, buat, ubah role atau fakultas, reset kata sandi, aktifkan, dan nonaktifkan akun |
| Admin | Empat dashboard dan semua fakultas | Akses ditolak |
| Akun Fakultas | Empat dashboard dengan hasil terbatas pada satu fakultas milik akun | Akses ditolak |

Empat dashboard yang dilindungi adalah SMUP (`/`), PMB (`/pmb`), Herregistrasi (`/herregistrasi`), dan Nilai (`/nilai`). Akun Fakultas wajib punya tepat satu fakultas. Beberapa akun dapat ditetapkan ke fakultas yang sama.

## Fase 1 — Siapkan skema akun dan seed

**Tujuan.** Sediakan satu sumber akun dan hak akses yang bisa digunakan oleh keempat dashboard, tanpa memuat ulang data akademik.

- Tambah migrasi terpisah untuk akun dan sesi. Akun menyimpan username unik, nama tampilan, hash kata sandi, role, kode fakultas, status aktif, dan status wajib ganti kata sandi. Terapkan aturan fakultas wajib untuk Akun Fakultas dan kosong untuk dua role lain.
- Gunakan kode fakultas yang stabil. Cocokkan kode itu dengan master di database SMUP/PMB, Herregistrasi, dan Nilai sebelum mengandalkannya untuk otorisasi. Nama fakultas tetap dipakai sebagai label tampilan.
- Buat seed akun yang bisa dijalankan ulang tanpa menimpa akun yang sudah ada, termasuk role, fakultas, dan kata sandi yang sudah diganti. Ambil kata sandi awal dari konfigurasi saat seed dijalankan. Simpan hanya hash dan hindari mencetak kata sandi ke log.

| Username awal | Role | Fakultas |
| --- | --- | --- |
| `superadmin` | Super Admin | Semua fakultas |
| `admin` | Admin | Semua fakultas |
| `admin.keperawatan` | Akun Fakultas | 22 - Keperawatan |
| `admin.feb` | Akun Fakultas | 12 - Ekonomi dan Bisnis |

Keperawatan dan Ekonomi dan Bisnis adalah pilihan untuk menguji pembatasan data dengan dua fakultas berbeda.

**Checkpoint**

- [x] Migrasi berhasil di database pengujian dan data pada tabel akademik uji tetap utuh.
- [x] Seed membuat empat akun sesuai tabel. Menjalankannya lagi tidak menggandakan akun atau menimpa perubahan pada akun yang sudah ada.
- [x] Kedua kode fakultas seed cocok di ketiga database Supabase. Database pengujian menolak username duplikat dan penetapan fakultas yang tidak valid.

## Fase 2 — Buat login, sesi, dan proteksi halaman

**Tujuan.** Pastikan hanya pengguna dengan akun aktif yang bisa memuat dashboard.

- Tambah halaman `/login`, aksi login dan logout, serta halaman untuk mengganti kata sandi sementara. Akun yang wajib mengganti kata sandi diarahkan ke halaman ganti kata sandi sebelum membuka dashboard.
- Verifikasi kata sandi menggunakan pustaka hashing yang teruji. Batasi percobaan login dan gunakan pesan yang sama untuk kredensial salah agar status username tidak terungkap.
- Simpan sesi dengan masa berlaku di server dan kirim token melalui cookie dengan atribut `HttpOnly`, `SameSite`, dan `Secure` di produksi. Setelah logout, cabut sesi di server.
- Gunakan pemeriksaan sesi terpusat di server sebelum mengambil data pada setiap dashboard. Baca role, fakultas, dan status akun dari sumber akun untuk tiap permintaan yang memerlukan otorisasi. Pisahkan halaman login dari layout dashboard dan letakkan pembacaan sesi di dalam batas `Suspense` yang sesuai dengan konfigurasi Cache Components.
- Setelah mengganti kata sandi, pengguna diarahkan ke dashboard. Cakupan data Akun Fakultas mengikuti pembatasan Fase 3.

**Checkpoint**

- [x] Pengunjung tanpa sesi diarahkan ke login dari keempat rute sebelum kueri dashboard berjalan.
- [x] Keempat akun seed bisa login, mengganti kata sandi awal, dan logout di pengujian lokal. Sesi yang dicabut atau kedaluwarsa ditolak saat dipakai ulang.
- [x] Login dengan kredensial salah dan akses dari akun nonaktif ditolak. Batas percobaan login teruji. Build Next.js berhasil dengan pembacaan sesi saat permintaan.

## Fase 3 — Batasi data per fakultas

**Tujuan.** Terapkan batas fakultas pada sumber data, termasuk hasil agregat dan daftar opsi.

- Tambahkan batas akses fakultas dari sesi ke fungsi dalam `lib/dashboard/query.ts` untuk SMUP dan PMB, `query-herregistrasi.ts`, serta `query-nilai.ts`. Parameter URL tetap dapat menyaring hasil di dalam batas tersebut. Jika pemetaan fakultas akun gagal, hentikan pengambilan data.
- Terapkan batas itu pada KPI, grafik, tabel, peringkat, tren historis, dan kueri master untuk opsi prodi. Periksa jalur kueri SMUP yang sengaja mengabaikan filter tahun atau prodi agar batas fakultas akun tetap berlaku.
- Untuk Akun Fakultas, tampilkan nama fakultas yang ditetapkan dan saring opsi prodi di server. Reset mengosongkan filter yang dapat diedit. Untuk Admin dan Super Admin, pertahankan pilihan semua fakultas dan filter yang sekarang tersedia.
- Tampilkan status gagal memuat saat kueri gagal dan status kosong saat kueri berhasil tanpa hasil. Cegah hasil yang sudah dibatasi untuk satu fakultas digunakan kembali di sesi akun lain.

**Checkpoint**

- [x] Akun Keperawatan dan Ekonomi dan Bisnis masing-masing hanya menerima angka, baris tabel, dan opsi prodi fakultasnya di keempat dashboard pada uji lokal.
- [x] Mengubah parameter `fakultas` atau `prodi` di URL, mereset filter, dan membuka tren historis tidak membuka data fakultas lain. Perpindahan akun pada browser yang sama juga diuji.
- [x] Admin dan Super Admin bisa melihat angka lintas fakultas dan memfilter ke satu fakultas. Kueri database yang gagal menampilkan status gagal memuat.

## Fase 4 — Tambahkan Kelola Akun

**Tujuan.** Beri Super Admin cara mengelola akun dari aplikasi.

- Buat halaman `/kelola-akun` untuk melihat akun dan statusnya. Form pembuatan atau pengeditan meminta fakultas ketika role yang dipilih adalah Akun Fakultas.
- Buat kata sandi sementara yang ditampilkan sekali saat akun dibuat atau direset. Super Admin menyampaikannya langsung ke petugas. Reset mencabut sesi sebelumnya dan mewajibkan penggantian kata sandi pada login berikutnya.
- Periksa role Super Admin pada pembacaan daftar akun dan setiap aksi tulis. Tampilkan tautan menu hanya untuk Super Admin. Perubahan role, fakultas, atau status harus berlaku pada permintaan berikutnya.
- Jaga keberadaan minimal satu Super Admin aktif. Lakukan pemeriksaan dan perubahan terkait dalam transaksi yang tetap benar ketika dua Super Admin mengelola akun bersamaan.

**Checkpoint**

- [x] Super Admin bisa membuat akun fakultas, mengubah penetapannya, mereset kata sandi, serta menonaktifkan dan mengaktifkan kembali akun di pengujian lokal.
- [x] Admin dan Akun Fakultas ditolak saat membuka URL Kelola Akun dan saat memanggil Server Action secara langsung.
- [x] Akun yang masih login mengikuti role dan fakultas terbarunya pada permintaan berikutnya. Reset kata sandi dan penonaktifan mencabut sesi. Perubahan bersamaan yang akan menonaktifkan atau menurunkan role Super Admin aktif terakhir ditolak.

## Fase 5 — Verifikasi dan siapkan rilis

**Tujuan.** Jalankan alur lengkap di lingkungan pengujian sebelum mengaktifkan fitur di deployment utama.

- Jalankan lint, pemeriksaan tipe, build, dan tes yang relevan. Tambah tes regresi untuk pembatasan fakultas, akses Kelola Akun, dan pencabutan sesi.
- Jalankan pengujian langsung dengan empat akun seed di empat rute. Bandingkan angka dari kedua akun fakultas dengan kueri database yang dibatasi ke fakultas masing-masing.
- Dokumentasikan konfigurasi database akun, cara menjalankan migrasi dan seed, cara menyiapkan Super Admin pertama, dan cara mereset kata sandi.
- Urutan rilis adalah migrasi akun, siapkan akun awal, deploy aplikasi, lalu verifikasi login dan akses setiap role. Jika rilis perlu dipulihkan, gunakan versi yang tetap melindungi rute dashboard atau tampilkan halaman pemeliharaan sampai proteksi tersedia.

**Checkpoint akhir**

- [x] Alur login dan akses diuji ulang pada build produksi lokal, termasuk uji URL langsung, perubahan role, sesi yang dicabut, dan mutasi akun bersamaan.
- [x] Keempat dashboard membaca PostgreSQL uji lokal dengan cakupan yang benar untuk keempat akun seed. Tes angka acuan workbook dan konsistensi Nilai juga lulus.
- [x] Cara mengulang tes, setup akun awal, dan pemulihan rilis tersedia di [README.md](README.md).
- [x] Skema akun dan empat akun awal dibuat di Supabase SMUP/PMB. Pemeriksaan sebelum dan sesudah menunjukkan jumlah baris akademik tetap sama di ketiga database.
- [x] Login awal dan kueri dashboard dengan cakupan semua fakultas, Keperawatan, dan Ekonomi dan Bisnis berhasil diuji dari lokal dengan Supabase.
- [ ] Verifikasi login, data keempat dashboard, dan Kelola Akun di [Preview Vercel](README.md#preview-di-vercel).
