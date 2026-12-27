-- Puts the paid option "Vidéo de l'ouverture" on sale (15 TND). Can be run again safely.
-- Needs 20261222200000_opening_video.sql and the secret GITHUB_VIDEO_TOKEN on the site's Worker.
update public.addons set active = true where key = 'opening_video';
