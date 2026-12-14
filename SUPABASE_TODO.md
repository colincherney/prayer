# Supabase TODO (from the overnight loop)

Nothing here has been run. Every experiment works today on the phone alone (AsyncStorage or stand-in data behind a
small service interface). This file lists what each would need on the backend to go live. All of it stays anonymous:
no table below stores a name, an email, or anything that points to a person beyond the auth uid used by RLS.

---

## Candle wall (flag `candleWall`)

Service interface: `src/experiments/candles/service.ts` (`CandleService`: `list`, `light`, `prayAt`). Swap
`localCandles` for a Supabase version.

```sql
create table public.candles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade, -- never selected by clients other than the owner
  intent text not null check (intent in ('for healing','for a family','in thanksgiving','for someone grieving',
                                         'for peace','for guidance','for a friend','for the world')),
  lit_at timestamptz not null default now(),
  prayers int not null default 0
);
create index candles_lit_at on public.candles (lit_at desc);

create table public.candle_prayers (
  candle_id uuid references public.candles(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (candle_id, user_id)
);

alter table public.candles enable row level security;
alter table public.candle_prayers enable row level security;

-- Anyone signed in (guests too) can read burning candles, but only through a view that leaves out user_id:
create view public.candles_public with (security_invoker = false) as
  select id, intent, lit_at, prayers, (user_id = auth.uid()) as mine
  from public.candles where lit_at > now() - interval '24 hours';

create policy "own candles insert" on public.candles for insert with check (user_id = auth.uid());
create policy "own candle prayers" on public.candle_prayers for insert with check (user_id = auth.uid());
```

- RPC `light_candle(intent text)`: inserts, refuses if the caller already has 3 burning (`MAX_MINE`).
- RPC `pray_at_candle(candle_id uuid)`: inserts into `candle_prayers` (on conflict do nothing) and bumps `prayers`.
- The private note is deliberately **not** sent to the server. It stays on the phone.
- Optional cron: delete rows older than 48 hours.
