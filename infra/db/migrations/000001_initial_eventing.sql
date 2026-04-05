create table if not exists outbox_messages (
  id uuid primary key,
  aggregate_id uuid not null,
  aggregate_type text not null,
  event_type text not null,
  topic text not null,
  payload jsonb not null,
  correlation_id uuid not null,
  causation_id uuid null,
  status text not null,
  retry_count integer not null default 0,
  occurred_at timestamptz not null,
  published_at timestamptz null,
  created_at timestamptz not null default now()
);

create table if not exists inbox_messages (
  message_id uuid primary key,
  consumer_name text not null,
  received_at timestamptz not null default now(),
  payload jsonb not null
);

create table if not exists idempotency_records (
  idempotency_key text primary key,
  consumer_name text not null,
  processed_at timestamptz not null default now()
);
