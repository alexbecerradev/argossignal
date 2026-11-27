-- Esquema para el pipeline Crypto (n8n + Supabase + Lovable)
-- Ejecutar en Supabase > SQL Editor

create table if not exists events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  url text not null unique,
  title text not null,
  title_en text,
  source text,
  published_at timestamptz,
  assets text[] not null default '{}',
  event_type text,
  sentiment text,
  impact_predicted smallint,
  confidence numeric,
  summary_es text,
  summary_en text,
  price_t0 numeric,
  price_1h numeric,
  price_24h numeric,
  move_1h_pct numeric,
  move_24h_pct numeric
);
create index if not exists events_created_idx on events (created_at desc);
create index if not exists events_type_idx on events (event_type);

create table if not exists calendar_events (
  id bigint generated always as identity primary key,
  title text not null,
  title_en text,
  asset text,
  category text,
  scheduled_at timestamptz not null,
  impact smallint,
  source_url text,
  unique (title, scheduled_at)
);
create index if not exists calendar_sched_idx on calendar_events (scheduled_at);

-- Columnas opcionales en inglés. Si no existen, la app muestra el contenido en español.
alter table events add column if not exists title_en text;
alter table events add column if not exists summary_en text;
alter table calendar_events add column if not exists title_en text;

create table if not exists market_snapshots (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  fear_greed numeric,
  btc_dominance numeric,
  funding_btc numeric,
  oi_btc numeric
);
create index if not exists snapshots_ts_idx on market_snapshots (ts desc);

-- Unidades del snapshot (contrato con el frontend y con n8n):
--   funding_btc  -> PORCENTAJE, no fracción. Binance devuelve lastFundingRate como
--                   fracción (0.0001 = 0.01%), n8n multiplica por 100 antes de insertar.
--   oi_btc       -> USD nocional = openInterest (contratos BTC) * markPrice del premiumIndex.
--                   Si falta markPrice se guarda NULL, nunca 0.
--   btc_dominance-> porcentaje (0-100), tal como lo devuelve CoinGecko.
comment on column market_snapshots.funding_btc is 'Tasa de funding en porcentaje (fraccion de Binance x 100). Ej: 0.01 = 0.01%.';
comment on column market_snapshots.oi_btc is 'Open interest nocional en USD (contratos BTC x markPrice). NULL si no hay markPrice.';
comment on column market_snapshots.btc_dominance is 'Dominancia de BTC en porcentaje (0-100).';

-- Checks de contrato (idempotentes y no destructivos).
-- Se permiten NULL a propósito: el pipeline puede insertar antes de clasificar.
-- Re-ejecutar el script no falla porque `duplicate_object` se ignora.
do $$ begin
  alter table events add constraint events_impact_predicted_check
    check (impact_predicted is null or impact_predicted in (1, 2, 3));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table events add constraint events_event_type_check
    check (
      event_type is null
      or event_type in ('regulation', 'etf', 'hack', 'listing', 'macro', 'upgrade', 'other')
    );
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table events add constraint events_sentiment_check
    check (sentiment is null or sentiment in ('bullish', 'bearish', 'neutral'));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table calendar_events add constraint calendar_events_impact_check
    check (impact is null or impact in (1, 2, 3));
exception when duplicate_object then null;
end $$;

-- Impacto medido por tipo de evento (reemplaza la tabla impact_stats)
create or replace view impact_stats with (security_invoker = true) as
select
  event_type,
  count(*) as sample_size,
  round(avg(abs(move_1h_pct))::numeric, 3)  as avg_abs_move_1h,
  round(avg(abs(move_24h_pct))::numeric, 3) as avg_abs_move_24h,
  round(avg(case
    when sentiment in ('bullish','bearish') and move_24h_pct is not null then
      case when (sentiment = 'bullish' and move_24h_pct > 0)
             or (sentiment = 'bearish' and move_24h_pct < 0) then 1 else 0 end
  end)::numeric, 3) as hit_rate_24h
from events
where move_1h_pct is not null
group by event_type;

-- ¿Los eventos que la IA marcó como impacto 3 realmente movieron más el precio?
create or replace view impact_by_level with (security_invoker = true) as
select
  impact_predicted,
  count(*) as sample_size,
  round(avg(abs(move_1h_pct))::numeric, 3)  as avg_abs_move_1h,
  round(avg(abs(move_24h_pct))::numeric, 3) as avg_abs_move_24h
from events
where move_1h_pct is not null
group by impact_predicted
order by impact_predicted;

-- Seguridad: Lovable lee con la anon key (solo lectura). n8n escribe con la service_role key.
alter table events enable row level security;
alter table calendar_events enable row level security;
alter table market_snapshots enable row level security;

drop policy if exists "lectura publica" on events;
drop policy if exists "lectura publica" on calendar_events;
drop policy if exists "lectura publica" on market_snapshots;
create policy "lectura publica" on events for select using (true);
create policy "lectura publica" on calendar_events for select using (true);
create policy "lectura publica" on market_snapshots for select using (true);

-- Perfiles de usuario (Auth opcional, Phase 2).
-- La fila se crea desde el trigger sobre auth.users; el cliente solo lee/actualiza la propia.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select
  using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update set
    email = excluded.email,
    display_name = coalesce(public.profiles.display_name, excluded.display_name),
    avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
