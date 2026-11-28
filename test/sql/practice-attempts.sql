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
set request.jwt.claim.sub = '00000000-0000-4000-a000-000000000002';
do $$begin
  if exists(select from public.practice_attempts) then raise exception 'other history visible'; end if;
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
    perform 1 from public.practice_attempts;
    raise exception 'anonymous read permitted';
  exception when insufficient_privilege then null;
  end;
end$$;
