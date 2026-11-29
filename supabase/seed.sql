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

-- Prices in millimes (TND) and cents (EUR). Estimates from the business study, to test.
insert into public.plans (key, name, prices, limits, sort) values
  ('essentiel', '{"fr":"Essentiel","ar":"أساسي"}', '{"TND":59000,"EUR":2900}', '{"ceremonies":1,"guests":200,"gallery":false,"opening3d":false,"customSlug":false}', 1),
  ('premium', '{"fr":"Premium","ar":"بريميوم"}', '{"TND":129000,"EUR":5900}', '{"ceremonies":5,"guests":600,"gallery":true,"opening3d":false,"customSlug":false}', 2),
  ('prestige', '{"fr":"Prestige","ar":"بريستيج"}', '{"TND":249000,"EUR":9900}', '{"ceremonies":10,"guests":null,"gallery":true,"opening3d":true,"customSlug":true,"removeFooter":true}', 3)
on conflict (key) do nothing;

insert into public.addons (key, name, prices) values
  ('personal_links_150', '{"fr":"Invitations personnelles (150)","ar":"دعوات شخصية (150)"}', '{"TND":49000}'),
  ('personal_links_400', '{"fr":"Invitations personnelles (400)","ar":"دعوات شخصية (400)"}', '{"TND":89000}'),
  ('personal_links_unlimited', '{"fr":"Invitations personnelles (illimité)","ar":"دعوات شخصية (غير محدود)"}', '{"TND":129000}'),
  ('door_qr', '{"fr":"QR à l''entrée","ar":"QR عند المدخل"}', '{"TND":79000}')
on conflict (key) do nothing;
