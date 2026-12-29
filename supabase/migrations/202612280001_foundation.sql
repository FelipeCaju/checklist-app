-- Initial isolated foundation. Writes are intentionally unavailable to clients
-- until authorized server operations and their security tests are implemented.
create schema if not exists private;
revoke all on schema private from public;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  legacy_id text unique,
  organization_id uuid references public.organizations(id),
  app_role text not null default 'executor'
    check (app_role in ('diretor', 'gerente', 'aprovador', 'executor', 'visualizador')),
  is_platform_admin boolean not null default false,
  status text not null default 'ativo' check (status in ('ativo', 'inativo')),
  display_name text,
  created_at timestamptz not null default now()
);
create index profiles_organization_id_idx on public.profiles(organization_id);

create table public.checklist_templates (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  organization_id uuid not null references public.organizations(id),
  name text not null,
  version integer not null default 1 check (version > 0),
  status text not null default 'rascunho' check (status in ('rascunho', 'publicado', 'arquivado')),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  -- Preserve source properties until individual fields are mapped and validated.
  source_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(source_payload) = 'object'),
  created_at timestamptz not null default now(),
  unique (organization_id, id)
);
create index checklist_templates_organization_id_idx on public.checklist_templates(organization_id);

create table public.executions (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  organization_id uuid not null references public.organizations(id),
  template_id uuid not null,
  status text not null default 'disponivel' check (status in
    ('disponivel', 'em_execucao', 'aguardando_aprovacao', 'aprovado', 'reprovado', 'correcao_solicitada', 'cancelado')),
  scheduled_date date,
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  source_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(source_payload) = 'object'),
  created_at timestamptz not null default now(),
  foreign key (organization_id, template_id) references public.checklist_templates(organization_id, id)
);
create index executions_organization_id_idx on public.executions(organization_id);

-- Only server-controlled profile fields are used for authorization. Fixed
-- search_path and explicit qualifications prevent search-path hijacking.
create function private.can_read_organization(target uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'ativo'
      and (p.is_platform_admin or p.organization_id = target)
  )
$$;
revoke all on function private.can_read_organization(uuid) from public;
grant usage on schema private to authenticated;
grant execute on function private.can_read_organization(uuid) to authenticated;

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.checklist_templates enable row level security;
alter table public.executions enable row level security;

revoke all on public.organizations, public.profiles, public.checklist_templates, public.executions from public, anon, authenticated;
grant select on public.organizations, public.profiles, public.checklist_templates, public.executions to authenticated;

create policy organizations_read on public.organizations for select to authenticated
  using (private.can_read_organization(id));
create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) and status = 'ativo');
create policy templates_read on public.checklist_templates for select to authenticated
  using (private.can_read_organization(organization_id));
create policy executions_read on public.executions for select to authenticated
  using (private.can_read_organization(organization_id));
