-- Tabel, indeks, dan aturan akses katalog lomba.
-- Daftar nilai pada CHECK harus sama dengan packages/domain/src/vocabulary.ts (diuji di packages/db).

create extension if not exists pg_trgm with schema extensions;

-- Fungsi bantu. Schema ini tidak dibuka lewat API.
create schema private;
grant usage on schema private to anon, authenticated, service_role;
alter default privileges in schema private revoke execute on functions from public;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- array_to_string hanya STABLE untuk tipe umum, tetapi hasilnya tetap untuk text[].
create function private.lomba_search_text(title text, organizer_name text, fields text[]) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(title || ' ' || coalesce(organizer_name, '') || ' ' || array_to_string(fields, ' '))
$$;

-- ---------------------------------------------------------------- Admin
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()))
$$;

-- ---------------------------------------------------------------- Katalog
create table public.organizers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 200),
  normalized_name text not null generated always as (lower(regexp_replace(btrim(name), '\s+', ' ', 'g'))) stored,
  website text check (website ~* '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Tidak unik: dua himpunan di kampus berbeda dapat bernama sama.
create index organizers_normalized_name_idx on public.organizers (normalized_name);

create table public.lomba (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  title text not null check (char_length(title) between 3 and 200),
  edition_year smallint check (edition_year between 2000 and 2100),
  organizer_id uuid references public.organizers (id) on delete restrict,
  organizer_name text check (char_length(organizer_name) between 2 and 200),
  official_url text check (official_url ~* '^https?://'),
  official_url_key text,
  summary text check (char_length(summary) between 1 and 500),
  registration_opens_at timestamptz,
  registration_closes_at timestamptz,
  deadline_time_known boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  open_to_students boolean,
  education_levels text[] not null default '{}'
    constraint lomba_education_levels_values check (education_levels <@ array['d3', 'd4', 's1', 'pascasarjana']),
  fields text[] not null default '{}'
    constraint lomba_fields_values check (fields <@ array[
      'teknologi', 'data', 'sains', 'riset', 'karya-tulis', 'bisnis', 'desain', 'seni', 'bahasa',
      'debat', 'hukum', 'kesehatan', 'sosial', 'lingkungan', 'olahraga', 'lainnya']),
  fee_type text constraint lomba_fee_type_values check (fee_type = any (array['free', 'paid'])),
  fee_min integer check (fee_min >= 0),
  fee_max integer check (fee_max >= 0),
  format text constraint lomba_format_values check (format = any (array['online', 'offline', 'hybrid'])),
  province_code text constraint lomba_province_code_values check (province_code = any (array[
    '11', '12', '13', '14', '15', '16', '17', '18', '19', '21', '31', '32', '33', '34', '35', '36',
    '51', '52', '53', '61', '62', '63', '64', '65', '71', '72', '73', '74', '75', '76', '81', '82',
    '91', '92', '93', '94', '95', '96'])),
  participation text
    constraint lomba_participation_values check (participation = any (array['individual', 'team', 'both'])),
  team_min smallint check (team_min between 1 and 100),
  team_max smallint check (team_max between 1 and 100),
  publication_status text not null default 'pending'
    check (publication_status in ('pending', 'published', 'rejected', 'archived')),
  locked_fields text[] not null default '{}',
  last_verified_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_text text not null
    generated always as (private.lomba_search_text(title, organizer_name, fields)) stored,
  search_vector tsvector not null
    generated always as (to_tsvector('simple'::regconfig, private.lomba_search_text(title, organizer_name, fields))) stored,

  constraint lomba_registration_order check (registration_opens_at <= registration_closes_at),
  constraint lomba_event_order check (starts_at <= ends_at),
  constraint lomba_fee_order check (fee_min <= fee_max),
  constraint lomba_free_has_no_fee
    check (fee_type is distinct from 'free' or (coalesce(fee_min, 0) = 0 and coalesce(fee_max, 0) = 0)),
  constraint lomba_team_order check (team_min <= team_max),
  constraint lomba_individual_has_no_team
    check (participation is distinct from 'individual' or coalesce(team_max, 1) = 1),
  -- Lomba yang tidak jelas menerima mahasiswa tidak dapat terbit.
  constraint lomba_published_for_students
    check (publication_status <> 'published' or coalesce(open_to_students, cardinality(education_levels) > 0))
);
create index lomba_published_deadline_idx on public.lomba (registration_closes_at, id)
  where publication_status = 'published';
create index lomba_organizer_idx on public.lomba (organizer_id);
create index lomba_url_key_idx on public.lomba (official_url_key) where official_url_key is not null;
create index lomba_search_vector_idx on public.lomba using gin (search_vector);
create index lomba_search_text_trgm_idx on public.lomba using gin (search_text extensions.gin_trgm_ops);
create index lomba_education_levels_idx on public.lomba using gin (education_levels);
create index lomba_fields_idx on public.lomba using gin (fields);

-- Urutan aturan harus sama dengan lombaStatus() di packages/domain/src/status.ts.
create function public.lomba_status(opens_at timestamptz, closes_at timestamptz, at timestamptz) returns text
language sql immutable parallel safe set search_path = '' as $$
  select case
    when closes_at is null then 'unknown'
    when at > closes_at then 'closed'
    when at < opens_at then 'upcoming'
    else 'open'
  end
$$;

-- ---------------------------------------------------------------- Sumber
-- Semua kolom tampil di /tentang-data, jadi terms_note bukan tempat catatan internal.
create table public.sources (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  base_url text not null check (base_url ~* '^https?://'),
  mode text not null check (mode in ('api', 'html', 'manual')),
  status text not null default 'paused' check (status in ('active', 'paused', 'blocked')),
  robots_checked_at timestamptz,
  terms_checked_at timestamptz,
  terms_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sources_reviewed_before_active check (
    mode = 'manual' or status <> 'active' or (robots_checked_at is not null and terms_checked_at is not null))
);

create table public.lomba_sources (
  id bigint generated always as identity primary key,
  lomba_id uuid not null references public.lomba (id) on delete cascade,
  source_id text not null references public.sources (id) on delete restrict,
  external_id text not null check (char_length(external_id) between 1 and 300),
  source_url text not null check (source_url ~* '^https?://'),
  content_hash text not null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (source_id, external_id)
);
create index lomba_sources_lomba_idx on public.lomba_sources (lomba_id);

create table public.scrape_runs (
  id bigint generated always as identity primary key,
  source_id text not null references public.sources (id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running', 'succeeded', 'failed', 'held')),
  found integer not null default 0 check (found >= 0),
  accepted integer not null default 0 check (accepted >= 0),
  rejected integer not null default 0 check (rejected >= 0),
  error_summary text,
  constraint scrape_runs_finished check ((status = 'running') = (finished_at is null))
);
create index scrape_runs_source_idx on public.scrape_runs (source_id, started_at desc);

-- ---------------------------------------------------------------- Kiriman dan tinjauan
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique
    default 'L-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  kind text not null check (kind in ('new', 'correction', 'removal')),
  -- Tanpa email: kontak hanya di contact_email agar dapat dihapus terpisah.
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and not payload ? 'contactEmail'),
  contact_email text check (char_length(contact_email) <= 254),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  constraint submissions_resolved check ((status = 'pending') = (resolved_at is null))
);
create index submissions_status_idx on public.submissions (status, created_at);

