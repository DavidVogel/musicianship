-- Run only in a fresh disposable PostgreSQL database. Supplies stand-ins for Supabase Auth.
\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.jwt.claim.sub', true)::uuid$$;
grant usage on schema auth to authenticated;
insert into auth.users values ('00000000-0000-4000-a000-000000000001'), ('00000000-0000-4000-a000-000000000002');
\ir ../../supabase/migrations/202611270001_practice_attempts.sql
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-4000-a000-000000000001';
select public.record_attempt(auth.uid(), auth.uid(), 'dictation.steps-skips.v1','phrase',now(),1,2,2,false);
select public.record_attempt(auth.uid(), auth.uid(), 'dictation.steps-skips.v1','phrase',now(),2,2,2,true);
select public.record_attempt(auth.uid(), auth.uid(), 'dictation.steps-skips.v1','phrase',now(),0,0,2,false);
do $$begin
  if (select count(*) from public.practice_attempts where first_pitch=1 and first_rhythm=2 and completed) <> 1 then raise exception 'retry changed score'; end if;
end$$;
-- Upgrade a populated database, keeping its existing melodic attempt and RPC.
reset role;
\ir ../../supabase/migrations/202611280001_rhythm_evidence.sql
set role authenticated;
select public.record_attempt(auth.uid(),'00000000-0000-4000-a000-000000000003',
  'dictation.simple-triple-rhythm.v1','0/3 0/3',now(),null,1,2,false);
select public.record_attempt(auth.uid(),'00000000-0000-4000-a000-000000000003',
  'dictation.simple-triple-rhythm.v1','0/3 0/3',now(),null,1,2,true);
select public.record_attempt(auth.uid(),'00000000-0000-4000-a000-000000000003',
  'dictation.simple-triple-rhythm.v1','0/3 0/3',now(),null,1,2,false);
do $$begin
  if (select count(*) from public.practice_attempts) <> 2 then raise exception 'unexpected attempt count'; end if;
  if not exists(select from public.practice_attempts where first_pitch is null and first_rhythm=1 and completed)
    then raise exception 'rhythm correction lost first evidence'; end if;
  begin
    perform public.record_attempt(auth.uid(),gen_random_uuid(),'dictation.simple-triple-rhythm.v1','phrase',now(),2,2,2,true);
    raise exception 'rhythm stored pitch evidence';
  exception when check_violation then null;
  end;
  begin
    perform public.record_attempt(auth.uid(),gen_random_uuid(),'dictation.steps-skips.v1','phrase',now(),null,2,2,true);
    raise exception 'melody lost required pitch evidence';
  exception when check_violation then null;
  end;
end$$;
reset role;
\ir ../../supabase/migrations/202611280002_staff_reading.sql
set role authenticated;
do $$
declare
  round_id uuid := gen_random_uuid();
  offline_id uuid := gen_random_uuid();
begin
  perform public.record_staff_reading(auth.uid(),round_id,'C4 G4',now(),false,null);
  if not exists(select from public.practice_attempts where attempt_id=round_id and first_identification=false
      and first_placement is null and not completed) then raise exception 'missing partial round'; end if;
  perform public.record_staff_reading(auth.uid(),round_id,'C4 G4',now(),true,true);
  perform public.record_staff_reading(auth.uid(),round_id,'C4 G4',now(),true,false);
  perform public.record_staff_reading(auth.uid(),round_id,'C4 G4',now(),false,null);
  if not exists(select from public.practice_attempts where attempt_id=round_id and first_identification=false
      and first_placement=true and completed) then raise exception 'retry overwrote a first response'; end if;
  perform public.record_staff_reading(auth.uid(),offline_id,'F4 D4',now(),true,false);
  perform public.record_staff_reading(auth.uid(),offline_id,'F4 D4',now(),true,null);
  if not exists(select from public.practice_attempts where attempt_id=offline_id and first_placement=false
      and completed) then raise exception 'out-of-order write lost incorrect placement'; end if;
  if (select count(*) from public.practice_attempts) <> 4 then raise exception 'unexpected mixed history'; end if;
  begin
    perform public.record_staff_reading(auth.uid(),gen_random_uuid(),'E4 C4',now(),null,true);
    raise exception 'staff record without identification permitted';
  exception when check_violation then null;
  end;
end$$;
reset role;
\ir ../../supabase/migrations/202611280003_sight_singing.sql
set role authenticated;
do $$
declare
  round_id uuid := gen_random_uuid();
