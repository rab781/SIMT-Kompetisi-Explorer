-- Pesan koreksi dan permintaan penghapusan dapat memuat data pribadi, jadi dihapus bersama email kontaknya.
create or replace function private.purge_contact_data() returns void
language sql set search_path = '' as $$
  update public.submissions set contact_email = null, payload = payload - 'message'
    where resolved_at < now() - interval '90 days' and (contact_email is not null or payload ? 'message');
  delete from private.submission_attempts where created_at < now() - interval '1 day';
$$;
