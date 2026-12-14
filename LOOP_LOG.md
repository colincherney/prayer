# Overnight loop log (branch `24-loop`)

## Questions for Steve

1. **SDK version.** The brief says SDK 54, but the repo is on SDK 58 (package.json, and my notes say Expo Go needs 58).
   I built against what's installed and kept code version-agnostic. Nothing new needs a native build.
2. **Fable at 11 pm.** I can't change my own model mid-session; only you can (`/model`). What I did instead: from
   11 pm on, each cycle's build work is handed to a sub-agent running on Fable, and I check and commit its work. If
   you'd rather I just keep going on Opus, nothing breaks; say so.
3. **Hidden Labs entry.** Long-press the "Saint Central" title on the Me tab. Pick a different secret spot if you like.
4. **Font.** Experiments load Playfair Display (500/600/700) themselves, whatever font the rest of the app is using
   this season. The existing screens are untouched (they still swap Inter / Playfair by event).
5. **Tests that were already failing.** Before I changed anything, 13 of 113 tests in `tests/` already failed
   (prayer-feed 31-32, widget/tour 47-57). I left them alone and check every cycle that the count doesn't go up.
6. **Candle wall, everyone else's candles.** Until the table exists, the other candles are stand-ins drawn from the
   clock (about 18 at a time, stable as time passes), so the wall isn't empty. Should the live version show
   only real candles, even if it's sparse at first?

## How to see things

Me tab → long-press **Saint Central** → Labs. Every experiment opens from there. The switch on each card also turns
on its entry point in the real app.

Checks each cycle: `npx tsc --noEmit` (0 errors in `src/`), `npx eslint` on touched files, `node --test tests/*.cjs`
(stays at the 13 failures that were already there), and `npx expo export --platform ios` once in a while to prove it bundles.

---

## Cycle 1: Candle wall

- **What it does:** A dark chapel with a tall moonlit window and a three-tier iron votive stand. Every candle burns
  down over 24 hours (the wax really gets shorter) with its own flicker. Tap one to see what it's for ("for healing",
  "in thanksgiving"…), how long ago it was lit and how many people stopped to pray there; "Stop and pray" makes its
  flame flare. "Light a candle": choose who it's for, add private words if you like (they stay on the phone), then
  **press and hold** to light it; the new flame catches with a spring. Up to 3 of your own at once.
- **Files:** `src/app/labs/candles.tsx`, `src/experiments/candles/service.ts`, plus the Labs groundwork:
  `src/experiments/flags.ts`, `src/experiments/ui.tsx`, `src/experiments/PrayDock.tsx`, `src/app/labs/index.tsx`,
  a long-press in `src/app/(tabs)/me.tsx`, the dock in `src/app/(tabs)/Pray.tsx`.
- **Flag:** `candleWall`. On: a "Candles" button appears under Quests on the Pray tab.
- **See it:** Labs → Candle wall.
- **Commit:** b3e7d71
- **Rating:** keep. It fits the candlelit feel. Needs a look on a real phone for spacing on small screens.
- **Needs from you:** the `candles` table and RPCs in SUPABASE_TODO.md.
