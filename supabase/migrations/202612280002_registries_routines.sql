-- Read-only client access until the corresponding authorized write operations
-- and Supabase integration tests exist. Existing source data needs validation
-- before import; legacy identifiers do not themselves imply valid relations.
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  organization_id uuid not null references public.organizations(id),
  name text not null,
  active boolean not null default true,
  source_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(source_payload) = 'object'),
  created_at timestamptz not null default now()
);
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  organization_id uuid not null references public.organizations(id),
  name text not null,
  active boolean not null default true,
  source_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(source_payload) = 'object'),
  created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  organization_id uuid not null references public.organizations(id),
  name text not null,
  active boolean not null default true,
  source_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(source_payload) = 'object'),
  created_at timestamptz not null default now()
);
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  organization_id uuid not null references public.organizations(id),
  name text not null,
  active boolean not null default true,
  -- The original client field is text, not an established foreign key.
  client text,
  source_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(source_payload) = 'object'),
  created_at timestamptz not null default now()
);
create table public.execution_routines (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  organization_id uuid not null references public.organizations(id),
  template_id uuid not null,
  start_date date not null,
  period text not null check (period in ('semanal', 'quinzenal', 'mensal', 'custom')),
  active boolean not null default true,
  source_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(source_payload) = 'object'),
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, template_id) references public.checklist_templates(organization_id, id)
);

alter table public.executions add column routine_id uuid;
alter table public.executions add constraint executions_routine_tenant_fk
  foreign key (organization_id, routine_id) references public.execution_routines(organization_id, id);
alter table public.executions add constraint executions_routine_date_required
  check (routine_id is null or scheduled_date is not null);
create unique index executions_routine_date_unique on public.executions(routine_id, scheduled_date)
  where routine_id is not null;

create index clients_organization_id_idx on public.clients(organization_id);
create index employees_organization_id_idx on public.employees(organization_id);
create index products_organization_id_idx on public.products(organization_id);
create index locations_organization_id_idx on public.locations(organization_id);
create index execution_routines_organization_id_idx on public.execution_routines(organization_id);

alter table public.clients enable row level security;
alter table public.employees enable row level security;
alter table public.products enable row level security;
alter table public.locations enable row level security;
alter table public.execution_routines enable row level security;

revoke all on public.clients, public.employees, public.products, public.locations, public.execution_routines from public, anon, authenticated;
grant select on public.clients, public.employees, public.products, public.locations, public.execution_routines to authenticated;

create policy clients_read on public.clients for select to authenticated using (private.can_read_organization(organization_id));
create policy employees_read on public.employees for select to authenticated using (private.can_read_organization(organization_id));
create policy products_read on public.products for select to authenticated using (private.can_read_organization(organization_id));
create policy locations_read on public.locations for select to authenticated using (private.can_read_organization(organization_id));
create policy execution_routines_read on public.execution_routines for select to authenticated using (private.can_read_organization(organization_id));
