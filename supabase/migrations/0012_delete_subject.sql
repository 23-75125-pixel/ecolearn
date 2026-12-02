-- Permanently remove an admin-managed subject without deleting session history.
-- Subject assignments are removed; historical records keep their row but no
-- longer point at a deleted catalog entry.

create or replace function public.delete_subject(p_subject_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only an administrator can delete subjects.';
  end if;

  if not exists (select 1 from public.subjects where id = p_subject_id) then
    raise exception 'Subject not found.';
  end if;

  delete from public.tutor_application_subjects where subject_id = p_subject_id;
  delete from public.tutor_subjects where subject_id = p_subject_id;
  update public.availability set subject_id = null where subject_id = p_subject_id;
  update public.appointment_slots set subject_id = null where subject_id = p_subject_id;
  update public.appointments set subject_id = null where subject_id = p_subject_id;
  delete from public.subjects where id = p_subject_id;

  perform public.log_audit_event(
    'ADMIN_DELETED_SUBJECT',
    'subject',
    p_subject_id,
    '{}'::jsonb
  );
end;
$$;

revoke all on function public.delete_subject(uuid) from public;
grant execute on function public.delete_subject(uuid) to authenticated;

-- Direct table deletes are intentionally disallowed. Admins must use the
-- transactional function above so references and audit logging stay intact.
drop policy subjects_admin_write on public.subjects;

create policy subjects_admin_insert on public.subjects for insert
  with check (public.is_admin());

create policy subjects_admin_update on public.subjects for update
  using (public.is_admin())
  with check (public.is_admin());
