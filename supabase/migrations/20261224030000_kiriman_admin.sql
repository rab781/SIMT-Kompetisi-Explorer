-- Kiriman publik, keputusan admin, audit, dan penghapusan data kontak.

-- ---------------------------------------------------------------- Sumber manual
insert into public.sources (id, name, base_url, mode, status) values
  ('kiriman', 'Kiriman penyelenggara', 'https://kirim.invalid', 'manual', 'active'),
  ('laman-resmi', 'Situs resmi penyelenggara', 'https://resmi.invalid', 'manual', 'active');

-- ---------------------------------------------------------------- Nama admin untuk riwayat
alter table public.admins add column name text not null default 'Admin' check (char_length(name) between 1 and 100);
drop policy "Admin melihat status adminnya" on public.admins;
create policy "Admin melihat daftar admin" on public.admins for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- ---------------------------------------------------------------- Lomba yang digabung
alter table public.lomba add column merged_into uuid references public.lomba (id) on delete set null;
alter table public.lomba add constraint lomba_merged_is_archived
  check (merged_into is null or (publication_status = 'archived' and merged_into <> id));
create index lomba_merged_into_idx on public.lomba (merged_into) where merged_into is not null;

-- Alamat lama tetap berfungsi: mengembalikan slug lomba tujuan, tanpa membuka data lomba yang diarsipkan.
create function public.merged_lomba_slug(p_slug text) returns text
language sql stable security definer set search_path = '' as $$
  select target.slug from public.lomba old join public.lomba target on target.id = old.merged_into
  where old.slug = p_slug and target.publication_status = 'published'