begin
  perform public.record_sight_singing(auth.uid(),round_id,'0/1 2/2 1/3',now(),'partial');
  perform public.record_sight_singing(auth.uid(),round_id,'0/1 2/2 1/3',now(),'close');
  if not exists(select from public.practice_attempts where attempt_id=round_id and self_assessment='partial'
      and completed and first_pitch is null and first_rhythm is null and measure_count is null)
    then raise exception 'retry changed self-assessment'; end if;
  perform public.record_sight_singing(auth.uid(),gen_random_uuid(),'4/2 2/1 3/3',now(),'practicing');
  if (select count(*) from public.practice_attempts) <> 6 then raise exception 'unexpected mixed history'; end if;
  begin
    perform public.record_sight_singing(auth.uid(),gen_random_uuid(),'phrase',now(),'correct');
    raise exception 'unknown self-assessment permitted';
  exception when check_violation then null;
  end;
  begin
    perform public.record_attempt(auth.uid(),gen_random_uuid(),'singing.steps-skips.v1','phrase',now(),2,2,2,true);
    raise exception 'scored singing attempt permitted';
  exception when check_violation then null;
  end;
end$$;
reset role;
\ir ../../supabase/migrations/202611280004_functional_keyboard.sql
set role authenticated;
do $$
declare
  keyboard_round uuid := gen_random_uuid();
  phrase text := '0/1 2/2 1/3';
begin
  perform public.record_performance(auth.uid(),gen_random_uuid(),'singing.steps-skips.v1',phrase,now(),'close');
  perform public.record_performance(auth.uid(),keyboard_round,'keyboard.short-phrase.v1',phrase,now(),'partial');
  perform public.record_performance(auth.uid(),keyboard_round,'keyboard.short-phrase.v1',phrase,now(),'close');
  if not exists(select from public.practice_attempts where attempt_id=keyboard_round and skill_id='keyboard.short-phrase.v1'
      and self_assessment='partial' and first_pitch is null and first_rhythm is null and completed)
    then raise exception 'lost keyboard self-assessment'; end if;
  -- A singing response queued before the upgrade can still arrive.
  perform public.record_sight_singing(auth.uid(),gen_random_uuid(),phrase,now(),'practicing');
  if (select count(*) from public.practice_attempts) <> 9 then raise exception 'unexpected mixed history'; end if;
  begin
    perform public.record_performance(auth.uid(),gen_random_uuid(),'dictation.steps-skips.v1',phrase,now(),'close');
    raise exception 'self-assessed dictation permitted';
  exception when check_violation then null;
  end;
  begin
    perform public.record_attempt(auth.uid(),gen_random_uuid(),'keyboard.short-phrase.v1',phrase,now(),2,2,2,true);
    raise exception 'scored keyboard attempt permitted';
  exception when check_violation then null;
  end;
end$$;
-- Upgrade again: Unit 1.2 skills are accepted by family, with the evidence each family needs.
reset role;
\ir ../../supabase/migrations/202611290001_skill_families.sql
set role authenticated;
do $$
declare
  round_id uuid := gen_random_uuid();
begin
  perform public.record_notation(auth.uid(),round_id,'notation.grand-staff.v1','F2 C4',now(),true,null);
  perform public.record_notation(auth.uid(),round_id,'notation.grand-staff.v1','F2 C4',now(),true,false);
  perform public.record_notation(auth.uid(),round_id,'notation.grand-staff.v1','F2 C4',now(),true,true);
  if not exists(select from public.practice_attempts where attempt_id=round_id and skill_id='notation.grand-staff.v1'
      and first_identification and first_placement=false and completed) then raise exception 'notation placement not final'; end if;
  perform public.record_attempt(auth.uid(),gen_random_uuid(),'dictation.simple-meter-rhythm.v1','0/4',now(),null,3,4,false);
  perform public.record_attempt(auth.uid(),gen_random_uuid(),'dictation.stepwise-octave.v1','0/4',now(),2,3,4,false);
  perform public.record_performance(auth.uid(),gen_random_uuid(),'singing.stepwise-octave.v1','0/4',now(),'close');
  perform public.record_performance(auth.uid(),gen_random_uuid(),'keyboard.left-hand-position.v1','-7/4',now(),'partial');
  -- Unit 1.1 staff rounds still use the original RPC.
  perform public.record_staff_reading(auth.uid(),gen_random_uuid(),'C4 G4',now(),true,null);
  if (select count(*) from public.practice_attempts) <> 15 then raise exception 'unexpected history after family upgrade'; end if;
  begin
    perform public.record_attempt(auth.uid(),gen_random_uuid(),'dictation.simple-meter-rhythm.v1','0/4',now(),4,4,4,true);
    raise exception 'new rhythm skill stored pitch evidence';
  exception when check_violation then null;
  end;
  begin
    perform public.record_attempt(auth.uid(),gen_random_uuid(),'dictation.stepwise-octave.v1','0/4',now(),null,4,4,true);
    raise exception 'new melody skill lost pitch evidence';
  exception when check_violation then null;
  end;
  begin
    perform public.record_notation(auth.uid(),gen_random_uuid(),'dictation.stepwise-octave.v1','F2 C4',now(),true,null);
    raise exception 'notation evidence stored for a dictation skill';
  exception when check_violation then null;
  end;
  begin
    perform public.record_performance(auth.uid(),gen_random_uuid(),'unknown.skill.v1','0/4',now(),'close');
    raise exception 'unknown skill family permitted';
  exception when check_violation then null;
  end;