create table public.review_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('new_lomba', 'possible_duplicate', 'source_drop', 'submission')),
  lomba_id uuid references public.lomba (id) on delete cascade,
  submission_id uuid references public.submissions (id) on delete cascade,
  source_id text references public.sources (id) on delete cascade,
  payload jsonb not null default '{}' check (jsonb_typeof(payload) = 'object'),
  status text not null default 'open' check (status in ('open', 'approved', 'rejected')),
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  constraint review_items_decided check ((status = 'open') = (decided_at is null))
);
create index review_items_status_idx on public.review_items (status, created_at);
create index review_items_lomba_idx on public.review_items (lomba_id);
create index review_items_submission_idx on public.review_items (submission_id);
create index review_items_source_idx on public.review_items (source_id);
create index review_items_decided_by_idx on public.review_items (decided_by);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text not null,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_entity_idx on public.audit_logs (entity, entity_id, created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id);

create trigger organizers_touch before update on public.organizers
  for each row execute function private.touch_updated_at();
create trigger lomba_touch before update on public.lomba
  for each row execute function private.touch_updated_at();
create trigger sources_touch before update on public.sources
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------- Hak akses
-- Mulai dari nol, karena Supabase dapat memberi hak bawaan pada tabel baru.
revoke all on all tables in schema public from anon, authenticated, service_role;
revoke all on all sequences in schema public from anon, authenticated, service_role;
alter default privileges in schema public revoke all on tables from anon, authenticated;

