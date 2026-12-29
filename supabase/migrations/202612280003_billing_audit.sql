-- Initial schema only. There is no payment processing or client-side writing.
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  name text not null,
  description text,
  status text not null default 'ativo' check (status in ('ativo', 'inativo')),
  color text,
  display_order numeric not null default 0,
  monthly_price numeric,
  annual_price numeric,
  trial_days numeric not null default 0,
  features jsonb not null default '{}'::jsonb check (jsonb_typeof(features) = 'object'),
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  organization_id uuid not null references public.organizations(id),
  billing_period text not null check (billing_period in ('mensal', 'anual')),
  amount numeric,
  payment_method text check (payment_method in ('pix', 'cartao_credito')),
  status text not null default 'paga' check (status in ('paga', 'pendente', 'atrasada', 'cancelada')),
  stripe_session_id text,
  stripe_customer_id text,
  stripe_subscription_id text,
  started_at timestamptz,
  expires_at timestamptz,
  last_payment_at timestamptz,
  source_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(source_payload) = 'object'),
  created_at timestamptz not null default now()
);
create index subscriptions_organization_id_idx on public.subscriptions(organization_id);

-- Legacy audit entries may not have a tenant ID. Do not guess one.
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  organization_id uuid references public.organizations(id),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text,
  entity_id text,
  source_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(source_payload) = 'object'),
  created_at timestamptz not null default now()
);
create index audit_logs_organization_id_idx on public.audit_logs(organization_id);

create function private.is_platform_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'ativo' and p.is_platform_admin)
$$;
create function private.can_read_billing(target uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'ativo'
      and (p.is_platform_admin or (p.organization_id = target and p.app_role = 'diretor')))
$$;
revoke all on function private.is_platform_admin() from public;
revoke all on function private.can_read_billing(uuid) from public;
grant execute on function private.is_platform_admin() to authenticated;
grant execute on function private.can_read_billing(uuid) to authenticated;

alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.audit_logs enable row level security;
revoke all on public.plans, public.subscriptions, public.audit_logs from public, anon, authenticated;
-- Active plan information is visible for onboarding, without exposing legacy IDs.
grant select (id, name, description, status, color, display_order, monthly_price, annual_price, trial_days, features, created_at)
  on public.plans to anon, authenticated;
grant select on public.subscriptions, public.audit_logs to authenticated;
create policy plans_public_read on public.plans for select to anon, authenticated using (status = 'ativo');
create policy plans_admin_read on public.plans for select to authenticated using (private.is_platform_admin());
create policy subscriptions_read on public.subscriptions for select to authenticated using (private.can_read_billing(organization_id));
create policy audit_logs_read on public.audit_logs for select to authenticated using (private.is_platform_admin());
