-- DEMO ONLY: fictitious one-hour slots; never run against production data.
insert into public.appointment_slots (
  professional,
  starts_at,
  ends_at,
  is_demo
)
select
  professional.name,
  (calendar.day::date + opening.start_time) at time zone 'America/Mexico_City',
  (calendar.day::date + opening.start_time + interval '1 hour') at time zone 'America/Mexico_City',
  true
from generate_series(
  (now() at time zone 'America/Mexico_City')::date,
  (now() at time zone 'America/Mexico_City')::date + 13,
  interval '1 day'
) as calendar(day)
cross join (
  values
    ('Andrea Piña'),
    ('Nallely González'),
    ('Montserrat Mares'),
    ('Diana Torres')
) as professional(name)
cross join lateral unnest(
  case
    when extract(isodow from calendar.day) = 6 then
      array[time '09:00', time '10:00', time '11:00', time '12:00', time '13:00']
    else
      array[
        time '09:00', time '10:00', time '11:00', time '12:00', time '13:00',
        time '16:00', time '17:00', time '18:00'
      ]
  end
) as opening(start_time)
where extract(isodow from calendar.day) between 1 and 6
  and ((calendar.day::date + opening.start_time) at time zone 'America/Mexico_City') > now()
on conflict (professional, starts_at) do nothing;