$$;
revoke execute on function public.merged_lomba_slug(text) from public;
grant execute on function public.merged_lomba_slug(text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------- Kunci nilai yang dikoreksi admin
-- auth.uid() kosong untuk scraper dan server, jadi hanya suntingan admin yang mengunci.
create function private.lock_edited_fields() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    select coalesce(array_agg(distinct field order by field), '{}') into new.locked_fields from (
      select unnest(new.locked_fields) as field
      union
      select o.key from jsonb_each(to_jsonb(old)) o join jsonb_each(to_jsonb(new)) n using (key)
      where o.value is distinct from n.value and o.key = any (array[
        'title', 'edition_year', 'organizer_id', 'organizer_name', 'official_url', 'official_url_key', 'summary',
        'registration_opens_at', 'registration_closes_at', 'deadline_time_known', 'starts_at', 'ends_at',
        'open_to_students', 'education_levels', 'fields', 'fee_type', 'fee_min', 'fee_max', 'format',
        'province_code', 'participation', 'team_min', 'team_max'])
    ) changed;
  end if;
  return new;
end $$;
create trigger lomba_lock_edited before update on public.lomba
  for each row execute function private.lock_edited_fields();

-- ---------------------------------------------------------------- Audit
-- submissions sengaja tidak diaudit karena memuat email kontak; keputusannya tercatat di review_items.
create function private.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then
    insert into public.audit_logs (actor_id, action, entity, entity_id, before, after)
    values (auth.uid(), lower(tg_op), tg_table_name, coalesce(new.id, old.id)::text,
      to_jsonb(old) - 'search_text' - 'search_vector', to_jsonb(new) - 'search_text' - 'search_vector');
  end if;
  return null;
end $$;
create trigger lomba_audit after insert or update or delete on public.lomba
  for each row execute function private.audit_change();
create trigger organizers_audit after insert or update or delete on public.organizers
  for each row execute function private.audit_change();
create trigger sources_audit after insert or update or delete on public.sources
  for each row execute function private.audit_change();
create trigger lomba_sources_audit after insert or update or delete on public.lomba_sources
  for each row execute function private.audit_change();
create trigger review_items_audit after insert or update or delete on public.review_items
  for each row execute function private.audit_change();

-- ---------------------------------------------------------------- Kiriman publik
create table private.submission_attempts (
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index submission_attempts_idx on private.submission_attempts (ip_hash, created_at);

-- Hanya untuk server web, setelah Turnstile diperiksa. Kode PTxxx menjadi status HTTP di API Supabase.
create function public.create_submission(p_kind text, p_payload jsonb, p_contact_email text, p_ip_hash text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
  created public.submissions;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_ip_hash, 0));
  if (select count(*) from private.submission_attempts
      where ip_hash = p_ip_hash and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Terlalu banyak kiriman' using errcode = 'PT429';
  end if;
  if p_kind <> 'new' then
    select id into target from public.lomba
      where slug = p_payload ->> 'lombaSlug' and publication_status = 'published';
    if target is null then
      raise exception 'Lomba tidak ditemukan' using errcode = 'PT404';
    end if;
  end if;
  insert into private.submission_attempts (ip_hash) values (p_ip_hash);
  insert into public.submissions (kind, payload, contact_email)
    values (p_kind, p_payload, p_contact_email) returning * into created;
  insert into public.review_items (kind, submission_id, lomba_id) values ('submission', created.id, target);
  return created.reference;
end $$;
revoke execute on function public.create_submission(text, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.create_submission(text, jsonb, text, text) to service_role;

-- ---------------------------------------------------------------- Penghapusan data kontak
create function private.purge_contact_data() returns void
language sql set search_path = '' as $$
  update public.submissions set contact_email = null
    where contact_email is not null and resolved_at < now() - interval '90 days';
  delete from private.submission_attempts where created_at < now() - interval '1 day';
$$;
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('hapus-data-kontak', '17 19 * * *', 'select private.purge_contact_data()');

-- ---------------------------------------------------------------- Aksi admin
-- Semua berjalan sebagai pemanggil, jadi RLS tetap berlaku di samping pemeriksaan ini.
create function private.assert_admin() returns void
language plpgsql stable set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Hanya admin' using errcode = '42501';
  end if;
end $$;

create function private.resolve_review(p_review_id uuid, p_status text) returns public.review_items
language plpgsql set search_path = '' as $$
declare
  item public.review_items;
begin
  select * into item from public.review_items where id = p_review_id for update;
  if item.id is null or item.status <> 'open' then
    raise exception 'Tinjauan ini sudah diputuskan' using errcode = 'PT409';
  end if;
  update public.review_items set status = p_status, decided_at = now(), decided_by = auth.uid()
    where id = p_review_id returning * into item;
  update public.submissions set status = case p_status when 'approved' then 'accepted' else 'rejected' end, resolved_at = now()
    where id = item.submission_id;
  return item;
end $$;

/* Menyimpan lomba baru (p_id kosong) atau perubahan, sekaligus menutup tinjauan bila ada.
   Slug hanya dipakai saat membuat, karena alamat lomba tidak boleh berubah. */
create function public.admin_save_lomba(
  p_lomba jsonb,
  p_id uuid default null,
  p_review_id uuid default null,
  p_new_organizer boolean default false,
  p_organizer_website text default null,
  p_verified boolean default false
) returns uuid
language plpgsql set search_path = '' as $$
declare
  r public.lomba := jsonb_populate_record(null::public.lomba, p_lomba);
  item public.review_items;
  saved uuid;
begin
  perform private.assert_admin();
  if p_new_organizer then
    insert into public.organizers (name, website) values (r.organizer_name, p_organizer_website)
      returning id into r.organizer_id;
  end if;

  if p_id is null then
    insert into public.lomba (
      slug, title, edition_year, organizer_id, organizer_name, official_url, official_url_key, summary,
      registration_opens_at, registration_closes_at, deadline_time_known, starts_at, ends_at,
      open_to_students, education_levels, fields, fee_type, fee_min, fee_max, format, province_code,
      participation, team_min, team_max, publication_status)
    values (
      r.slug, r.title, r.edition_year, r.organizer_id, r.organizer_name, r.official_url, r.official_url_key, r.summary,
      r.registration_opens_at, r.registration_closes_at, r.deadline_time_known, r.starts_at, r.ends_at,
      r.open_to_students, r.education_levels, r.fields, r.fee_type, r.fee_min, r.fee_max, r.format, r.province_code,
      r.participation, r.team_min, r.team_max, r.publication_status)
    returning id into saved;
  else
    update public.lomba set
      title = r.title, edition_year = r.edition_year, organizer_id = r.organizer_id, organizer_name = r.organizer_name,
      official_url = r.official_url, official_url_key = r.official_url_key, summary = r.summary,
      registration_opens_at = r.registration_opens_at, registration_closes_at = r.registration_closes_at,
      deadline_time_known = r.deadline_time_known, starts_at = r.starts_at, ends_at = r.ends_at,
      open_to_students = r.open_to_students, education_levels = r.education_levels, fields = r.fields,
      fee_type = r.fee_type, fee_min = r.fee_min, fee_max = r.fee_max, format = r.format,
      province_code = r.province_code, participation = r.participation, team_min = r.team_min, team_max = r.team_max,
      publication_status = r.publication_status,
      last_verified_at = case when p_verified then now() else last_verified_at end
    where id = p_id and merged_into is null returning id into saved;
    if saved is null then
      raise exception 'Lomba tidak ditemukan atau sudah digabung' using errcode = 'PT404';
    end if;
  end if;

  if p_review_id is not null then
    item := private.resolve_review(p_review_id, 'approved');
  end if;
  if p_id is null and r.official_url is not null then
    insert into public.lomba_sources (lomba_id, source_id, external_id, source_url, content_hash)
    values (saved,
      case when item.submission_id is null then 'laman-resmi' else 'kiriman' end,
      coalesce((select reference from public.submissions where id = item.submission_id), saved::text),
      r.official_url, '');
  end if;
  return saved;
end $$;

/* Menutup tinjauan tanpa mengubah isi lomba. p_archive dipakai untuk menyetujui permintaan penghapusan. */
create function public.admin_resolve_review(p_review_id uuid, p_approve boolean, p_archive boolean default false) returns void
language plpgsql set search_path = '' as $$
declare
  item public.review_items;
begin
  perform private.assert_admin();
  item := private.resolve_review(p_review_id, case when p_approve then 'approved' else 'rejected' end);
  if p_approve and p_archive then
    update public.lomba set publication_status = 'archived' where id = item.lomba_id;
  end if;
end $$;

/* Kiriman ternyata lomba yang sudah ada: catat sebagai sumber tambahan. */
create function public.admin_attach_submission(p_review_id uuid, p_lomba_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  item public.review_items;
begin
  perform private.assert_admin();
  item := private.resolve_review(p_review_id, 'approved');
  update public.review_items set lomba_id = p_lomba_id where id = p_review_id;
  insert into public.lomba_sources (lomba_id, source_id, external_id, source_url, content_hash)
    select p_lomba_id, 'kiriman', reference, payload ->> 'officialUrl', ''
    from public.submissions where id = item.submission_id and kind = 'new';
  if not found then
    raise exception 'Hanya kiriman lomba baru yang dapat digabungkan' using errcode = 'PT409';
  end if;
end $$;

/* Memindahkan semua sumber dan tinjauan terbuka, lalu mengarsipkan duplikatnya. Nilai lomba tujuan tidak berubah. */
create function public.admin_merge_lomba(p_from uuid, p_into uuid, p_review_id uuid default null) returns void
language plpgsql set search_path = '' as $$
begin
  perform private.assert_admin();
  -- Urutan kunci tetap agar dua penggabungan yang berlawanan tidak saling menunggu.
  perform 1 from public.lomba where id in (p_from, p_into) order by id for update;
  if p_from = p_into or (select count(*) from public.lomba where id in (p_from, p_into) and merged_into is null) <> 2 then
    raise exception 'Pilih dua lomba berbeda yang belum digabung' using errcode = 'PT409';
  end if;
  update public.lomba_sources set lomba_id = p_into where lomba_id = p_from;
  update public.lomba set merged_into = p_into where merged_into = p_from;
  update public.lomba set publication_status = 'archived', merged_into = p_into where id = p_from;
  if p_review_id is not null then
    perform private.resolve_review(p_review_id, 'approved');
  end if;
  update public.review_items set lomba_id = p_into where lomba_id = p_from and status = 'open';
end $$;

/* Calon duplikat. Keputusan akhirnya memakai decideMatch() di packages/domain. */
create function public.admin_similar_lomba(p_title text, p_url_key text default null) returns setof public.lomba
language sql stable set search_path = '' as $$
  select * from public.lomba
  where merged_into is null
    and (official_url_key = p_url_key or extensions.similarity(title, p_title) >= 0.5)
  order by extensions.similarity(title, p_title) desc
  limit 20
$$;

revoke execute on function
  public.admin_save_lomba(jsonb, uuid, uuid, boolean, text, boolean),
  public.admin_resolve_review(uuid, boolean, boolean),
  public.admin_attach_submission(uuid, uuid),
  public.admin_merge_lomba(uuid, uuid, uuid),
  public.admin_similar_lomba(text, text)
from public, anon;
grant execute on function
  public.admin_save_lomba(jsonb, uuid, uuid, boolean, text, boolean),
  public.admin_resolve_review(uuid, boolean, boolean),
  public.admin_attach_submission(uuid, uuid),
  public.admin_merge_lomba(uuid, uuid, uuid),
  public.admin_similar_lomba(text, text)
to authenticated;
grant execute on function private.assert_admin(), private.resolve_review(uuid, text) to authenticated;
