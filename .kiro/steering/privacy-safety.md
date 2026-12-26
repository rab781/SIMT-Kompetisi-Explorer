# Privasi dan Keamanan Pengguna

Dokumen ini adalah aturan teknis proyek, bukan nasihat hukum. Rujukan yang harus dibaca langsung sebelum rilis: UU 27/2022 (PDP), PP 33/2026 (dilaporkan berlaku 16 Januari 2027), dan PP 17/2025 (PP Tunas).

## Keputusan
- Katalog dapat dibaca siapa saja tanpa akun.
- Akun dan pencarian tim **khusus mahasiswa berusia 18+**. Mahasiswa di bawah 18 tahun hanya dapat membaca katalog. Data anak memerlukan persetujuan orang tua atau wali, dan alur verifikasinya belum dirancang.
- Simpan pernyataan 18+ beserta waktunya, bukan tanggal lahir.

## Data yang dikumpulkan
| Data | Terlihat oleh |
|---|---|
| Nama tampilan, keahlian, kota, institusi (opsional) | Pengguna yang login |
| Kontak | Hanya ketua dan anggota yang sudah diterima di tim yang sama |
| Email | Pemilik akun dan admin |

Jangan mengumpulkan NIK, KTM, alamat rumah, atau lokasi presisi.

## Aturan wajib
- Kontak disimpan di tabel terpisah dengan RLS sendiri.
- Blokir berlaku dua arah pada pencarian, profil, dan lamaran.
- Setiap profil dan lowongan punya tombol lapor.
- Pengguna dapat mengunduh dan menghapus datanya sendiri.
- Log tidak boleh memuat kontak, email, token, atau pesan lamaran.
- Bila data yang dikumpulkan, lama simpan, atau pihak ketiga berubah, perbarui `apps/web/app/privasi/page.tsx` sebelum perubahan itu dirilis (UU 27/2022 Pasal 21).
