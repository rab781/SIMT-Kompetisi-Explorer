# Design: Katalog Lomba

## Ringkasan
Scraper dan web adalah proses terpisah yang bertemu di PostgreSQL. Web tetap berjalan ketika sebuah sumber gagal.

```mermaid
flowchart LR
  S[Sumber berizin] --> A[Adapter]
  K[Kiriman] --> V[Validasi Zod]
  A --> V
  V --> N[Normalisasi]
  N --> D{Cocok?}
  D -->|pasti| L[(lomba)]
  D -->|ragu| R[Tinjauan admin]
  R --> L
  L --> W[Next.js]
```

## Model data
```mermaid
erDiagram
  organizers ||--o{ lomba : menyelenggarakan
  lomba ||--o{ lomba_sources : berasal_dari
  sources ||--o{ lomba_sources : menyediakan
  sources ||--o{ scrape_runs : dijalankan
```

| Tabel | Kolom penting |
|---|---|
| `organizers` | `id`, `name`, `normalized_name`, `website` |
| `lomba` | `id`, `slug` unik, `title`, `edition_year`, `organizer_id`, `organizer_name`, `official_url`, `official_url_key`, `summary`, `registration_opens_at`, `registration_closes_at`, `deadline_time_known`, `starts_at`, `ends_at`, `fee_type`, `fee_min`, `fee_max`, `format`, `province_code`, `open_to_students`, `education_levels[]`, `fields[]`, `participation`, `team_min`, `team_max`, `publication_status`, `locked_fields[]`, `merged_into`, `search_vector`, `last_verified_at` |
| `sources` | `id`, `name`, `base_url`, `mode`, `status`, `robots_checked_at`, `terms_checked_at`, `terms_note` |
| `lomba_sources` | `lomba_id`, `source_id`, `external_id`, `source_url`, `content_hash`, `last_seen_at`; unik pada (`source_id`, `external_id`) |
| `scrape_runs` | `source_id`, `started_at`, `finished_at`, `status`, `found`, `accepted`, `rejected`, `error_summary` |
| `submissions` | `reference`, `payload`, `kind`, `status`, `contact_email` |
| `review_items` | `kind`, `payload`, `status`, `decided_by`, `decided_at` |
| `admins` | `user_id`, `name`; hanya dapat diisi lewat server atau SQL |
| `audit_logs` | `actor_id`, `action`, `entity`, `before`, `after`, `created_at` |

`contact_email` hanya dapat dibaca admin. Email dan pesan kiriman dihapus 90 hari setelah kiriman selesai diproses.

## Status lomba
Status tidak disimpan karena berubah seiring waktu. Fungsi murni di `packages/domain` dan ekspresi SQL yang setara memakai aturan berikut:

| Urutan | Kondisi | Status |
|---:|---|---|
| 1 | Tenggat kosong | `unknown` |
| 2 | Sekarang melewati tenggat | `closed` |
| 3 | Pendaftaran belum dibuka | `upcoming` |
| 4 | Lainnya | `open` |

Test yang sama dijalankan pada kedua versi agar tidak berbeda.

## Kontrak adapter
```ts
export interface SourceAdapter {
  id: string;
  hosts: readonly string[]; // satu-satunya domain yang boleh diminta
  discover(ctx: DiscoverContext): AsyncIterable<SourceRef>;
  parse(ref: SourceRef, body: string): LombaFacts; // core menambahkan externalId dan sourceUrl
}

export type LombaDraft = {
  externalId: string;
  sourceUrl: string;
  officialUrl: string | null;
  title: string;
  organizerName: string | null;
  registrationClosesAt: ParsedDate | null;
  openToStudents: boolean | null; // null tanpa jenjang kuliah berarti masuk tinjauan
  // Field lain nullable; nilai yang tidak ditemukan tidak ditebak.
  // Skema lengkap: packages/domain/src/lomba.ts
};

export type ParsedDate = { at: Date; timeKnown: boolean; raw: string };
```

Adapter hanya mencari dan membaca data. Pemeriksaan robots, jeda, percobaan ulang, validasi, dan penyimpanan ditangani `core`.

## Pipeline
1. Ambil kunci per sumber agar dua proses tidak berjalan bersamaan.
2. Periksa status sumber dan `robots.txt`.
3. Ambil semua data dan validasi; belum ada tulisan ke katalog.
4. Periksa kelengkapan dan penurunan jumlah.
5. Simpan dalam satu transaksi, lewati data dengan `content_hash` yang sama, dan hormati `locked_fields`.
6. Catat hasil di `scrape_runs`.

Aturan penyimpanan:
- Isi lomba mengikuti sumber pertamanya. Sumber lain hanya dicatat, sehingga data yang diperiksa manual tidak tertimpa.
- Kolom yang saling bergantung (misalnya jenis dan nominal biaya) diperbarui bersama. Bila satu dikunci admin, semuanya dilewati.
- Nilai yang hilang dari sumber tidak menghapus nilai lama.
- Lomba baru selalu `pending` dan masuk tinjauan. Yang tenggatnya sudah lewat tidak disimpan.
- Penurunan jumlah lebih dari 50% ditahan. Setelah admin menyetujuinya, proses berikutnya menyimpan data.
- `--dry-run` menjalankan jalur yang sama lalu membatalkan transaksinya. Sumber yang masih `paused` boleh diuji, asalkan robots dan ketentuannya sudah ditinjau.

Lomba yang hilang dari sumber tidak langsung dihapus. `last_seen_at` berhenti bergerak dan peringatan data lama akan muncul.

