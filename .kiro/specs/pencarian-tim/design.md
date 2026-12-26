# Design: Pencarian Tim

## Ringkasan
Fitur ini memakai web dan database yang sama dengan katalog. Tidak ada chat pada versi pertama: setelah diterima, anggota berkomunikasi lewat kontak yang mereka setujui untuk dibagikan.

## Alur
```mermaid
sequenceDiagram
  actor P as Pelamar
  participant W as Portal
  actor K as Ketua
  K->>W: Buka lowongan untuk lomba
  P->>W: Lamar dan setujui berbagi kontak
  W->>K: Notifikasi
  K->>W: Terima
  W->>W: Kunci lowongan, cek kursi, tambah anggota
  W->>P: Notifikasi diterima
  W-->>P: Kontak tim terbuka
  W-->>K: Kontak pelamar terbuka
```

## Model data
| Tabel | Kolom penting | Akses baca |
|---|---|---|
| `profiles` | `user_id`, `display_name`, `city`, `institution`, `skills[]`, `interests[]`, `adult_declared_at`, `suspended_at` | Pengguna login, kecuali diblokir atau ditangguhkan |
| `profile_contacts` | `user_id`, `kind`, `value` | Pemilik dan rekan tim aktif |
| `teams` | `id`, `lomba_id`, `leader_id`, `name`, `work_mode`, `city` | Pengguna login |
| `team_members` | `team_id`, `user_id`, `role`, `joined_at`, `left_at` | Anggota tim |
| `team_openings` | `id`, `team_id`, `description`, `roles[]`, `seats_total`, `seats_filled`, `closes_at`, `closed_at` | Pengguna login; ringkasan tanpa identitas untuk anonim |
| `applications` | `id`, `opening_id`, `applicant_id`, `role`, `message`, `contact_consent_at`, `status` | Pelamar dan ketua |
| `blocks` | `blocker_id`, `blocked_id` | Pemblokir |
| `reports` | `reporter_id`, `target_type`, `target_id`, `reason`, `status` | Pelapor dan admin |
| `notifications` | `user_id`, `kind`, `entity_id`, `read_at` | Pemilik |

Ketua juga tersimpan sebagai baris di `team_members`.

### Constraint
- `seats_filled` berada di antara 0 dan `seats_total`.
- Satu lamaran `pending` per (`opening_id`, `applicant_id`) dengan indeks unik parsial.
- Satu keanggotaan aktif per (`team_id`, `user_id`).
- `teams.lomba_id` tidak dapat diubah. Fungsi pembuat lowongan mengunci baris pengguna sebelum memeriksa lowongan aktif untuk lomba yang sama.

## Status lamaran
```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> accepted: ketua menerima
  pending --> rejected: ketua menolak
  pending --> withdrawn: pelamar membatalkan
  pending --> expired: lowongan ditutup
```
Semua status selain `pending` bersifat akhir.

## Menerima lamaran
`accept_application(application_id)` berjalan sebagai satu transaksi:

1. Kunci baris lowongan dengan `SELECT ... FOR UPDATE`.
2. Kunci lamaran, lalu pastikan pemanggil adalah ketua dan statusnya `pending`.
3. Pastikan lowongan terbuka, kursi tersedia, serta pelamar tidak diblokir atau ditangguhkan.
4. Tambah anggota, naikkan `seats_filled`, dan ubah status lamaran.
5. Jika kursi habis, tutup lowongan dan ubah lamaran lain menjadi `expired`.
6. Buat notifikasi.

Semua aksi lain yang mengubah lamaran atau kursi mengunci lowongan lebih dulu agar urutan kuncinya sama.

## Akses kontak
Kebijakan RLS `profile_contacts` mengizinkan baca bila:

- pembaca adalah pemilik; atau
- keduanya anggota aktif tim yang sama, tidak saling memblokir, dan tidak ditangguhkan.

Fungsi bantu RLS memakai `SECURITY DEFINER` dengan `search_path` kosong dan hanya mengembalikan boolean. Kontak diminta lewat query terpisah dan tidak ikut dalam data lowongan.

## Pengurutan kecocokan
Skor adalah jumlah peran yang cocok, ditambah nilai kecil untuk kota yang sama bila kerjanya tatap muka. Antarmuka menulis alasannya, misalnya "Cocok dengan keahlianmu: UI/UX". Tidak ada model machine learning pada versi pertama karena belum ada data perilaku.

## Halaman
| Route | Isi |
|---|---|
| `/tim` | Daftar lowongan dan filter |
| `/lomba/[slug]#tim` | Lowongan untuk lomba itu |
| `/tim/[id]` | Detail, lamaran, atau pengelolaan bagi ketua |
| `/akun/profil` | Profil, kontak, unduh data, dan hapus akun |
| `/akun/lamaran` | Status lamaran |
| `/admin/laporan` | Moderasi |

Jika belum ada lowongan, halaman lomba menampilkan tombol "Buka lowongan tim". Jangan mengisi halaman dengan tim palsu.

## Penanganan galat
| Keadaan | Respons |
|---|---|
| Kursi diambil orang lain | "Kursi sudah terisi", lalu muat ulang data |
| Lomba ditutup saat formulir terbuka | Tolak di server dan simpan isi formulir di layar |
| Tenggat lomba dimajukan | Batas efektif adalah tanggal yang lebih awal |
| Ketua menghapus akun | Tutup lowongan, beri tahu anggota, dan hentikan akses kontak |

## Strategi test
- **Unit:** batas tim, transisi status, dan skor kecocokan.
- **Integrasi:** 20 penerimaan bersamaan untuk satu kursi menghasilkan satu anggota.
- **RLS:** matriks anonim, pengguna lain, pelamar, anggota, mantan anggota, ketua, dan pengguna yang diblokir.
- **E2E:** dua akun menjalankan alur buka, lamar, terima, lalu lihat kontak.
