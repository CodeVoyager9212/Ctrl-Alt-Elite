begin;

alter table public.interview_practice_quota
  drop constraint interview_practice_quota_requests_check,
  add constraint interview_practice_quota_requests_check check (requests between 1 and 40);

create or replace function public.claim_interview_practice_request()
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  recipient uuid := auth.uid();
  today date := (now() at time zone 'UTC')::date;
begin
  if recipient is null then
    return false;
  end if;

  insert into public.interview_practice_quota as quota (user_id, usage_day, requests)
  values (recipient, today, 1)
  on conflict (user_id) do update
  set usage_day = excluded.usage_day,
      requests = case when quota.usage_day = excluded.usage_day then quota.requests + 1 else 1 end
  where quota.usage_day < excluded.usage_day
     or (quota.usage_day = excluded.usage_day and quota.requests < 40);
  return found;
end;
$$;

commit;
