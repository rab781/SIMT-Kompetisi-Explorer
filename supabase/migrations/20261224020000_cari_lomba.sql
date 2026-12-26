-- Pencarian katalog. Berjalan sebagai pemanggil, jadi RLS tetap berlaku.
-- Mengembalikan baris lomba agar urutan, halaman, dan kolom diatur lewat API.
create function public.search_lomba(
  p_query text default null,
  p_education_levels text[] default null,
  p_fields text[] default null,
  p_fee_type text default null,
  p_format text default null,
  p_province_code text default null,
  p_participation text default null
) returns setof public.lomba
language sql stable parallel safe set search_path = '' as $$
  select *
  from public.lomba
  where publication_status = 'published'
    and registration_closes_at >= now()
    and public.lomba_status(registration_opens_at, registration_closes_at, now()) = 'open'
    and (p_query is null
      or search_vector @@ websearch_to_tsquery('simple', p_query)
      or lower(p_query) operator(extensions.<%) search_text)
    and (p_education_levels is null or education_levels && p_education_levels)
    and (p_fields is null or fields && p_fields)
    and (p_fee_type is null or fee_type = p_fee_type)
    and (p_format is null or format = p_format)
    and (p_province_code is null or province_code = p_province_code)
    and (p_participation is null or participation in (p_participation, 'both'))
$$;

revoke execute on function public.search_lomba(text, text[], text[], text, text, text, text) from public;
grant execute on function public.search_lomba(text, text[], text[], text, text, text, text)
  to anon, authenticated, service_role;
