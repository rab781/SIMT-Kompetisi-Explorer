# Portal Lomba Mahasiswa

Portal untuk menemukan lomba mahasiswa yang masih buka dan mencari rekan satu tim. **Status: katalog, formulir kiriman, dan admin sudah berjalan; 30 lomba awal tersedia sebagai draf.**

## Menjalankan
Butuh Node.js 24+ dan Docker Desktop (untuk database lokal).

```bash
npm install
npm run dev
```

Buka http://localhost:3200. Halaman membaca Supabase lokal, jadi jalankan `npm run db:start`, `npm run db:migrate`, dan salin `.env.example` ke `apps/web/.env.local` lebih dulu.

## Membuka halaman admin
Isi `SUPABASE_SERVICE_ROLE_KEY` di `apps/web/.env.local` dengan `SECRET_KEY` dari `npx supabase status -o env`, lalu buat akun:

```bash
npm run admin:create -- email@contoh.id "Nama Admin"
```

Kata sandi acak ditampilkan sekali. Masuk di http://localhost:3200/admin.

## Mengisi lomba awal
```bash
npm run lomba:import
```

Perintah ini memasukkan `data/lomba-awal.json` sebagai "Belum terbit". Lomba yang sudah ada atau lewat tenggat dilewati, jadi suntingan admin tidak tertimpa. Kolom `note` di berkas itu mencatat data yang bertentangan atau tidak disebutkan sumber. Periksa dan terbitkan tiap lomba di `/admin/lomba`.

## Mengambil data dari sumber
```bash
npm run scrape -- --source=<id> --dry-run   # laporan saja, tidak menyimpan
npm run scrape                              # semua sumber aktif
```

Belum ada sumber yang terdaftar karena belum ada izin; lihat [riset sumber](docs/RISET-SUMBER.md). Isi `SCRAPER_CONTACT_URL` dan `DATABASE_URL` lebih dulu.

## Pemeriksaan
```bash
npm run check
npm test
npm run test:db                    # butuh npm run db:start dan npm run db:migrate
npx playwright install chromium   # sekali saja
npm run build
npm run test:e2e
```

## Dokumen
- [Analisis proyek lama](docs/ANALISIS.md)
- [Riset sumber lomba](docs/RISET-SUMBER.md)
- [Deploy ke komputer lab](docs/DEPLOY.md)
- [Spec katalog lomba](.kiro/specs/katalog-lomba/tasks.md)
- [Spec pencarian tim](.kiro/specs/pencarian-tim/tasks.md)
- Kode Python lama ada di `legacy/` sebagai rujukan.
