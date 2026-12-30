-- Reference data (spec v3). Template rows are generated from src/lib/templates/catalogue.ts in M2.
insert into public.event_types (key, name, sections, sort) values
  ('wedding', '{"fr":"Mariage","ar":"زفاف"}', '{names,ceremonies,countdown,map,music,rsvp,mabrouk}', 1),
  ('engagement', '{"fr":"Fiançailles","ar":"خطوبة"}', '{names,ceremonies,countdown,map,music,rsvp,mabrouk}', 2),
  ('birthday', '{"fr":"Anniversaire","ar":"عيد ميلاد"}', '{names,ceremonies,countdown,map,music,rsvp,mabrouk}', 3)
on conflict (key) do nothing;

insert into public.themes (key, name, sort) values
  ('mer', '{"fr":"Mer","ar":"البحر"}', 1),
  ('nature', '{"fr":"Nature","ar":"الطبيعة"}', 2),
  ('ciel', '{"fr":"Ciel & lumière","ar":"السماء والضوء"}', 3),
  ('minimal', '{"fr":"Minimal moderne","ar":"بسيط وعصري"}', 4),
  ('fetes', '{"fr":"Fêtes & semaine","ar":"الأفراح والأسبوع"}', 5),
  ('lieux', '{"fr":"Lieux de Tunisie","ar":"أماكن تونسية"}', 6)
on conflict (key) do nothing;

-- Prices in millimes (TND). One price for every template, plus paid options (2026-12-22).
insert into public.plans (key, name, prices, limits, sort) values
  ('essentiel', '{"fr":"Invitation Babna","ar":"دعوة بابنا"}', '{"TND":59000}', '{"ceremonies":10,"guests":null}', 1)
on conflict (key) do nothing;

insert into public.addons (key, name, prices, active) values
  ('custom_link', '{"fr":"Nom de lien personnalisé","ar":"اسم رابط مخصّص"}', '{"TND":10000}', true),
  ('opening_video', '{"fr":"Vidéo Save the date","ar":"فيديو Save the date"}', '{"TND":15000}', false)
on conflict (key) do nothing;
