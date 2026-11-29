begin;
-- Sight singing and keyboard takes are now recorded and graded like dictation, through
-- record_attempt. Earlier self-assessed rows stay valid but no longer count toward mastery.
alter table public.practice_attempts
  drop constraint evidence_matches_skill,
  add constraint evidence_matches_skill check (
    case
      when skill_id like 'singing.%' or skill_id like 'keyboard.%' then
        first_identification is null and first_placement is null
        and case
          when self_assessment is not null then
            completed and first_pitch is null and first_rhythm is null and measure_count is null
          else first_pitch is not null and first_rhythm is not null and measure_count is not null
        end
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
commit;
