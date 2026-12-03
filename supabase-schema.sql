create table if not exists public.appointment_slots (
  id uuid primary key default gen_random_uuid(),
  professional text not null check (professional in (
    'Andrea Piña',
    'Nallely González',
    'Montserrat Mares',
    'Diana Torres'
  )),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  constraint appointment_slots_valid_time check (ends_at > starts_at),
  constraint appointment_slots_unique_start unique (professional, starts_at)
);

alter table public.appointment_slots
  add column if not exists is_demo boolean not null default false;

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references auth.users(id) on delete cascade,
  slot_id uuid not null unique references public.appointment_slots(id),
  created_at timestamptz not null default now()
);

create index if not exists appointments_patient_id_idx
  on public.appointments(patient_id);

alter table public.appointment_slots enable row level security;
alter table public.appointments enable row level security;

drop policy if exists "Patients can read their own appointments" on public.appointments;
create policy "Patients can read their own appointments"
  on public.appointments
  for select
  to authenticated
  using (patient_id = (select auth.uid()));

drop policy if exists "Patients can read slots they booked" on public.appointment_slots;
create policy "Patients can read slots they booked"
  on public.appointment_slots
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.appointments as a
      where a.slot_id = appointment_slots.id
        and a.patient_id = (select auth.uid())
    )
  );

revoke all on public.appointment_slots from anon, authenticated;
revoke all on public.appointments from anon, authenticated;
grant select on public.appointment_slots to authenticated;
grant select on public.appointments to authenticated;

drop function if exists public.get_available_appointment_slots();

create function public.get_available_appointment_slots()
returns table (
  slot_id uuid,
  professional text,
  starts_at timestamptz,
  ends_at timestamptz,
  is_demo boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.professional, s.starts_at, s.ends_at, s.is_demo
  from public.appointment_slots as s
  where auth.uid() is not null
    and s.starts_at > now()
    and not exists (
      select 1
      from public.appointments as a
      where a.slot_id = s.id
    )
  order by s.starts_at, s.professional;
$$;

create or replace function public.book_appointment(p_slot_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_patient_id uuid := auth.uid();
  slot_start timestamptz;
  new_appointment_id uuid;
begin
  if current_patient_id is null then
    raise exception 'Debes iniciar sesión para reservar una cita.';
  end if;

  select s.starts_at
    into slot_start
    from public.appointment_slots as s
    where s.id = p_slot_id
    for update;

  if slot_start is null or slot_start <= now() then
    raise exception 'El horario ya no está disponible.';
  end if;

  insert into public.appointments (patient_id, slot_id)
    values (current_patient_id, p_slot_id)
    returning id into new_appointment_id;

  return new_appointment_id;
exception
  when unique_violation then
    raise exception 'Ese horario acaba de ser reservado. Actualiza la lista.';
end;
$$;

revoke all on function public.get_available_appointment_slots() from public, anon;
revoke all on function public.book_appointment(uuid) from public, anon;
grant execute on function public.get_available_appointment_slots() to authenticated;
grant execute on function public.book_appointment(uuid) to authenticated;
