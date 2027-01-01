-- The host's own song (Jan 1 2027): it starts with the opening, which a YouTube link is not allowed to do.
-- The device cuts a passage (90 s at most) and turns it into a small MP3, uploaded straight to this public bucket,
-- under <user id>/<invitation id>/<file>.mp3. Same rules as invitation-photos.

do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('invitation-songs', 'invitation-songs', true, 2097152, array['audio/mpeg'])
    on conflict (id) do nothing;

    drop policy if exists invitation_songs_insert on storage.objects;
    execute $p$
      create policy invitation_songs_insert on storage.objects for insert to authenticated
      with check (
        bucket_id = 'invitation-songs'
        and (storage.foldername(name))[1] = auth.uid()::text
        and exists (
          select 1 from public.invitations i
          where i.id::text = (storage.foldername(name))[2] and i.owner_id = auth.uid()
        )
      )
    $p$;
    drop policy if exists invitation_songs_owner_select on storage.objects;
    execute $p$
      create policy invitation_songs_owner_select on storage.objects for select to authenticated
      using (bucket_id = 'invitation-songs' and (storage.foldername(name))[1] = auth.uid()::text)
    $p$;
    drop policy if exists invitation_songs_delete on storage.objects;
    execute $p$
      create policy invitation_songs_delete on storage.objects for delete to authenticated
      using (bucket_id = 'invitation-songs' and (storage.foldername(name))[1] = auth.uid()::text)
    $p$;
  end if;
end $$;
