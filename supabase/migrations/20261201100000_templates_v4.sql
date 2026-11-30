-- Light template library v4 (30 Nov 2026): 28 templates in 4 groups, all light and eye-friendly.
-- New theme groups. The templates themselves, and the move of old v2 codes to their v4 successor,
-- are in supabase/seed-templates.sql (run it after the migrations).
insert into public.themes (key, name, sort) values
  ('mariage', '{"fr":"Mariage · soirée","ar":"زفاف · سهرة"}', 1),
  ('fiancailles', '{"fr":"Fiançailles, henné & jour","ar":"خطوبة، حنّة ونهار"}', 2),
  ('fetes', '{"fr":"Fêtes & anniversaires","ar":"حفلات وأعياد ميلاد"}', 3),
  ('entreprise', '{"fr":"Conférences & entreprise","ar":"مؤتمرات وشركات"}', 4)
on conflict (key) do update set name = excluded.name, sort = excluded.sort;
