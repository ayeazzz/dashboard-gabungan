# Status Portal Analitik Akademik

## Sudah tersedia

- SMUP, PMB, Herregistrasi, dan Nilai membaca data Supabase melalui kueri server. Filter disimpan di URL dan cakupan fakultas ditentukan dari akun.
- Login dengan username dan kata sandi, ganti kata sandi sementara, logout, dan tiga role sudah berjalan. Akun dan hak akses tersimpan di `dashboard_access` pada Supabase SMUP/PMB.
- Super Admin dapat mengelola akun dari dashboard. Admin bisa melihat semua fakultas. Akun Fakultas melihat data fakultas yang ditetapkan ke akunnya.
- Build, tes akses di browser, login keempat akun awal Supabase, dan kueri dashboard dari aplikasi lokal sudah diverifikasi.

## Checkpoint berikutnya

- [ ] Buat [Preview Deployment Vercel](README.md#preview-di-vercel) dengan konfigurasi server untuk database yang sudah dipakai aplikasi.
- [ ] Uji login, keempat dashboard, dan Kelola Akun di URL Preview.

[Rincian fase dan pengujian akses](PLAN-LOGIN-AKSES.md) · [Referensi desain](design.md)
