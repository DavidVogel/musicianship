begin;
alter table public.practice_attempts
  alter column first_pitch drop not null,
  add constraint pitch_evidence_matches_skill
    check ((skill_id = 'dictation.simple-triple-rhythm.v1') = (first_pitch is null));
commit;
