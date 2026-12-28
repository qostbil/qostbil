-- Photos and prompts that pupils add in the walk (walk.html), and the looks made from them.
-- Lives in the Lyceum Life project: reuses its accounts, profiles, my_school() and is_staff().

create table public.walk_photos (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.my_school() references public.schools(id) on delete cascade,
  author uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  place text not null check (place ~ '^[A-Za-z0-9-]{1,40}$'),
  place_name text not null check (char_length(place_name) between 1 and 160),
  at jsonb not null check (pg_column_size(at) < 400),
  prompt text not null default '' check (char_length(prompt) <= 600),
  created_at timestamptz not null default now()
);
create index walk_photos_school on public.walk_photos (school_id, created_at desc);
create index walk_photos_author on public.walk_photos (author);
alter table public.walk_photos enable row level security;
revoke all on public.walk_photos from anon, authenticated;
grant select, delete on public.walk_photos to authenticated;
grant insert (id, place, place_name, at, prompt) on public.walk_photos to authenticated;

create policy walk_photos_read on public.walk_photos for select to authenticated
  using (author = (select auth.uid()) or ((select public.is_staff()) and school_id = (select public.my_school())));
create policy walk_photos_add on public.walk_photos for insert to authenticated
  with check (author = (select auth.uid()) and school_id = (select public.my_school()));
create policy walk_photos_delete on public.walk_photos for delete to authenticated
  using (author = (select auth.uid()) or ((select public.is_staff()) and school_id = (select public.my_school())));

create table public.walk_looks (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.my_school() references public.schools(id) on delete cascade,
  place text not null check (place ~ '^[A-Za-z0-9-]{1,40}$'),
  look jsonb not null check (pg_column_size(look) < 60000),
  photo_ids uuid[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index walk_looks_published on public.walk_looks (place) where status = 'published';
create index walk_looks_school on public.walk_looks (school_id);
create index walk_looks_created_by on public.walk_looks (created_by);
alter table public.walk_looks enable row level security;
revoke all on public.walk_looks from anon, authenticated;
grant select (place, look, status) on public.walk_looks to anon;            -- the site shows published looks to everyone
grant select on public.walk_looks to authenticated;
grant insert (place, look, photo_ids) on public.walk_looks to authenticated;
grant update (status) on public.walk_looks to authenticated;

create policy walk_looks_public on public.walk_looks for select to anon using (status = 'published');
create policy walk_looks_read on public.walk_looks for select to authenticated
  using (status = 'published' or ((select public.is_staff()) and school_id = (select public.my_school())));
create policy walk_looks_add on public.walk_looks for insert to authenticated
  with check ((select public.is_staff()) and school_id = (select public.my_school()));
create policy walk_looks_status on public.walk_looks for update to authenticated
  using ((select public.is_staff()) and school_id = (select public.my_school()))
  with check ((select public.is_staff()) and school_id = (select public.my_school()));

-- put one look on the site in place of the one shown now; row level security above decides who may
create function public.walk_publish(look_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare p text;
begin
  select place into p from public.walk_looks where id = look_id;
  update public.walk_looks set status = 'archived' where place = p and status = 'published' and id <> look_id;
  update public.walk_looks set status = 'published' where id = look_id;
  if not found then raise exception 'look not found'; end if;
end $$;
revoke execute on function public.walk_publish(uuid) from public, anon;
grant execute on function public.walk_publish(uuid) to authenticated;

-- private bucket, JPEG only, 1 MB a file; at most 20 photos a person and 350 MB in all, because the 1 GB of storage is shared with Lyceum Life
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('walk', 'walk', false, 1048576, array['image/jpeg']);

create function public.walk_can_upload() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and removed_at is null)
    and (select coalesce(sum((metadata->>'size')::bigint), 0) < 350 * 1048576 and count(*) filter (where (storage.foldername(name))[1] = auth.uid()::text) < 20
         from storage.objects where bucket_id = 'walk')
$$;
revoke execute on function public.walk_can_upload() from public, anon;
grant execute on function public.walk_can_upload() to authenticated;

create policy walk_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'walk' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.walk_can_upload()));
create policy walk_read on storage.objects for select to authenticated
  using (bucket_id = 'walk' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or ((select public.is_staff()) and exists (select 1 from public.profiles p
        where p.id::text = (storage.foldername(objects.name))[1] and p.school_id = (select public.my_school())))));
create policy walk_delete on storage.objects for delete to authenticated
  using (bucket_id = 'walk' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or ((select public.is_staff()) and exists (select 1 from public.profiles p
        where p.id::text = (storage.foldername(objects.name))[1] and p.school_id = (select public.my_school())))));