end$$;
set request.jwt.claim.sub = '00000000-0000-4000-a000-000000000002';
do $$begin
  if exists(select from public.practice_attempts) then raise exception 'other history visible'; end if;
  begin
    perform public.record_performance('00000000-0000-4000-a000-000000000001',gen_random_uuid(),'keyboard.short-phrase.v1','phrase',now(),'partial');
    raise exception 'cross-account keyboard write permitted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_sight_singing('00000000-0000-4000-a000-000000000001',gen_random_uuid(),'phrase',now(),'close');
    raise exception 'cross-account singing write permitted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_staff_reading('00000000-0000-4000-a000-000000000001',gen_random_uuid(),'F4 C4',now(),true,null);
    raise exception 'cross-account staff write permitted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_notation('00000000-0000-4000-a000-000000000001',gen_random_uuid(),'notation.grand-staff.v1','F2 C4',now(),true,null);
    raise exception 'cross-account notation write permitted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_attempt('00000000-0000-4000-a000-000000000001',auth.uid(),'dictation.steps-skips.v1','phrase',now(),2,2,2,true);
    raise exception 'cross-account write permitted';
  exception when insufficient_privilege then null;
  end;
end$$;
reset role;
set role anon;
do $$begin
  begin
    perform public.record_performance(gen_random_uuid(),gen_random_uuid(),'keyboard.short-phrase.v1','phrase',now(),'close');
    raise exception 'anonymous performance RPC permitted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_sight_singing(gen_random_uuid(),gen_random_uuid(),'phrase',now(),'close');
    raise exception 'anonymous singing RPC permitted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_staff_reading(gen_random_uuid(),gen_random_uuid(),'F4 C4',now(),true,null);
    raise exception 'anonymous staff RPC permitted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_notation(gen_random_uuid(),gen_random_uuid(),'notation.grand-staff.v1','F2 C4',now(),true,null);
    raise exception 'anonymous notation RPC permitted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.practice_attempts;
    raise exception 'anonymous read permitted';
  exception when insufficient_privilege then null;
  end;
end$$;
-- Graded sight-singing and keyboard takes join the self-assessed rows already stored.
reset role;
\ir ../../supabase/migrations/202611290002_graded_performance.sql
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-4000-a000-000000000001';
do $$
declare
  take_id uuid := gen_random_uuid();
  before integer := (select count(*) from public.practice_attempts);
begin
  perform public.record_attempt(auth.uid(),take_id,'singing.stepwise-octave.v1','0/1 1/1',now(),3,4,4,false);
  perform public.record_attempt(auth.uid(),take_id,'singing.stepwise-octave.v1','0/1 1/1',now(),4,4,4,true);
  if not exists(select from public.practice_attempts where attempt_id=take_id and first_pitch=3 and first_rhythm=4
      and self_assessment is null and completed) then raise exception 'graded take lost its first evidence'; end if;
  perform public.record_attempt(auth.uid(),gen_random_uuid(),'keyboard.left-hand-position.v1','-7/1',now(),4,2,4,false);
  perform public.record_performance(auth.uid(),gen_random_uuid(),'keyboard.short-phrase.v1','phrase',now(),'close');
  if (select count(*) from public.practice_attempts) <> before + 3 then raise exception 'unexpected performance rows'; end if;
  begin
    perform public.record_attempt(auth.uid(),gen_random_uuid(),'singing.steps-skips.v1','phrase',now(),null,2,2,true);
    raise exception 'graded take stored without pitch evidence';
  exception when check_violation then null;
  end;
  begin
    perform public.record_attempt('00000000-0000-4000-a000-000000000002',gen_random_uuid(),'singing.steps-skips.v1','phrase',now(),2,2,2,true);
    raise exception 'cross-account take permitted';
  exception when insufficient_privilege then null;
  end;
end$$;
