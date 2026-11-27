begin;
create table public.practice_attempts (
  user_id uuid not null references auth.users on delete cascade,
  attempt_id uuid not null,
  skill_id text not null,
  phrase_id text not null,
  first_checked_at timestamptz not null,
  first_pitch integer not null,
  first_rhythm integer not null,
  measure_count integer not null check (measure_count > 0),
  completed boolean not null,
  primary key (user_id, attempt_id),
  check (first_pitch between 0 and measure_count),
  check (first_rhythm between 0 and measure_count)
);
create index practice_recent on public.practice_attempts (user_id, first_checked_at desc);
alter table public.practice_attempts enable row level security;
revoke all on public.practice_attempts from public, anon, authenticated;
grant select, insert on public.practice_attempts to authenticated;
grant update (completed) on public.practice_attempts to authenticated;
create policy own_history on public.practice_attempts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Retries preserve the original score. A late first check cannot undo completion.
create function public.record_attempt(
  learner uuid, attempt uuid, skill text, phrase text, checked_at timestamptz,
  pitch integer, rhythm integer, bars integer, finished boolean
) returns void language sql security invoker set search_path = '' as $$
  insert into public.practice_attempts as previous
    (user_id, attempt_id, skill_id, phrase_id, first_checked_at, first_pitch, first_rhythm, measure_count, completed)
  values (learner, attempt, skill, phrase, checked_at, pitch, rhythm, bars, finished)
  on conflict (user_id, attempt_id) do update
    set completed = previous.completed or excluded.completed;
$$;
revoke all on function public.record_attempt(uuid,uuid,text,text,timestamptz,integer,integer,integer,boolean) from public, anon;
grant execute on function public.record_attempt(uuid,uuid,text,text,timestamptz,integer,integer,integer,boolean) to authenticated;
commit;
