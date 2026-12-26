-- Perbaikan 20261226040000: lewat API, PostgreSQL dapat mengulang pemeriksaan "cocok persis" untuk setiap lomba.
-- `materialized` memastikan pemeriksaan itu berjalan sekali per pencarian.
create or replace function public.search_lomba(
  p_query text default null,
  p_education_levels text[] default null,
  p_fields text[] default null,
  p_fee_type text default null,
  p_format text default null,
  p_province_code text default null,
  p_participation text default null
) returns setof public.lomba
language sql stable parallel safe as $$
  with q as materialized (
    select words, p_query is not null and not exists (
      select 1 from public.lomba x
      where x.publication_status = 'published'
        and x.registration_closes_at >= now()
        and public.lomba_status(x.registration_opens_at, x.registration_closes_at, now()) = 'open'
        and x.search_vector @@ words
    ) as fuzzy
    from websearch_to_tsquery('simple', p_query) as words
  )
  select l.*
  from q
  cross join public.lomba l
  where l.publication_status = 'published'
    and l.registration_closes_at >= now()
    and public.lomba_status(l.registration_opens_at, l.registration_closes_at, now()) = 'open'
    and (p_query is null
      or l.search_vector @@ q.words
      or (q.fuzzy and lower(p_query) operator(extensions.<%) l.search_text))
    and (p_education_levels is null or l.education_levels && p_education_levels)
    and (p_fields is null or l.fields && p_fields)
    and (p_fee_type is null or l.fee_type = p_fee_type)
    and (p_format is null or l.format = p_format)
    and (p_province_code is null or l.province_code = p_province_code)
    and (p_participation is null or l.participation in (p_participation, 'both'))
$$;
