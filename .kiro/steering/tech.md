# Teknologi

## Stack
| Lapisan | Pilihan | Alasan |
|---|---|---|
| Bahasa | TypeScript 6.0 (strict; versi 7 belum didukung typescript-eslint) | Satu bahasa untuk web dan scraper; tipe data dipakai bersama |
| Web | Next.js App Router | Halaman lomba dirender di server agar terindeks mesin pencari |
| UI | Tailwind CSS; token warna bernama sama dengan shadcn/ui | Halaman publik cukup dengan elemen HTML bawaan; shadcn/ui ditambahkan saat perlu dialog atau menu |
| Database | PostgreSQL di Supabase | Relasi, full-text search, `pg_trgm`, dan RLS dalam satu layanan |
| Akses DB | Web: `supabase-js` dan fungsi SQL. Scraper: Drizzle ORM. Skema: migrasi SQL | Web tunduk pada RLS; scraper memerlukan transaksi |
| Login | Supabase Auth | Terhubung langsung dengan RLS |
| Scraper | Node.js + Cheerio + Zod | HTML dan JSON tanpa browser; setiap hasil divalidasi |
| Jadwal | GitHub Actions cron | Cukup untuk beban harian |
| Test | Vitest, Playwright | Unit/integrasi dan alur pengguna |

Pakai versi stabil terbaru saat inisialisasi, lalu kunci dengan `package-lock.json`.

## Mengapa tidak melanjutkan Streamlit + SQLite
Streamlit tidak cocok untuk halaman publik per lomba, login, dan SEO. SQLite dalam repo tidak cocok untuk banyak pengguna yang menulis bersamaan. Kode Python tetap disimpan di `legacy/` sebagai rujukan.

## Aturan kode
- Input dari luar (form, API, scraper) wajib lewat skema Zod.
- Simpan waktu sebagai `timestamptz`. Tampilkan dan hitung batas hari dalam `Asia/Jakarta`.
- Tabel berisi data pengguna wajib memakai RLS, dan setiap kebijakannya punya test.
- `SUPABASE_SERVICE_ROLE_KEY` hanya untuk scraper dan server, tidak pernah memakai awalan `NEXT_PUBLIC_`.
- Jangan memakai `dangerouslySetInnerHTML` untuk konten pengguna atau hasil scraping.
- Teks antarmuka berbahasa Indonesia. Nama kode berbahasa Inggris, kecuali istilah domain `lomba`.

## Perintah
| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan web |
| `npm run check` | Typecheck dan lint |
| `npm test` | Unit dan integrasi |
| `npm run test:db` | RLS dan aturan SQL pada database lokal |
| `npm run test:e2e` | Playwright |
| `npm run db:start` | Menjalankan Supabase lokal |
| `npm run db:migrate` | Menerapkan migrasi ke database lokal |
| `npm run admin:create -- <email> "<nama>"` | Membuat akun admin di database pada `apps/web/.env.local` |
| `npm run scrape -- --source=<id> --dry-run` | Uji satu sumber tanpa menulis ke database |
