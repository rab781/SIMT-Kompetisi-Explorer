-- Pemeriksaan harian hanya menggeser last_verified_at. Itu bukan perubahan isi, jadi updated_at tidak ikut bergerak.
create function private.touch_lomba() returns trigger
language plpgsql set search_path = '' as $$
declare
  ignored constant text[] := array['last_verified_at', 'updated_at', 'search_text', 'search_vector'];
begin
  if to_jsonb(new) - ignored is distinct from to_jsonb(old) - ignored then
    new.updated_at := now();
  end if;
  return new;
end $$;
drop trigger lomba_touch on public.lomba;
create trigger lomba_touch before update on public.lomba
  for each row execute function private.touch_lomba();
