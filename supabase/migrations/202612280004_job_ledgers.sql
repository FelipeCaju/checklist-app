-- Private ledgers are building blocks, not running jobs or webhook handlers.
-- A future handler must verify the signature and atomically apply database
-- changes with the processed marker; merely inserting an event is not enough.
create table private.stripe_events (
  event_id text primary key,
  event_type text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

-- A unique intent prevents duplicate scheduling, but email delivery is not
-- exactly-once unless the provider supports an idempotency key and retries are
-- reconciled with the provider. No sending or scheduling is enabled here.
create table private.reminder_intents (
  id uuid primary key default gen_random_uuid(),
  execution_id uuid not null references public.executions(id),
  reminder_type text not null check (reminder_type in ('1h', '30m')),
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed')),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (execution_id, reminder_type)
);
revoke all on private.stripe_events, private.reminder_intents from public, anon, authenticated;
