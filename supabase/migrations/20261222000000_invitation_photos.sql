-- The host's own photos (couple photo + up to 6 gallery photos), Dec 22 2026.
-- Photos are reduced to WebP (max 1600 px) on the host's device and uploaded straight to this public bucket,
-- under <user id>/<invitation id>/<file>.webp. Guests read them through the public URL; only the owner of the
-- first folder can add or remove files. The invitation content only accepts URLs of this bucket.

do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('invitation-photos', 'invitation-photos', true, 3145728, array['image/webp'])
    on conflict (id) do nothing;

    drop policy if exists invitation_photos_insert on storage.objects;
    execute $p$
      create policy invitation_photos_insert on storage.objects for insert to authenticated
      with check (
        bucket_id = 'invitation-photos'
        and (storage.foldername(name))[1] = auth.uid()::text
        and exists (
          select 1 from public.invitations i
          where i.id::text = (storage.foldername(name))[2] and i.owner_id = auth.uid()
        )
      )
    $p$;
    drop policy if exists invitation_photos_owner_select on storage.objects;
    execute $p$
      create policy invitation_photos_owner_select on storage.objects for select to authenticated
      using (bucket_id = 'invitation-photos' and (storage.foldername(name))[1] = auth.uid()::text)
    $p$;
    drop policy if exists invitation_photos_delete on storage.objects;
    execute $p$
      create policy invitation_photos_delete on storage.objects for delete to authenticated
      using (bucket_id = 'invitation-photos' and (storage.foldername(name))[1] = auth.uid()::text)
    $p$;
  end if;
end $$;
