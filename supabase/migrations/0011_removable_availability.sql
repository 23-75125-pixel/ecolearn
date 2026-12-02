-- Let a tutor remove an availability window once nothing in it is still ahead.
--
-- THE PROBLEM
-- availability_before_delete() refused to delete a window in two situations:
--   1. "active appointments": any appointment still `scheduled` or `confirmed`.
--      A request the tutor never confirmed stays `scheduled` forever after its
--      time has passed. The app shows it as "Not confirmed in time" in the
--      history and offers no Cancel button (the session already started, so
--      cancel_appointment() refuses too), yet the window stayed locked: a dead end.
--   2. "appointment history": ANY appointment at all, even a cancelled one,
--      because appointments.slot_id has no ON DELETE action.
-- So a window could never be removed again once someone had booked it.
--
-- THE FIX (nothing is ever deleted from the history)
--   * Only a session that is still AHEAD (scheduled or confirmed) blocks removal.
--   * Slots nobody booked are deleted with the window.
--   * Slots that carry appointment history are kept: the window link is cleared
--     (ON DELETE SET NULL) and they can never be booked again.
--   * The "one slot per tutor and start time" rule only applies to slots that still
--     belong to a window, so a time can be offered again after its window was removed.
--
-- The booking details (meeting link, place) are copied onto each appointment when it
-- is booked, so the history does not need the window row.

-- 1. A slot may outlive its window.
alter table public.appointment_slots
  alter column availability_id drop not null;

do $$
declare
  v_name text;
begin
  for v_name in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.appointment_slots'::regclass
      and c.confrelid = 'public.availability'::regclass
      and c.contype = 'f'
  loop
    execute format('alter table public.appointment_slots drop constraint %I', v_name);
  end loop;
end $$;

alter table public.appointment_slots
  add constraint appointment_slots_availability_id_fkey
  foreign key (availability_id) references public.availability (id) on delete set null;

-- 2. No two live slots for the same tutor and start time (history slots are not "live").
drop index if exists public.appointment_slots_unique_idx;
create unique index appointment_slots_unique_idx
  on public.appointment_slots (tutor_profile_id, slot_date, start_time)
  where availability_id is not null;

-- 3. Slot generator: same as 0010, except that
--    - the conflict rule matches the index above, and
--    - open slots that still carry history are not deleted (that would break the
--      appointment that points at them).
create or replace function public.generate_appointment_slots(p_availability_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  a availability%rowtype;
  v_cursor time;
  v_step interval;
begin
  select * into a from availability where id = p_availability_id;
  if not found then
    return;
  end if;

  update appointment_slots
  set session_mode = a.session_mode
  where availability_id = p_availability_id
    and status = 'open';

  delete from appointment_slots s
  where s.availability_id = p_availability_id
    and s.status = 'open'
    and not exists (select 1 from appointments ap where ap.slot_id = s.id);

  v_step := make_interval(mins => a.slot_duration_minutes);
  v_cursor := a.start_time;
  while v_cursor + v_step <= a.end_time loop
    insert into appointment_slots (
      availability_id, tutor_profile_id, subject_id, slot_date, start_time, end_time, session_mode
    ) values (
      a.id, a.tutor_profile_id, a.subject_id, a.day_date, v_cursor, v_cursor + v_step, a.session_mode
    )
    on conflict (tutor_profile_id, slot_date, start_time) where availability_id is not null do nothing;
    v_cursor := v_cursor + v_step;
  end loop;
end;
$$;

-- 4. Removing a window.
create or replace function public.availability_before_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Lock the window's slots first, so nobody can book one while it is being removed.
  perform 1 from appointment_slots where availability_id = old.id for update;

  -- Only a session that is still ahead protects the window. A request nobody confirmed, or
  -- a session whose time has passed, is history: there is nothing left to protect or cancel.
  if exists (
    select 1
    from appointments a
    join appointment_slots s on s.id = a.slot_id
    where s.availability_id = old.id
      and a.status in ('scheduled', 'confirmed')
      and public.slot_starts_at(s.slot_date, s.start_time) > now()
  ) then
    raise exception 'This window has active appointments. Cancel them first, then remove the window.';
  end if;

  -- Time slots nobody ever booked go away with the window.
  delete from appointment_slots s
  where s.availability_id = old.id
    and not exists (select 1 from appointments a where a.slot_id = s.id);

  -- Slots that carry appointment history stay (the foreign key clears their window), but a
  -- slot that was reopened by a student's cancellation must never be bookable again.
  update appointment_slots
  set status = 'cancelled'
  where availability_id = old.id
    and status = 'open';

  return old;
end;
$$;
