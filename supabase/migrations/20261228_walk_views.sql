-- Each photo now comes with a picture of the 3D view (<id>-view.jpg), so 20 photos a person are 40 files. The 350 MB limit stays.
create or replace function public.walk_can_upload() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and removed_at is null)
    and (select coalesce(sum((metadata->>'size')::bigint), 0) < 350 * 1048576 and count(*) filter (where (storage.foldername(name))[1] = auth.uid()::text) < 40
         from storage.objects where bucket_id = 'walk')
$$;
