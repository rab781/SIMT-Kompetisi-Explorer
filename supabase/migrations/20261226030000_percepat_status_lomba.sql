-- Tanpa SET, PostgreSQL menggabungkan fungsi ini ke query pemanggil, jadi tidak dipanggil ulang untuk setiap lomba.
-- Aman karena isinya hanya membandingkan waktu dan tidak menyebut tabel atau fungsi lain.
alter function public.lomba_status(timestamptz, timestamptz, timestamptz) reset search_path;
