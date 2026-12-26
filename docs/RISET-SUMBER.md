# Riset sumber lomba mahasiswa

Diperiksa 24 Desember 2026 untuk task 5.1. Cakupannya `robots.txt`, ketentuan layanan yang ditemukan, dan sampel kecil halaman publik. Ini bacaan teknis, bukan nasihat hukum.

## Kesimpulan
**Tidak ada sumber yang memberi izin tertulis untuk diambil otomatis.** Dua sumber yang isinya paling cocok, Silomba dan Kabar Lomba, perlu dihubungi dulu. Sambil menunggu, isi portal dari kiriman penyelenggara dan input admin.

## Hasil per sumber
| Sumber | Isi | Aturan | Keputusan |
|---|---|---|---|
| [silomba.id](https://silomba.id) | 1.000 halaman lomba di sitemap, 161 diperbarui sejak November; isi terbaca di HTML | `robots.txt` mengizinkan `/lomba/`, melarang `/api/` dan URL dengan `?`. [Ketentuan](https://silomba.id/terms-of-service) tidak menyebut bot, tetapi menyatakan konten aslinya milik Silomba | **Minta izin, prioritas 1** |
| [kabarlomba.com](https://www.kabarlomba.com) | 728 artikel berlabel mahasiswa; banyak yang bertenggat Januari 2027 | `robots.txt` mengizinkan artikel, tetapi [ketentuan](https://www.kabarlomba.com/p/terms-and-conditions.html) melarang menyalin materi dan menampilkannya ke publik | **Minta izin, prioritas 2**; tanpa izin tidak diambil |
| [ambisbelajar.com](https://www.ambisbelajar.com) | Campuran lomba, beasiswa, dan persiapan kuliah | [Ketentuan](https://www.ambisbelajar.com/p/terms-and-conditions.html) melarang data mining dan bot untuk menyalin dalam jumlah besar | Tidak diambil |
| [luarkampus.id](https://luarkampus.id) | 1.440 halaman event; terutama beasiswa | [Ketentuan](https://luarkampus.id/terms) melarang bot dan scraper | Tidak diambil |
| [infolomba.id](https://infolomba.id) | 10 lomba unik di beranda, semuanya sudah lewat tenggat | Tidak ada `robots.txt`; kebijakan privasinya masih teks contoh | Tidak dipakai; cek lagi nanti |
| [lombahub.com](https://lombahub.com) | 1 dari 9 lomba terbaru di beranda masih buka | Tidak ada `robots.txt`; halaman disclaimer 404 | Tidak dipakai |
| [kompetisi.co.id](https://kompetisi.co.id) | Ajang yang terlihat ditujukan untuk siswa | Tidak ada `robots.txt` | Tidak dipakai |
| [lomba.co.id](https://lomba.co.id) | Sitemap hanya berisi beranda dan halaman privasi | Hanya `/admin/` dilarang | Tidak dipakai |

Tidak ditemukan kalender resmi lomba mahasiswa 2027 dari Kemdiktisaintek. Situs `belmawa`, `bpti`, dan `pusatprestasinasional` di domain kementerian tidak dapat dijangkau saat dicek. Lomba tahunan seperti PKM dan Satria Data lebih cocok dimasukkan admin.

Belum dinilai: sejutacita.id (halaman awalnya kosong tanpa JavaScript) dan campuspedia.id (hanya dialihkan ke bagian berita).

## Mutu data Silomba
Sampel 18 dari 161 halaman yang diperbarui sejak November:

- 9 berlabel mahasiswa. Hanya 4 yang jelas masih buka, 4 sudah lewat tenggat, dan 1 tidak mencantumkan tanggal.
- Kalau proporsinya sama, ada sekitar 36 lomba mahasiswa yang masih buka. Rentangnya lebar, kira-kira 10 sampai 75, karena sampelnya kecil.
- **Label statusnya tidak dapat dipercaya.** Lomba bertenggat 7 Desember masih tertulis "Segera Dibuka", sedangkan Poster Competition METRICS MATANA 2027 tertulis "Pendaftaran Ditutup" karena tahun acaranya terisi 2025.
- Tenggat sering hanya ada di teks deskripsi, jadi tanggal hasil scraping perlu ditinjau admin.

## Dampak ke rencana
1. Kerjakan task 6 (halaman publik) dan 7 (kiriman dan admin) lebih dulu.
2. Mesin scraper (task 4) sudah selesai dan diuji dengan halaman buatan. Adapter sumber (task 8.1) menunggu izin.
3. Isi awal: admin memasukkan 30 lomba dari laman resmi penyelenggara (task 8.3). Agregator boleh dipakai untuk mengetahui bahwa suatu lomba ada, tetapi data diambil dari laman resminya.

## Draf permintaan izin
Belum dikirim. Kontak Silomba tercantum di halaman ketentuannya; Kabar Lomba lewat halaman [Kerjasama](https://www.kabarlomba.com/p/kerjasama.html).

> Halo tim [nama situs],
>
> Saya sedang membangun portal gratis yang membantu mahasiswa menemukan lomba dan rekan satu tim. Saya ingin meminta izin menampilkan data dasar lomba dari situs Anda: nama, penyelenggara, tenggat, biaya, dan jenjang peserta.
>
> Setiap lomba akan mencantumkan nama situs Anda dan tautan ke halaman aslinya. Deskripsi dan poster tidak disalin. Data diambil paling banyak sekali sehari dengan jeda antar-permintaan, dan kami berhenti kapan pun Anda minta. Kalau Anda punya API atau feed, kami lebih memilih memakainya.
>
> Apakah Anda mengizinkan, dan adakah syarat yang perlu kami ikuti?
>
> Terima kasih,
> [nama dan kontak]
