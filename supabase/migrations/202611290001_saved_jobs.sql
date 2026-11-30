create table public.saved_jobs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create index saved_jobs_job_id_idx on public.saved_jobs (job_id);
alter table public.saved_jobs enable row level security;
revoke all on public.saved_jobs from anon, authenticated;
grant select, insert, delete on public.saved_jobs to authenticated;

create policy "Users read their own saved jobs"
on public.saved_jobs for select to authenticated
using (user_id = (select auth.uid()));

create policy "Job seekers save jobs"
on public.saved_jobs for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = user_id and p.account_type = 'job-seeker'
  )
  and exists (select 1 from public.jobs j where j.id = job_id and j.is_active)
);

create policy "Users remove their own saved jobs"
on public.saved_jobs for delete to authenticated
using (user_id = (select auth.uid()));
