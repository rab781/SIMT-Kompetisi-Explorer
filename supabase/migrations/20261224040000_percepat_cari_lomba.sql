-- Tanpa SET, PostgreSQL menggabungkan fungsi ini ke query pemanggil sehingga lebih cepat.
-- Aman karena fungsi berjalan sebagai pemanggil dan semua nama di dalamnya ditulis lengkap dengan schema.
alter function public.search_lomba(text, text[], text[], text, text, text, text) reset search_path;
