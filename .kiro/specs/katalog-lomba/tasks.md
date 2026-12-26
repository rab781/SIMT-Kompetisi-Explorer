# Tasks: Katalog Lomba

Setiap task selesai setelah test terkait dan `npm run check` lulus.

- [x] 1. Siapkan proyek
  - [x] 1.1 Pindahkan kode Python ke `legacy/`; buat workspace `apps/web` dan `packages/*`
  - [x] 1.2 Atur TypeScript strict, lint, Vitest, Playwright, dan CI
  - [x] 1.3 Tambahkan aturan `.gitignore` serta hentikan pelacakan database, CSV, dan `__pycache__`
  - [x] 1.4 Siapkan Supabase lokal dan `.env.example`
- [x] 2. Aturan domain
  - [x] 2.1 Buat skema Zod `LombaDraft`, filter, dan kiriman _(R1.4, R1.7, R5.5)_
  - [x] 2.2 Buat pembaca tanggal Indonesia dan fungsi status _(R2.1-R2.4)_
  - [x] 2.3 Buat normalisasi URL, slug, dan pencocokan _(R6.1, R6.2)_
- [x] 3. Database
  - [x] 3.1 Buat tabel, constraint, dan indeks pencarian _(R1.2, R6.3)_
  - [x] 3.2 Buat RLS dan test untuk anonim, pengguna, dan admin _(R7.3, R8.1)_
  - [x] 3.3 Samakan status SQL dengan fungsi domain _(R2.4)_
- [x] 4. Inti scraper
  - [x] 4.1 Buat fetcher dengan robots, jeda, timeout, retry, dan perlindungan IP privat _(R5.2, R5.3)_
  - [x] 4.2 Buat skema Drizzle untuk tabel scraper beserta test kesesuaiannya dengan database
  - [x] 4.3 Buat runner, transaksi, kunci, dan pengaman penurunan jumlah _(R5.4-R5.8)_
  - [x] 4.4 Buat mode `--dry-run` dengan laporan diterima dan ditolak
- [ ] 5. Riset sumber lomba mahasiswa
  - [x] 5.1 Cari dan tinjau sumber yang memuat lomba mahasiswa aktif, termasuk lomba.co.id dan luarkampus.id; catat ketentuannya ([hasil](../../../docs/RISET-SUMBER.md))
  - [ ] 5.2 Pilih sumber pertama bersama pemilik proyek. Calon: Silomba (dipilih 26 Desember 2026), menunggu izin tertulis
- [x] 6. Halaman publik
  - [x] 6.1 Buat layout, token desain, dan komponen dasar _(R9.2, R9.3)_
  - [x] 6.2 Buat katalog, pencarian, filter URL, dan pagination _(R1.1-R1.6)_
  - [x] 6.3 Buat detail lomba, sumber, peringatan data lama, dan metadata _(R3.1-R3.5)_
  - [x] 6.4 Buat halaman penyelenggara _(R4.1, R4.2)_
- [x] 7. Kiriman dan admin
  - [x] 7.1 Buat formulir kirim, koreksi, dan penghapusan serta penghapusan email kontak setelah 90 hari _(R7.1-R7.4)_
  - [x] 7.2 Buat login admin dan antrean tinjauan _(R8.1, R8.2)_
  - [x] 7.3 Buat penggabungan duplikat dan `locked_fields` _(R6.2, R6.4)_
  - [x] 7.4 Buat pemantauan sumber dan audit log _(R8.3, R8.4)_
- [ ] 8. Sumber lomba aktif
  - [ ] 8.1 Buat adapter untuk sumber pilihan task 5.2 _(R5.1)_. Dimulai setelah izin tertulis diterima
  - [ ] 8.2 Tambahkan adapter lain satu per satu
  - [x] 8.3 Masukkan 30 lomba aktif yang telah dicocokkan dengan situs atau panduan resmi. Semua masih berstatus "Belum terbit" sampai diperiksa admin.
- [ ] 9. Siap rilis
  - [ ] 9.1 Aktifkan jadwal harian dan notifikasi kegagalan _(R5.1)_
  - [x] 9.2 Jalankan test E2E, aksesibilitas, keamanan, dan kinerja _(R9.1-R9.3)_
  - [x] 9.3 Terbitkan `/tentang-data`, kebijakan privasi, dan kontak
  - [ ] 9.4 Deploy setelah disetujui pemilik proyek. Rencana: komputer lab lewat Cloudflare Tunnel dan Supabase Cloud, langkahnya di `docs/DEPLOY.md`. Sebelumnya: isi `OPERATOR_NAME` dan `CONTACT_EMAIL`, lalu cocokkan `/privasi` dengan penyedia hosting yang dipilih. Pastikan hosting memaksa HTTPS (HSTS) dan menimpa `x-forwarded-for`

**Titik periksa:** tinjau hasil setelah task 3, 5, 7, dan 9. Jika task 5.1 tidak meloloskan sumber mana pun, portal tetap dapat dirilis dengan kiriman dan input admin.
