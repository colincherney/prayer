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

## Prayer island (cycle 29, flag `prayerIsland`)

The island is kept on the phone today (AsyncStorage key `saint.labs.island`, through
`src/experiments/island/service.ts`). Your design says to keep it with the nook, as `user_progress.nook.island`, so it
follows the account to a new phone and the room setup is never touched.

**No new table, column or policy is needed** if `user_progress.nook` is the JSON the nook is already saved in: the
island is one more key inside it.

- Shape to store under `nook.island` (what `readIsland()` in `src/experiments/island/model.ts` accepts):

  ```json
  {
    "scene": "night",
    "tiles": { "0,0": "treeR", "1,1": "candles", "2,3": "bluerug" },
    "trinkets": { "1,4": "firstLightCandle" },
    "sky": ["lights"],
    "pet": { "r": 2, "c": 2 }
  }
  ```

  `tiles` and `trinkets` are keyed by `"row,column"` (0 to 6). Piece ids are the nook's own item ids; `trinkets` holds
  keepsake ids.
- What has to change in the app: `loadIsland()` and `saveIsland()` in the service read and write that key through
  whatever saves the nook today, and `migrateNook()` in `src/components/pets/nookData.ts` has to carry an `island` key
  through untouched (today it would drop a key it doesn't know).
- Worth checking on the server: if anything validates or rewrites `nook` (a trigger, an RPC), it must let `island`
  through.
- Ownership is checked on the phone the same way the nook does it (`user_cosmetics`, read only). Nothing new to grant.

## Morning offering (cycle 38, flag `morningOffering`), optional

Works fully on the phone today (AsyncStorage key `saint.labs.morning`). Only needed if mornings should follow an
account to another phone.

- Table `morning_offerings`: `user_id uuid references auth.users not null`, `day date not null`,
  `intent text check (char_length(intent) <= 60)`, `created_at timestamptz default now()`,
  primary key `(user_id, day)`.
- RLS on. Policies: select, insert and update where `auth.uid() = user_id`. No one else can read a row; the
  line is private and never shown to other people, so it does not go through moderation.
- Client change: `src/app/labs/morning.tsx` reads the month's rows in place of the local list, and upserts on
  "Give the day".

## Island home: requests waiting (cycle 41, optional)

The island marks what is waiting today from state saved on the phone (quests, the morning offering, night prayer,
the bell). "Pray for others" has no mark, because knowing how many requests are waiting means asking the server.
Nothing was added for it. If you want the mark:

- No new table. One read-only RPC, for example `requests_waiting_count()` returning an integer: the number of open
  prayer requests the caller has not prayed for and has not hidden or reported, using the same filters the
  "Pray for others" feed already applies.
- `security invoker`, so the existing row policies on the requests table decide what is counted. No new policy.
- The island would call it once each time the Home tab comes into focus, and show the mark when it is above zero.
  No number is shown, only that someone is waiting.

## Slow reading (cycle 49, flag `slowReading`), optional

Works fully on the phone today (AsyncStorage key `saint.labs.reading`). It reads the passage with the same request
the Bible reader already makes (`fetchBiblePassages`, tables `KJV` and `CPVD`); nothing new is needed for that.
Only needed if the words someone kept should follow an account to another phone.

- Table `reading_kept`: `user_id uuid references auth.users not null`, `day date not null`,
  `ref text not null check (char_length(ref) <= 40)`, `words text not null check (char_length(words) <= 300)`,
  `said text not null default '' check (char_length(said) <= 400)`, `created_at timestamptz default now()`,
  primary key `(user_id, day, ref)`.
- RLS on. Policies: select, insert, update and delete where `auth.uid() = user_id`. Private: never shown to anyone
  else, so it does not go through moderation.
- Client change: `src/app/labs/reading.tsx` reads the newest 200 rows in place of the local list, and upserts on
  "Amen".
