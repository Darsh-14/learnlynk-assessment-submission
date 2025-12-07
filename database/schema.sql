--Enabling UUIDs
create extension if not exists "uuid-ossp";

--Creating Tables
create table leads (
  id uuid primary key default uuid_generate_v4(),
  tenant_id uuid not null,
  owner_id uuid references auth.users(id),
  stage text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table applications (
  id uuid primary key default uuid_generate_v4(),
  tenant_id uuid not null,
  lead_id uuid references leads(id) on delete cascade,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table tasks (
  id uuid primary key default uuid_generate_v4(),
  tenant_id uuid not null,
  related_id uuid references applications(id) on delete cascade,
  type text check (type in ('call', 'email', 'review')), -- CONSTRAINT
  due_at timestamptz not null,
  created_at timestamptz default now(),
  constraint check_future_due check (due_at >= created_at) -- CONSTRAINT
);

-- Indexes ( it defines Performance)
create index idx_leads_owner on leads(owner_id);
create index idx_leads_stage_created on leads(stage, created_at); -- Composite Index

-- RLS ( we use this for Security)
alter table leads enable row level security;

create policy "Access Own or Team Leads" on leads
for select using (
  (auth.jwt() ->> 'role' = 'admin') OR -- Admin checking
  (owner_id = auth.uid()) OR -- Owner checking
  (
    exists ( -- Team checking
      select 1 from user_teams ut
      where ut.user_id = auth.uid()
      and ut.team_id in (
        select team_id from user_teams where user_id = leads.owner_id
      )
    )
  )
);