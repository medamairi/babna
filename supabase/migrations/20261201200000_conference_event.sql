-- Conference / corporate event type (agenda, speakers, logo, registration link) for templates C1-C5.
insert into public.event_types (key, name, sections, sort) values
  ('conference', '{"fr":"Conférence, séminaire ou gala","ar":"مؤتمر أو ندوة أو حفل رسمي"}',
   '{name,venues,agenda,speakers,logo,register,map,rsvp}', 4)
on conflict (key) do update set name = excluded.name, sections = excluded.sections, sort = excluded.sort;
