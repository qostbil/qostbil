-- Photos without signing in: the visitor types a full name. Only staff see, use and delete them.
-- The record comes first (walk_guest_photo), then its two files, guest/<id>.jpg and guest/<id>-view.jpg, within 10 minutes.
alter table public.walk_photos alter column author drop not null;
alter table public.walk_photos add column guest_name text check (char_length(guest_name) between 5 and 80);
alter table public.walk_photos add constraint walk_photos_who check ((author is null) = (guest_name is not null));

-- 250 MB for all guests, so that 100 MB of the 350 stay for people with an account
create function public.walk_guest_room() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(sum((metadata->>'size')::bigint) filter (where name like 'guest/%'), 0) < 250 * 1048576
     and coalesce(sum((metadata->>'size')::bigint), 0) < 350 * 1048576
  from storage.objects where bucket_id = 'walk'
$$;
revoke execute on function public.walk_guest_room() from public, anon, authenticated;

-- shortcut: the limit of 60 an hour is shared by all guests, add one per visitor if somebody floods it
create function public.walk_guest_photo(name text, place text, place_name text, at jsonb, prompt text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('walk_guest_photo'));
  if (select count(*) from public.walk_photos where author is null and created_at > now() - interval '1 hour') >= 60
     or not public.walk_guest_room() then
    raise exception 'too many guest photos' using errcode = 'PT429';
  end if;
  insert into public.walk_photos (school_id, author, guest_name, place, place_name, at, prompt)
  values ((select s.id from public.schools s order by s.created_at limit 1), null,      -- shortcut: one school, pass its id when there are more
          regexp_replace(btrim(name), '\s+', ' ', 'g'), place, place_name, at, coalesce(prompt, ''))
  returning id into new_id;
  return new_id;
end $$;
revoke execute on function public.walk_guest_photo(text, text, text, jsonb, text) from public, authenticated;
grant execute on function public.walk_guest_photo(text, text, text, jsonb, text) to anon;

create function public.walk_guest_file(file text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.walk_guest_room() and exists (select 1 from public.walk_photos p
    where p.author is null and p.created_at > now() - interval '10 minutes'
      and file in ('guest/' || p.id || '.jpg', 'guest/' || p.id || '-view.jpg'))
$$;
revoke execute on function public.walk_guest_file(text) from public, authenticated;
grant execute on function public.walk_guest_file(text) to anon;

create policy walk_guest_upload on storage.objects for insert to anon
  with check (bucket_id = 'walk' and public.walk_guest_file(name));
create policy walk_guest_read on storage.objects for select to authenticated
  using (bucket_id = 'walk' and name like 'guest/%' and (select public.is_staff()) and exists (select 1 from public.walk_photos p
    where p.author is null and p.school_id = (select public.my_school()) and p.id::text = substr(objects.name, 7, 36)));
create policy walk_guest_delete on storage.objects for delete to authenticated
  using (bucket_id = 'walk' and name like 'guest/%' and (select public.is_staff()) and exists (select 1 from public.walk_photos p
    where p.author is null and p.school_id = (select public.my_school()) and p.id::text = substr(objects.name, 7, 36)));
