begin;
-- Later units add skills without a migration each. The ID prefix names the kind of
-- evidence: notation rounds, self-assessed singing and keyboard, or scored dictation.
alter table public.practice_attempts
  drop constraint evidence_matches_skill,
  add constraint evidence_matches_skill check (
    case
      when skill_id like 'singing.%' or skill_id like 'keyboard.%' then
        self_assessment is not null and completed
        and first_identification is null and first_placement is null
        and first_pitch is null and first_rhythm is null and measure_count is null
      when skill_id like 'notation.%' then
        self_assessment is null and first_identification is not null and completed = (first_placement is not null)
        and first_pitch is null and first_rhythm is null and measure_count is null
      when skill_id like 'dictation.%' then
        self_assessment is null and first_identification is null and first_placement is null
        and first_rhythm is not null and measure_count is not null
        and ((skill_id like 'dictation.%-rhythm.v%') = (first_pitch is null))
      else false
    end
  );

drop policy staff_placement_once on public.practice_attempts;
create policy staff_placement_once on public.practice_attempts as restrictive
  for update to authenticated
  using (skill_id not like 'notation.%' or first_placement is null)
  with check (true);

-- record_staff_reading stays for Unit 1.1 and for rounds queued before this upgrade.
create function public.record_notation(
  learner uuid, attempt uuid, skill text, phrase text, checked_at timestamptz, identified boolean, placed boolean
) returns void language sql security invoker set search_path = '' as $$
  insert into public.practice_attempts
    (user_id, attempt_id, skill_id, phrase_id, first_checked_at, first_identification, first_placement, completed)
  values (learner, attempt, skill, phrase, checked_at, identified, placed, placed is not null)
  on conflict (user_id, attempt_id) do nothing;

  update public.practice_attempts set first_placement = placed, completed = true
    where user_id = learner and attempt_id = attempt and skill_id = skill and skill_id like 'notation.%'
      and first_placement is null and placed is not null;
$$;
revoke all on function public.record_notation(uuid,uuid,text,text,timestamptz,boolean,boolean) from public, anon;
grant execute on function public.record_notation(uuid,uuid,text,text,timestamptz,boolean,boolean) to authenticated;
commit;
