# Requirements: Pencarian Tim

## Pendahuluan
Mahasiswa berusia 18+ dapat membuka lowongan anggota untuk satu lomba, melamar, dan membentuk tim. Spec ini bergantung pada `katalog-lomba` sampai task 7.

## Istilah
- **Ketua**: pembuat lowongan.
- **Lowongan**: ajakan bergabung untuk satu lomba.
- **Kursi**: tempat anggota yang masih tersedia.

## Requirement 1: Akun dan profil
**User story:** Sebagai pencari tim, saya ingin menunjukkan keahlian tanpa membuka kontak saya.

1. WHEN pengguna membuat profil THE SYSTEM SHALL meminta pernyataan sebagai mahasiswa berusia 18 tahun atau lebih dan menyimpan waktunya.
2. IF pengguna tidak menyatakan keduanya THEN THE SYSTEM SHALL menolak fitur tim dan tetap mengizinkan katalog.
3. THE SYSTEM SHALL menyimpan nama tampilan, keahlian, minat, kota, dan institusi opsional.
4. THE SYSTEM SHALL menyembunyikan email dan kontak dari profil.
5. WHEN pengguna meminta penghapusan akun THE SYSTEM SHALL menghapus profil dan kontaknya, serta menutup lowongannya.

## Requirement 2: Membuka lowongan
**User story:** Sebagai ketua, saya ingin mencari anggota dengan keahlian tertentu.

1. WHEN ketua membuat lowongan THE SYSTEM SHALL mewajibkan lomba, peran yang dicari, jumlah kursi, dan batas lamaran.
2. IF lomba tidak berstatus `open` atau `upcoming` THEN THE SYSTEM SHALL menolak pembuatan lowongan.
3. IF jumlah anggota dan kursi melebihi batas tim lomba THEN THE SYSTEM SHALL menolak dan menjelaskan batasnya.
4. IF batas lamaran melewati tenggat lomba THEN THE SYSTEM SHALL menolak tanggal tersebut.
5. THE SYSTEM SHALL membatasi pengguna pada satu lowongan aktif per lomba.
6. WHEN batas lamaran terlewati atau kursi habis THE SYSTEM SHALL menutup lowongan bagi pelamar.

## Requirement 3: Menemukan lowongan
**User story:** Sebagai pencari tim, saya ingin menemukan tim yang membutuhkan keahlian saya.

1. THE SYSTEM SHALL menampilkan lowongan pada halaman detail lomba dan halaman `/tim`.
2. THE SYSTEM SHALL menyediakan filter lomba, peran, kota, dan cara kerja.
3. WHEN pengguna memiliki keahlian di profil THE SYSTEM SHALL mendahulukan lowongan yang cocok dan menampilkan alasannya.
4. THE SYSTEM SHALL tidak menampilkan data pribadi kepada pengunjung yang belum login.

## Requirement 4: Melamar
**User story:** Sebagai pencari tim, saya ingin melamar dan mengetahui hasilnya.

1. WHEN pengguna melamar THE SYSTEM SHALL menyimpan peran dan pesan maksimal 500 karakter.
2. IF pengguna sudah melamar, sudah menjadi anggota, atau diblokir THEN THE SYSTEM SHALL menolak lamaran.
3. WHILE lamaran berstatus `pending` THE SYSTEM SHALL mengizinkan pelamar membatalkannya.
4. WHEN ketua menerima lamaran THE SYSTEM SHALL menambah anggota dan mengurangi kursi dalam satu transaksi.
5. IF dua lamaran memperebutkan kursi terakhir THEN THE SYSTEM SHALL menerima tepat satu.
6. WHEN lamaran berubah status THE SYSTEM SHALL memberi notifikasi di dalam aplikasi.

## Requirement 5: Kontak
**User story:** Sebagai anggota tim, saya ingin berkomunikasi tanpa membuka kontak ke publik.

1. THE SYSTEM SHALL meminta persetujuan pelamar untuk membagikan kontak jika lamarannya diterima.
2. WHEN pelamar diterima THE SYSTEM SHALL membuka kontak hanya untuk ketua dan anggota tim tersebut.
3. WHEN anggota keluar atau dikeluarkan THE SYSTEM SHALL menghentikan akses kontak di kedua arah.
4. THE SYSTEM SHALL menjelaskan bahwa kontak yang sudah dilihat tidak dapat ditarik kembali.

## Requirement 6: Keamanan pengguna
**User story:** Sebagai pengguna, saya ingin menghentikan gangguan dan melaporkan penyalahgunaan.

1. WHEN pengguna memblokir orang lain THE SYSTEM SHALL menyembunyikan profil, lowongan, dan lamaran di kedua arah.
2. IF kedua pengguna berada di tim yang sama THEN THE SYSTEM SHALL menghentikan akses kontak di antara mereka.
3. THE SYSTEM SHALL menyediakan laporan untuk profil, lowongan, dan pesan lamaran.
4. WHEN laporan diterima THE SYSTEM SHALL memasukkannya ke antrean admin.
5. THE SYSTEM SHALL membatasi 20 lamaran dan 5 lowongan baru per pengguna per hari.
6. WHEN admin menangguhkan pengguna THE SYSTEM SHALL menyembunyikan profil dan lowongannya serta menolak aksi baru.
