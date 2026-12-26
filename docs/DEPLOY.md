# Deploy ke komputer lab

```
Pengunjung → lomba.rab.my.id (Cloudflare) → Tunnel → komputer lab (Docker) → Supabase Cloud
```

Komputer lab hanya membuka koneksi keluar, jadi tidak perlu IP publik atau membuka port router. Bila alamatnya bukan `lomba.rab.my.id`, ganti kedua `SITE_URL` di `compose.yaml`.

## 1. Sebelum mulai
- Minta izin pengelola lab untuk menjalankan layanan publik.
- Pastikan jaringan mengizinkan koneksi keluar ke port 7844 (TCP dan UDP), yang dipakai Cloudflare Tunnel.

## 2. Supabase Cloud
1. Buat proyek baru di wilayah **Singapura**. Wilayah ini tertulis di `/privasi`; bila memilih yang lain, ubah halamannya.
2. Di pengaturan Authentication, matikan pendaftaran pengguna baru. Admin dibuat lewat skrip.
3. Dari laptop, kirim struktur database. Tanpa `--remote`, perintah ini hanya mengenai database lokal.

```bash
npx supabase login
npx supabase link --project-ref <ref-proyek>
npx supabase db push --remote --dry-run
npx supabase db push --remote
```

## 3. Cloudflare
1. **Turnstile:** buat widget untuk `lomba.rab.my.id`, lalu catat site key dan secret key.
2. **Tunnel:** di Zero Trust, buat tunnel jenis Cloudflared dan salin tokennya. Tambahkan public hostname `lomba.rab.my.id` dengan layanan `http://web:3000`. Data DNS dibuat otomatis.
3. **HTTPS:** nyalakan "Always Use HTTPS" untuk domain ini. Pengaturan ini berlaku untuk seluruh `rab.my.id`.
4. Jangan menyalakan Bot Fight Mode atau Web Analytics tanpa mengubah `/privasi`. Keduanya dapat memasang cookie atau skrip di halaman.

## 4. Berkas rahasia
Buat dua berkas di folder proyek. Git dan Docker mengabaikan keduanya. Jangan memakai tanda kutip dan jangan mengirim isinya lewat chat.

`.env.web`
```
SUPABASE_URL=https://<ref-proyek>.supabase.co
SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
OPERATOR_NAME=
CONTACT_EMAIL=
```

`.env.tunnel`
```
TUNNEL_TOKEN=
```

`SUPABASE_SERVICE_ROLE_KEY` diisi secret key proyek. Nama dan email pengelola tampil untuk umum.

## 5. Admin dan 30 lomba awal
Jalankan sekali dari laptop, di folder yang berisi `.env.web`. Kata sandi admin hanya tampil sekali.

```bash
node --env-file=.env.web scripts/create-admin.mjs email@contoh.id "Nama Admin"
node --env-file=.env.web scripts/import-lomba.mjs
```

Lomba masuk sebagai draf dan baru tampil setelah diterbitkan di `/admin/lomba`. Suntingan di database lokal tidak ikut terbawa.

## 6. Komputer lab
```bash
sudo apt update && sudo apt install -y docker.io docker-compose-v2 git
sudo systemctl enable --now docker
git clone https://github.com/rab781/SIMT-Kompetisi-Explorer.git portal-lomba
cd portal-lomba
```

Dari laptop, salin kedua berkas rahasia:

```bash
scp .env.web .env.tunnel <pengguna>@<alamat-lab>:portal-lomba/
```

Kembali ke komputer lab:

```bash
chmod 600 .env.web .env.tunnel
sudo docker compose up -d --build
sudo docker compose ps
```

`web` harus berstatus `healthy`. Keduanya menyala lagi sendiri setelah komputer restart.

Bila komputernya laptop, cegah tidur otomatis. Untuk layar yang ditutup, isi `HandleLidSwitch=ignore` di `/etc/systemd/logind.conf`, lalu restart komputer.

```bash
sudo systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target
```

## 7. Periksa setelah terbit
- `https://lomba.rab.my.id` terbuka dari jaringan seluler, dan alamat `http://` dialihkan ke `https://`.
- Kirim satu lomba uji, setujui di `/admin`, lalu arsipkan.
- `/kontak` dan `/privasi` menampilkan nama dan email yang benar.
- Ukur pencarian di database baru. Batasnya 500 ms.

## Perawatan
Memperbarui portal. Bila ada migrasi baru, jalankan dulu `db push --remote` dari laptop.

```bash
git pull && sudo docker compose up -d --build
```

- Melihat log: `sudo docker compose logs --tail 100 web`
- Mematikan portal: `sudo docker compose down`
- Paket gratis Supabase dapat dijeda bila lama tidak dipakai dan tidak menyediakan cadangan otomatis. Cadangkan berkala dari laptop, di luar repository karena isinya dapat memuat data pribadi: `npx supabase db dump --remote --data-only -f ../cadangan-portal.sql`
