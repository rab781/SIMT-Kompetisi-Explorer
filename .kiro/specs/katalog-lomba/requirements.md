# Requirements: Katalog Lomba

## Pendahuluan
Katalog publik berisi lomba untuk mahasiswa yang masih buka, dikumpulkan dari sumber yang mengizinkan dan kiriman penyelenggara.

## Istilah
- **Lomba**: satu edisi kompetisi, misalnya "Gemastik 2026".
- **Sumber**: tempat data berasal.
- **Tinjauan**: antrean keputusan admin.

## Requirement 1: Menelusuri lomba
**User story:** Sebagai pencari lomba, saya ingin menyaring lomba yang masih buka agar tidak membuang waktu.

1. WHEN pengunjung membuka katalog THE SYSTEM SHALL menampilkan lomba berstatus `open` dengan tenggat terdekat lebih dulu.
2. WHEN pengunjung memasukkan kata kunci THE SYSTEM SHALL mencari pada judul, penyelenggara, dan bidang, termasuk salah ketik ringan.
3. WHEN kata kunci dan filter dipakai bersamaan THE SYSTEM SHALL menerapkan semuanya.
4. THE SYSTEM SHALL menyediakan filter jenjang kuliah (D3, D4, S1, pascasarjana), bidang, biaya, format, provinsi, dan individu/tim.
5. WHEN filter berubah THE SYSTEM SHALL kembali ke halaman 1 dan menyimpan filter di URL.
6. IF tidak ada hasil THEN THE SYSTEM SHALL menampilkan pilihan untuk menghapus filter.
7. IF lomba tidak menerima mahasiswa THEN THE SYSTEM SHALL tidak menerbitkannya di katalog.

## Requirement 2: Status dan tenggat
**User story:** Sebagai pencari lomba, saya ingin status yang benar agar tidak melewatkan pendaftaran.

1. THE SYSTEM SHALL menghitung status `upcoming`, `open`, `closed`, atau `unknown` dari tanggal pendaftaran.
2. IF tenggat tidak diketahui THEN THE SYSTEM SHALL memberi status `unknown` dan tidak menampilkannya sebagai "masih buka".
3. WHEN sumber hanya memberi tanggal tanpa jam THE SYSTEM SHALL memakai pukul 23.59.59 WIB dan menandai bahwa jamnya tidak disebutkan.
4. WHEN tenggat terlewati THE SYSTEM SHALL menampilkan status `closed` tanpa menunggu scraper berjalan.

## Requirement 3: Detail lomba
**User story:** Sebagai pencari lomba, saya ingin melihat fakta dan sumbernya agar dapat memeriksa keasliannya.

1. THE SYSTEM SHALL menampilkan penyelenggara, jenjang, bidang, biaya, format, lokasi, tanggal, dan tautan resmi.
2. THE SYSTEM SHALL menampilkan nama sumber dan waktu pengecekan terakhir.
3. IF suatu nilai tidak diketahui THEN THE SYSTEM SHALL menulis "Belum diketahui".
4. IF data belum dicek ulang selama lebih dari 14 hari THEN THE SYSTEM SHALL menampilkan peringatan.
5. THE SYSTEM SHALL menyediakan URL tetap, metadata berbagi, dan data terstruktur `Event`.

## Requirement 4: Penyelenggara
**User story:** Sebagai mahasiswa, saya ingin melihat riwayat penyelenggara agar dapat menilai lombanya sendiri.

1. THE SYSTEM SHALL menampilkan nama, situs, dan semua lomba terbit dari penyelenggara tersebut.
2. THE SYSTEM SHALL menampilkan informasi penyelenggara tanpa label penilaian negatif.

## Requirement 5: Mengambil data
**User story:** Sebagai admin, saya ingin data diperbarui otomatis dan aman.

1. THE SYSTEM SHALL menjalankan setiap sumber aktif minimal sekali sehari.
2. IF `robots.txt` melarang suatu jalur THEN THE SYSTEM SHALL tidak meminta jalur tersebut.
3. IF sumber menjawab 401, 403, atau CAPTCHA THEN THE SYSTEM SHALL menghentikan sumber itu dan menandainya `blocked`.
4. IF satu sumber gagal THEN THE SYSTEM SHALL tetap menjalankan sumber lain.
5. IF hasil tidak lolos validasi THEN THE SYSTEM SHALL menolaknya dan mencatat alasannya.
6. WHEN proses yang sama dijalankan dua kali THE SYSTEM SHALL tidak membuat data ganda.
7. IF sumber menyebutkan jumlah total dan jumlah ID unik yang diterima berbeda THEN THE SYSTEM SHALL menggagalkan proses dan mempertahankan data sebelumnya.
8. IF jumlah hasil sebuah sumber turun lebih dari 50% dari proses berhasil terakhir THEN THE SYSTEM SHALL menahan perubahan untuk tinjauan.

## Requirement 6: Menggabungkan duplikat
**User story:** Sebagai pencari lomba, saya ingin melihat satu lomba satu kali.

1. WHEN dua data memiliki URL resmi ternormalisasi dan edisi yang sama THE SYSTEM SHALL menggabungkannya.
2. IF hanya judul dan tanggalnya mirip THEN THE SYSTEM SHALL mengirimnya ke tinjauan.
3. THE SYSTEM SHALL menyimpan semua sumber dari lomba yang digabung.
4. WHEN admin mengoreksi sebuah nilai THE SYSTEM SHALL tidak menimpanya pada proses berikutnya.

## Requirement 7: Kiriman lomba
**User story:** Sebagai penyelenggara, saya ingin mengirim lomba tanpa biaya.

1. THE SYSTEM SHALL menyediakan formulir publik dengan perlindungan spam.
2. WHEN kiriman valid diterima THE SYSTEM SHALL memasukkannya ke tinjauan dan memberi nomor kiriman.
3. THE SYSTEM SHALL tidak menerbitkan kiriman sebelum disetujui admin.
4. THE SYSTEM SHALL menyediakan formulir koreksi dan permintaan penghapusan.

## Requirement 8: Admin
**User story:** Sebagai admin, saya ingin memeriksa data dan sumber dari satu tempat.

1. IF pengguna bukan admin THEN THE SYSTEM SHALL menolak akses di server.
2. THE SYSTEM SHALL menyediakan aksi setujui, tolak, ubah, dan gabungkan.
3. THE SYSTEM SHALL menampilkan waktu, status, jumlah diterima, dan jumlah ditolak untuk setiap proses sumber.
4. WHEN admin mengambil keputusan THE SYSTEM SHALL mencatat pelaku, waktu, dan perubahannya.

## Requirement 9: Kualitas
1. THE SYSTEM SHALL menjawab pencarian dalam 500 ms pada persentil ke-95 dengan 10.000 lomba, diukur di server.
2. THE SYSTEM SHALL memenuhi WCAG 2.2 AA pada alur telusur, detail, dan kirim lomba.
3. THE SYSTEM SHALL dapat dipakai pada lebar layar 360 px.
