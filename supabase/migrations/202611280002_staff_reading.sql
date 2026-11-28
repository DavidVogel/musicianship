begin;
alter table public.practice_attempts
  drop constraint pitch_evidence_matches_skill,
  alter column first_rhythm drop not null,
  alter column measure_count drop not null,
  add column first_identification boolean,
  add column first_placement boolean,
  add constraint evidence_matches_skill check (
    case when skill_id = 'notation.treble-c4-g4.v1' then
      first_identification is not null and completed = (first_placement is not null)
      and first_pitch is null and first_rhythm is null and measure_count is null
    else
      first_identification is null and first_placement is null
      and first_rhythm is not null and measure_count is not null
      and ((skill_id = 'dictation.simple-triple-rhythm.v1') = (first_pitch is null))
    end
  );

grant update (first_placement) on public.practice_attempts to authenticated;
-- Ownership still comes from own_history. A submitted placement is final.
create policy staff_placement_once on public.practice_attempts as restrictive
  for update to authenticated
  using (skill_id <> 'notation.treble-c4-g4.v1' or first_placement is null)
  with check (true);

create function public.record_staff_reading(
  learner uuid, attempt uuid, phrase text, checked_at timestamptz, identified boolean, placed boolean
) returns void language sql security invoker set search_path = '' as $$
  insert into public.practice_attempts
    (user_id, attempt_id, skill_id, phrase_id, first_checked_at, first_identification, first_placement, completed)
  values (learner, attempt, 'notation.treble-c4-g4.v1', phrase, checked_at, identified, placed, placed is not null)
  on conflict (user_id, attempt_id) do nothing;

  update public.practice_attempts set first_placement = placed, completed = true
    where user_id = learner and attempt_id = attempt and skill_id = 'notation.treble-c4-g4.v1'
      and first_placement is null and placed is not null;
$$;
revoke all on function public.record_staff_reading(uuid,uuid,text,timestamptz,boolean,boolean) from public, anon;
grant execute on function public.record_staff_reading(uuid,uuid,text,timestamptz,boolean,boolean) to authenticated;
commit;
