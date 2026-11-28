begin;
alter table public.practice_attempts
  drop constraint evidence_matches_skill,
  add constraint evidence_matches_skill check (
    case
      when skill_id in ('singing.steps-skips.v1', 'keyboard.short-phrase.v1') then
        self_assessment is not null and completed
        and first_identification is null and first_placement is null
        and first_pitch is null and first_rhythm is null and measure_count is null
      when skill_id = 'notation.treble-c4-g4.v1' then
        self_assessment is null and first_identification is not null and completed = (first_placement is not null)
        and first_pitch is null and first_rhythm is null and measure_count is null
      else
        self_assessment is null and first_identification is null and first_placement is null
        and first_rhythm is not null and measure_count is not null
        and ((skill_id = 'dictation.simple-triple-rhythm.v1') = (first_pitch is null))
    end
  );

create function public.record_performance(
  learner uuid, attempt uuid, skill text, phrase text, checked_at timestamptz, assessment text
) returns void language sql security invoker set search_path = '' as $$
  insert into public.practice_attempts
    (user_id, attempt_id, skill_id, phrase_id, first_checked_at, self_assessment, completed)
  values (learner, attempt, skill, phrase, checked_at, assessment, true)
  on conflict (user_id, attempt_id) do nothing;
$$;
revoke all on function public.record_performance(uuid,uuid,text,text,timestamptz,text) from public, anon;
grant execute on function public.record_performance(uuid,uuid,text,text,timestamptz,text) to authenticated;
commit;
