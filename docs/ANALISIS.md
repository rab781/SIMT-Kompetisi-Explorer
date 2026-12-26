# Analisis SIMT Kompetisi Explorer

Diperiksa 22 Desember 2026 pada commit `7ed1a82`. Kode dibaca seluruhnya, isi database diprofilkan, dan API SIMT diuji langsung. Aplikasi Python-nya **tidak dijalankan** karena Python tidak terpasang di mesin ini.

> Dokumen ini menggambarkan kode sebelum dipindah ke `legacy/`. Jalur berkas di bawah relatif terhadap folder itu.

## Kesimpulan
Proyek ini berguna sebagai alat analisis data kurasi, tetapi belum bisa menjadi portal lomba hanya dengan menambah fitur:

1. **SIMT tidak memuat lomba yang akan datang.** Dari 7.616 cabang, tidak ada yang mulai setelah 22 Desember 2026. Datanya cocok sebagai rekam jejak, bukan daftar lomba yang masih buka.
2. **Scraper utama tidak dapat mengambil data** dari format API saat ini.
3. **Streamlit dan SQLite tidak cocok** untuk akun, halaman publik, dan pencarian tim.

Karena itu portal dibangun dari awal.

> **Pembaruan 24 Desember 2026:** target portal menjadi mahasiswa saja, dan SIMT dikeluarkan dari versi pertama. Hanya 14 dari 1.189 event di database lama yang menyebut mahasiswa.

## Yang ada sekarang
Alurnya: scraper → CSV → SQLite → FastAPI → Streamlit (6 halaman, termasuk chatbot).

| | Database repo | API SIMT sekarang |
|---|---:|---:|
| Cabang lomba | 4.980 | 7.616 |
| Event | 1.189 | 2.014 |
| Penyelenggara | 313 | 602 |

Data yang belum ada di database berjumlah 2.636 cabang. Sebanyak 220 di antaranya dibuat sebelum 3 Februari 2026, sekitar waktu data terakhir diambil, jadi database lama kemungkinan memang tidak lengkap sejak awal.

Yang sudah baik: tabel event, cabang, dan penyelenggara dipisah; filter API divalidasi; kuncinya dibaca dari `.env`; analisis kualitas penyelenggara memberi ide pembeda yang kuat.

## Masalah

### Berat
| Lokasi | Masalah | Akibat |
|---|---|---|
| `scraper/scraper.py:124,129,150` | Membaca `total_page` dan `data`, padahal API mengirim `result.pagination.total_page` dan `result.list` | Hasil kosong, lalu berhenti dengan "No data collected" |
| `scraper/scraper.py` dan `scrap-data-lomba.py` | Tidak mengirim `sort_by=id` | Urutan tidak stabil: ada baris ganda dan baris hilang |
| `scraper/scraper.py:163,183` | Setelah satu halaman gagal, proses tetap menyimpan data lalu menghapus progress | Data parsial dianggap selesai dan tidak bisa dilanjutkan |
| `dashboard/app.py:966` | Saat kata kunci diisi, `/search` hanya mengenal level, sektor, dan rating minimum | Filter cluster, tipe, negara, tahun, dan urutan diabaikan tanpa pemberitahuan |
| `dashboard/app.py:1303,1313` | Isi chat dimasukkan ke HTML tanpa escaping | Pengguna atau jawaban model dapat menyisipkan HTML |

### Sedang
| Lokasi | Masalah |
|---|---|
| `dashboard/app.py:946` | Nomor halaman tidak kembali ke 1 saat filter berubah, sehingga hasil dapat tampak kosong |
| `dashboard/app.py:830` | Peta diberi kode negara 2 huruf, sedangkan bawaan Plotly memakai 3 huruf; peta kemungkinan kosong |
| `dashboard/app.py:1002` | "Export CSV" hanya berisi 25 baris pada halaman aktif |
| `dashboard/app.py`, chatbot | Model hanya menerima lima angka ringkasan, jadi tidak punya data untuk menjawab contoh pertanyaannya |
| `database/seed.py:114,135` | Event dan penyelenggara yang sudah ada tidak pernah diperbarui |
| `database/seed.py:153` | Semua cabang dihapus dan di-commit sebelum diisi ulang; kegagalan di tengah meninggalkan data kosong atau parsial |
| `api/main.py:35-36` | CORS menerima semua origin dengan credentials |

