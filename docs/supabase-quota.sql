-- CricBuddy AI usage is counted in UTC. Only authenticated users may call the
-- atomic counter; direct writes to the table are unavailable to app clients.
create table if not exists public.cricbuddy_ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  coach_count integer not null default 0 check (coach_count >= 0),
  transcribe_count integer not null default 0 check (transcribe_count >= 0),
  speak_count integer not null default 0 check (speak_count >= 0),
  primary key (user_id, day)
);

alter table public.cricbuddy_ai_usage enable row level security;
revoke all on public.cricbuddy_ai_usage from anon, authenticated;
grant select on public.cricbuddy_ai_usage to authenticated;

create policy "Players can read their own AI usage"
  on public.cricbuddy_ai_usage for select to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.cricbuddy_consume_ai_quota(p_kind text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_day date := (now() at time zone 'UTC')::date;
  v_limit integer;
  v_count integer;
  v_coach integer;
  v_transcribe integer;
  v_speak integer;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  v_limit := case p_kind
    when 'coach' then 50
    when 'transcribe' then 60
    when 'speak' then 100
    else null
  end;
  if v_limit is null then
    raise exception 'Invalid AI request type' using errcode = '22023';
  end if;

  insert into public.cricbuddy_ai_usage as usage
    (user_id, day, coach_count, transcribe_count, speak_count)
  values
    (v_user, v_day, (p_kind = 'coach')::integer,
     (p_kind = 'transcribe')::integer, (p_kind = 'speak')::integer)
  on conflict (user_id, day) do update set
    coach_count = usage.coach_count + excluded.coach_count,
    transcribe_count = usage.transcribe_count + excluded.transcribe_count,
    speak_count = usage.speak_count + excluded.speak_count
  where (p_kind = 'coach' and usage.coach_count < 50)
     or (p_kind = 'transcribe' and usage.transcribe_count < 60)
     or (p_kind = 'speak' and usage.speak_count < 100)
  returning coach_count, transcribe_count, speak_count
    into v_coach, v_transcribe, v_speak;

  if not found then
    return jsonb_build_object('allowed', false, 'remaining', 0,
      'limit', v_limit, 'resetAt', (v_day + 1)::timestamp at time zone 'UTC');
  end if;
  v_count := case p_kind
    when 'coach' then v_coach
    when 'transcribe' then v_transcribe
    else v_speak
  end;
  return jsonb_build_object('allowed', true,
    'remaining', v_limit - v_count, 'limit', v_limit,
    'resetAt', (v_day + 1)::timestamp at time zone 'UTC');
end;
$$;

revoke all on function public.cricbuddy_consume_ai_quota(text) from public, anon;
grant execute on function public.cricbuddy_consume_ai_quota(text) to authenticated;
