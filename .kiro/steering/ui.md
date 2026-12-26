# Antarmuka

Pola yang dipakai halaman publik. Halaman baru mengikutinya.

| Bagian | Tempat |
|---|---|
| Token warna dan font | `apps/web/app/globals.css` |
| Gaya tombol, isian, tautan, judul, lebar halaman | `components/ui/styles.ts` |
| Pesan kosong, galat, tidak ditemukan | `components/ui/notice.tsx` |
| Daftar label dan nilai | `components/ui/facts.tsx` |
| Formulir, pesan galat, dan tombol kirim | `components/ui/action-form.tsx`, `components/ui/form-controls.tsx` |
| Isian fakta lomba (publik dan admin) | `features/lomba/lomba-fields.tsx` |
| Daftar lomba | `features/lomba/lomba-list.tsx` |
| Label pilihan dan format tanggal, biaya, tim | `features/lomba/labels.ts`, `features/lomba/format.ts` |

- Kuning (`deadline`) hanya untuk tenggat yang masih buka dan peringatan. Status selalu ditulis dengan kata.
- Hijau (`primary`) untuk tautan dan aksi. Pakai token, jangan menulis kode warna di komponen.
- Nilai kosong ditulis dengan `UNKNOWN` ("Belum diketahui").
- Halaman mengambil data lewat `features/*/queries.ts`, yang juga mengembalikan `now`. Jangan memanggil `new Date()` di komponen.
- Halaman, query, dan action admin wajib memanggil `requireAdmin()`; layout saja tidak cukup.
- Aksi yang sulit dibatalkan memakai `confirm` pada `SubmitButton`.
- Jangan menaruh `loading.tsx` di atas halaman yang dapat menjawab 404; status HTTP-nya akan menjadi 200.