grant select on public.organizers, public.lomba, public.lomba_sources, public.sources to anon, authenticated;
grant insert, update, delete on public.organizers, public.lomba, public.lomba_sources, public.sources to authenticated;
grant select on public.admins, public.scrape_runs, public.audit_logs to authenticated;
grant select, update on public.submissions, public.review_items to authenticated;
grant insert on public.audit_logs to authenticated;

grant select, insert, update, delete on public.organizers, public.lomba, public.lomba_sources, public.sources,
  public.scrape_runs, public.submissions, public.review_items, public.admins to service_role;
-- Audit log hanya dapat ditambah, termasuk oleh server.
grant select, insert on public.audit_logs to service_role;

grant execute on function private.is_admin() to anon, authenticated, service_role;
grant execute on function private.lomba_search_text(text, text, text[]) to authenticated, service_role;
revoke execute on function public.lomba_status(timestamptz, timestamptz, timestamptz) from public;
grant execute on function public.lomba_status(timestamptz, timestamptz, timestamptz)
  to anon, authenticated, service_role;

alter table public.admins enable row level security;
alter table public.organizers enable row level security;
alter table public.lomba enable row level security;
alter table public.sources enable row level security;
alter table public.lomba_sources enable row level security;
alter table public.scrape_runs enable row level security;
alter table public.submissions enable row level security;
alter table public.review_items enable row level security;
alter table public.audit_logs enable row level security;

-- Publik
create policy "Lomba terbit dapat dibaca" on public.lomba for select to anon, authenticated
  using (publication_status = 'published');
create policy "Penyelenggara lomba terbit dapat dibaca" on public.organizers for select to anon, authenticated
  using (exists (
    select 1 from public.lomba where lomba.organizer_id = organizers.id and lomba.publication_status = 'published'));
create policy "Asal lomba terbit dapat dibaca" on public.lomba_sources for select to anon, authenticated
  using (exists (
    select 1 from public.lomba where lomba.id = lomba_sources.lomba_id and lomba.publication_status = 'published'));
create policy "Sumber dapat dibaca" on public.sources for select to anon, authenticated using (true);

-- Admin
create policy "Admin melihat status adminnya" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Admin mengelola lomba" on public.lomba for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin mengelola penyelenggara" on public.organizers for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin mengelola asal lomba" on public.lomba_sources for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin mengelola sumber" on public.sources for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin membaca proses sumber" on public.scrape_runs for select to authenticated
  using ((select private.is_admin()));
create policy "Admin membaca kiriman" on public.submissions for select to authenticated
  using ((select private.is_admin()));
create policy "Admin memproses kiriman" on public.submissions for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin membaca tinjauan" on public.review_items for select to authenticated
  using ((select private.is_admin()));
create policy "Admin memutuskan tinjauan" on public.review_items for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()) and (decided_by is null or decided_by = (select auth.uid())));
create policy "Admin membaca audit" on public.audit_logs for select to authenticated
  using ((select private.is_admin()));
create policy "Admin mencatat aksinya sendiri" on public.audit_logs for insert to authenticated
  with check ((select private.is_admin()) and actor_id = (select auth.uid()));