## Pencocokan
| Bukti | Tindakan |
|---|---|
| (`source_id`, `external_id`) sama | Perbarui |
| URL resmi ternormalisasi dan edisi sama | Gabungkan |
| URL resmi sama, edisi tidak diketahui | Tinjauan |
| Lebih dari satu lomba cocok pasti | Tinjauan |
| Kemiripan judul >= 0,65, edisi sama, tenggat berselisih <= 7 hari atau tidak diketahui | Tinjauan |
| Lainnya | Data baru |

Edisi berbeda selalu menjadi data baru. URL beranda, Linktree, dan profil media sosial tidak dianggap bukti yang cukup. Angka 0,65 adalah titik awal dan harus disetel dengan contoh berlabel.

## Halaman
| Route | Isi |
|---|---|
| `/` | Pencarian, tenggat terdekat, bidang |
| `/lomba` | Katalog dan filter |
| `/lomba/[slug]` | Detail, sumber, penyelenggara |
| `/penyelenggara/[id]` | Profil dan riwayat |
| `/kirim-lomba`, `/koreksi` | Formulir publik |
| `/tentang-data` | Sumber, metode, permintaan penghapusan |
| `/privasi`, `/kontak` | Data pribadi dan hak pengguna; pengelola dan penjelasan bot |
| `/admin/*` | Tinjauan, lomba, sumber |

Tabel tidak dipakai untuk daftar di layar kecil; gunakan kartu yang menampilkan judul, penyelenggara, tenggat, biaya, dan jenjang. Warna tidak menjadi satu-satunya penanda status.

## Pencarian
Gunakan `tsvector` konfigurasi `simple` untuk kata, ditambah `pg_trgm` untuk salah ketik. Pencocokan salah ketik hanya dipakai bila tidak ada lomba buka yang memuat semua kata kunci persis. Konfigurasi `simple` dipilih agar istilah Indonesia dan Inggris diperlakukan sama. Pagination memakai urutan `(registration_closes_at, id)` agar stabil.

Web memanggil fungsi SQL `search_lomba` lewat API Supabase sebagai `anon`, jadi RLS tetap berlaku. Fungsi ini hanya mengembalikan lomba terbit berstatus `open`; lomba lain tetap dapat dibuka dari alamatnya dan dari halaman penyelenggara. Kata "lomba" dan "kompetisi" dibuang dari kata kunci karena berlaku untuk semua isi portal.

## Kiriman dan admin
- Kiriman diperiksa Zod, lalu Turnstile, lalu disimpan `create_submission`, yang membatasi 10 kiriman per jam per IP. Hanya sidik IP yang disimpan dan dihapus setelah satu hari.
- Keputusan admin memakai fungsi SQL `admin_*` agar lomba, sumber, tinjauan, dan status kiriman berubah dalam satu transaksi. Fungsi berjalan sebagai pemanggil, jadi RLS tetap berlaku.
- Trigger mencatat setiap perubahan admin di `audit_logs` dan mengisi `locked_fields`. Tabel `submissions` tidak diaudit karena memuat email.
- Scraper wajib melewati kolom di `locked_fields`; database tidak memaksanya.
- Penggabungan memindahkan sumber dan mengarsipkan duplikat. Alamat lamanya dialihkan lewat `merged_into`.
- `pg_cron` menghapus email kontak dan pesan kiriman 90 hari setelah kiriman diputuskan.
- Sumber `kiriman` dan `laman-resmi` menandai asal data yang masuk tanpa scraper.

## Keamanan
- Anonim hanya membaca lomba berstatus `published`.
- Peran admin diperiksa di server dan RLS, bukan dari metadata yang dapat diubah pengguna.
- Tautan luar hanya menerima `http` dan `https`.
- Scraper hanya boleh mengakses domain pada adapter dan menolak alamat IP privat, termasuk setelah redirect.
- Formulir memakai Turnstile dan pembatasan per IP.
- Semua halaman mengirim Content-Security-Policy dan header pengaman lain dari `next.config.ts`. Layanan luar baru (gambar, skrip, analitik) harus ditambahkan di sana.

## Penanganan galat
| Keadaan | Respons |
|---|---|
| Format sumber berubah | Proses gagal, data lama tetap tampil |
| Sebagian data tidak valid | Data valid disimpan selama lolos batas penurunan jumlah |
| Database tidak tersedia | Halaman galat dengan tombol coba lagi |
| Pencarian tidak valid | Nilai filter dibuang dan nilai bawaan dipakai |

## Strategi test
- **Unit:** status di batas waktu WIB, format tanggal Indonesia, normalisasi URL, pencocokan.
- **Adapter:** fixture normal, kosong, rusak, dan format berubah.
- **Integrasi:** proses ganda, `locked_fields`, transaksi gagal, dan RLS pada Postgres lokal.
- **E2E:** cari lalu filter lalu buka detail; kirim lomba lalu setujui lalu terbit.
- **Kinerja:** 10.000 lomba buatan yang hanya ada di database test.

## Keputusan
| Keputusan | Alasan | Alternatif |
|---|---|---|
| Tanpa data SIMT | Hanya 14 dari 1.189 event lamanya menyebut mahasiswa, dan tidak ada lomba mendatang | Rekam jejak kurasi, bila target meluas ke siswa sekolah |
| Bangun ulang dengan TypeScript | Web dan scraper berbagi tipe; perlu SEO dan login | FastAPI + frontend terpisah menambah dua bahasa dan dua layanan |
| GitHub Actions cron | Sederhana untuk proses harian | Queue khusus belum diperlukan |
| Tanpa LLM pada versi pertama | Tanggal salah lebih merugikan daripada data kosong | Ekstraksi poster dengan tinjauan manusia pada tahap 3 |
