-- Estrutura inicial do banco do app.
-- O app é "local-first": o aparelho guarda tudo e a nuvem é cópia para sincronizar entre aparelhos.
-- Cada coleção vira uma tabela genérica (registro em jsonb + data de atualização em ms) e vence a alteração mais recente.

-- ---------------------------------------------------------------------------
-- Coleções sincronizadas
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['food_logs', 'day_plans', 'favorite_meals', 'weights', 'measurements', 'checkins', 'custom_foods']
  loop
    execute format($f$
      create table if not exists public.%1$I (
        user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
        id text not null,
        data jsonb not null,
        updated_at bigint not null,
        deleted boolean not null default false,
        date text,
        primary key (user_id, id)
      );
      create index if not exists %1$s_updated_idx on public.%1$I (user_id, updated_at);
      alter table public.%1$I enable row level security;
      drop policy if exists "dono le" on public.%1$I;
      drop policy if exists "dono insere" on public.%1$I;
      drop policy if exists "dono altera" on public.%1$I;
      drop policy if exists "dono apaga" on public.%1$I;
      create policy "dono le" on public.%1$I for select to authenticated using ((select auth.uid()) = user_id);
      create policy "dono insere" on public.%1$I for insert to authenticated with check ((select auth.uid()) = user_id);
      create policy "dono altera" on public.%1$I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
      create policy "dono apaga" on public.%1$I for delete to authenticated using ((select auth.uid()) = user_id);
      revoke all on public.%1$I from anon;
      grant select, insert, update, delete on public.%1$I to authenticated;
      grant all on public.%1$I to service_role;
    $f$, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Perfil (metas, preferências, triagem) e estado avulso (despensa, preços, água...)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  data jsonb not null,
  updated_at bigint not null
);
alter table public.profiles enable row level security;
drop policy if exists "dono le" on public.profiles;
drop policy if exists "dono grava" on public.profiles;
drop policy if exists "dono altera" on public.profiles;
drop policy if exists "dono apaga" on public.profiles;
create policy "dono le" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "dono grava" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "dono altera" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "dono apaga" on public.profiles for delete to authenticated using ((select auth.uid()) = id);
revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;

create table if not exists public.user_state (
  id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  data jsonb not null,
  updated_at bigint not null
);
alter table public.user_state enable row level security;
drop policy if exists "dono le" on public.user_state;
drop policy if exists "dono grava" on public.user_state;
drop policy if exists "dono altera" on public.user_state;
drop policy if exists "dono apaga" on public.user_state;
create policy "dono le" on public.user_state for select to authenticated using ((select auth.uid()) = id);
create policy "dono grava" on public.user_state for insert to authenticated with check ((select auth.uid()) = id);
create policy "dono altera" on public.user_state for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "dono apaga" on public.user_state for delete to authenticated using ((select auth.uid()) = id);
revoke all on public.user_state from anon;
grant select, insert, update, delete on public.user_state to authenticated;
grant all on public.user_state to service_role;

-- ---------------------------------------------------------------------------
-- Uso de IA (custo e limites). Só o servidor grava; a pessoa pode ver o próprio uso.
-- ---------------------------------------------------------------------------
create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  fn text not null,
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cache_read_tokens integer not null default 0,
  cache_write_tokens integer not null default 0,
  cost_usd numeric(10, 6) not null default 0,
  refused boolean not null default false,
  fallback boolean not null default false,
  ms integer,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_user_day_idx on public.ai_usage (user_id, created_at);
create index if not exists ai_usage_created_idx on public.ai_usage (created_at);
alter table public.ai_usage enable row level security;
drop policy if exists "dono le" on public.ai_usage;
create policy "dono le" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.ai_usage from anon, authenticated;
grant select on public.ai_usage to authenticated;
grant all on public.ai_usage to service_role;

-- Gasto total desde uma data (usado pelo teto mensal). Só o servidor (service_role) pode chamar.
create or replace function public.ai_spend_since(since timestamptz)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(cost_usd), 0) from public.ai_usage where created_at >= since;
$$;
revoke all on function public.ai_spend_since(timestamptz) from public, anon, authenticated;
grant execute on function public.ai_spend_since(timestamptz) to service_role;