### Ringan
- README mencantumkan empat endpoint yang tidak ada: `organizers`, `geography`, `score-buckets`, dan `batch-trend`.
- README menyebut 4.981 lomba; angka itu ikut menghitung baris judul CSV.
- Penjelasan grafik "kiri-bawah = pabrik lomba" (`dashboard/app.py:716`) seharusnya kanan-bawah.
- Prompt chatbot menyebut level "Lokal" dan sektor "Matematika" yang tidak ada di data.
- Database, CSV, dan `__pycache__` ikut di-commit. Tidak ada test atau CI.
- `pycountry` dan `aiohttp` terpasang tetapi tidak diimpor.
- Alamat API ditulis langsung di dashboard.

## Arah pengembangan

| Tahap | Hasil | Spec |
|---|---|---|
| 1 | Katalog lomba, kiriman penyelenggara, admin | [katalog-lomba](../.kiro/specs/katalog-lomba/requirements.md) |
| 2 | Profil keahlian, lowongan tim, lamaran, dan pelaporan | [pencarian-tim](../.kiro/specs/pencarian-tim/requirements.md) |
| 3 | Pengingat email, kalender, rekomendasi, dan ekstraksi poster | Belum dibuat |

### Bisakah mengambil semua lomba di Indonesia?
Tidak realistis lewat scraping saja. Banyak lomba hanya diumumkan di Instagram, dan beberapa portal membatasi akses otomatis. Cakupan terbaik datang dari gabungan sumber yang mengizinkan, formulir penyelenggara, tautan dari pengguna, dan kerja sama dengan portal lain. Rincian 12 sumber ada di [kebijakan scraping](../.kiro/steering/scraping-policy.md).

### Apakah pencarian tim layak?
Layak secara teknis dan melengkapi katalog. Namun idenya tidak baru: [BINUS memberitakan TemuTim](https://binus.ac.id/sdg/goals/action/10-reduced-inequalities/2263-temutim-raih-prestasi-di-finfest-2026-lewat-solusi-digital-pencarian-tim-dan-informasi-kompetisi-mahasiswa) pada 2026 dengan konsep serupa. Risiko terbesarnya adalah halaman tim yang sepi, jadi fitur ini dirilis setelah katalog berisi dan dimulai dari satu kampus atau komunitas.

## Risiko utama
| Risiko | Penanganan |
|---|---|
| Data tenggat salah | Tenggat wajib punya sumber; data ragu masuk tinjauan admin |
| Sumber berubah atau menolak akses | Adapter terpisah, pemantauan, berhenti saat ditolak |
| Penyalahgunaan kontak | Kontak baru terbuka setelah lamaran diterima; ada blokir dan lapor |
| Data anak | Akun hanya untuk mahasiswa 18+ |
| Penilaian penyelenggara dianggap tuduhan | Tampilkan angka dan sumber tanpa label negatif |

## Rujukan regulasi
- [UU 27/2022, salinan JDIH Kemenkeu](https://jdih.kemenkeu.go.id/download/46c17b53-4a45-411c-9b76-c6799e5769fc/UU_Nomor_27_Tahun_2022%20Perlindungan%20Data%20Pribadi.pdf)
- [PP 33/2026 dan aturan data anak, Katadata](https://katadata.co.id/finansial/makro/6a9979b7c5745/pp-pelindungan-data-pribadi-berlaku-januari-2027-ini-aturan-baru-data-anak)
- [PP 17/2025, JDIH Komdigi](https://jdih.komdigi.go.id/produk_hukum/unduh/id/965/t/peraturan+pemerintah+nomor+17+tahun+2025)

Isi regulasi baru dilihat lewat ringkasan pencarian. Baca naskah aslinya sebelum membuka akun pengguna.
