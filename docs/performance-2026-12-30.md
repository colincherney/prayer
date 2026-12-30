# Battery and speed work, 30 December 2026

**These are browser numbers from a small shared Linux machine. They are not iPhone battery numbers.** Nothing here was
run on an iPhone. The list at the end says what to check on one.

## What changed

1. **Nothing moves when nobody can see it.** Every endless animation asks one question first
   (`useMotionEnabled` in `src/components/pets/anim.ts`): is this screen showing, is the app on screen, is Reduce
   Motion off, is nothing full screen covering it? Tabs already did most of this. It now also covers the app being put
   away, the candle in Pray for others when it isn't lit, Pray Right Now, the peeking pet, and the Labs screens.
2. **Drawings are no longer repainted to move one part.** A phone paints an `<Svg>` as one picture, so one falling leaf
   used to repaint the whole wallpaper 30 times a second. `LayeredSvg` cuts a drawing into still pictures and moving
   ones. Each is painted once, then only slid, turned or faded. Used by the pets, the nook and its decor, keepsakes,
   and the Halloween, Thanksgiving, Christmas and 2027 monthly wallpapers.
3. **Drifting things share one clock** (snow, dust, leaves, scripture lines), at most 60 moves a second. Before, each
   piece ran its own animation at the screen's speed, 120 a second on newer iPhones.
4. **Fewer downloads when hopping between tabs.** Counts loaded less than a minute ago are not loaded again unless this
   phone has saved something since (`src/lib/freshness.ts`).
5. **Smaller things.** The music player no longer reports its position twice a second. The login timer stops while the
   app is away. A long journal is drawn 30 entries at a time. Still decor uses a picture its own size instead of one
   the size of the nook.

## Numbers

Milliseconds of processor work per second, sitting still for 30 seconds, average of three alternating runs of the old
and new builds. Low is good.

| Screen | Painting drawings, before | after | App scripts, before | after | Page total, before | after | Screen assembly in software, before | after |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Home, Halloween wallpaper | 67.5 | 0 | 82.8 | 49.2 | 244 | 212 | 78 | 184 |
| Home, Long Winter wallpaper | 7.8 | 0 | 40.6 | 32.0 | 166 | 163 | 125 | 167 |
| Pray | 39.9 | 0 | 43.9 | 28.0 | 178 | 129 | 79 | 173 |
| Me | 22.2 | 0 | 64.7 | 38.3 | 208 | 158 | 135 | 203 |
| Story (game's title page) | 0 | 0 | 8.3 | 7.0 | 73 | 74 | 50 | 49 |
| Every tab opened, then a still screen on top | 0 | 0 | 0 | 0 | 0.2 | 0.2 | 0 | 0.2 |
| App told it was put away | not traced | not traced | 76.5 | 0 | 251 | 4.5 | 82 | 0.5 |

**Read the last two columns before trusting the rest.** Putting the pictures together on screen went UP, and by more
than the page total went down, so in this browser the whole came out higher on Home, Pray and Me (Home 322 to 396, Long Winter Home 292 to 330,
Pray 256 to 301, Me 343 to 361). This machine has no graphics chip, so the processor does that job here. An iPhone has
one, built for exactly this, and the painting that went to zero is the part an iPhone's processor does. That is why this
should be a win on a phone. It is a reason, not a measurement, and only a phone can settle it.

If a phone says otherwise, set `CUT_UP` to `false` in `src/components/pets/LayeredSvg.tsx`: every drawing is whole again
and all the other changes stay.

| | Before | After |
| --- | --- | --- |
| Requests to the server for Pray, Story, Me, Home, Pray in a row | 59 | 23 |
| Script memory after visiting every tab and coming back | 21.7 MB | 21.8 MB |
| Start-up code (web) | 5.85 MB (1.42 MB zipped) | 5.70 MB (1.39 MB zipped) |

Script memory did not change. Picture memory was not measured: a cut-up drawing holds more pictures (most come to
0.3 to 2.7 times the area of the whole drawing, the starry nook 4.2), and still decor should now need far less.

"Put away" was made by telling the page it was hidden. A real iPhone freezes an app soon after it is put away, so expect
that row to matter much less there.

## Does it look the same?

- Home, Pray, Story and Me, with two companions, Reduce Motion on: every pixel identical to the old build.
- 403 pieces of art (every pet and stage, wallpaper, nook scene, decor piece and keepsake), each at two frozen moments:
  the only differences are the soft edge pixels of shapes. At most 96 pixels in a 390 by 844 picture were clearly different.
- Moving tabs were compared by eye. The timing of a loop differs from run to run, so pixels can't be compared there.

The redrawn lying-down pets were merged afterwards and cut up the same way: 24 pets, 3 stages, awake, asleep and
looking up. Only soft edge pixels differ from the uncut drawings. The table above was measured before that merge.

## How it was measured

Both versions were built with `npx expo export --platform web`, served locally, and opened in the same headless Chrome
at 390 by 844 with a made-up session. A local stand-in answered every server request; the real server was never called.
Work was read through the Chrome DevTools Protocol: `SystemInfo.getProcessInfo` for totals, `Performance.getMetrics`
for scripts and memory, and a six-second trace for painting (`RasterTask`). In both versions every moving view was given
its own layer, as iPhones do. Other work was running on the machine, so small differences mean nothing.
The three runs were followed by a one-line fix to layer keys; one more run of the final build gave similar figures.

`LAYERS=1 node --test tests/layered-svg.test.cjs` prints how each drawing is cut.

## Found and left alone

- The monthly companions' last stage, and the pilgrim guide on Quests, are still repainted whole. The first has a
  fading mask over moving parts, and cutting it would change its soft edge.
- The story game's own animations while it is on screen.
- Low Power Mode can't be read without adding a package (`expo-battery`).
- Every screen's code is loaded when the app starts on a phone. Loading it later needs a build setting and testing on
  a phone.
- Music is on by default, and playing sound uses battery the whole time the app is open.

## For Steve: check on a real iPhone

Use the new build, a full charge, the same brightness and the same Wi-Fi for each version.

1. Leave Home open for 15 minutes on the old version, then on the new one. Compare the battery drop, and
   Settings > Battery for Saint Central. Feel the back of the phone.
2. Do the same on Pray and on Me.
3. Turn Music off and repeat one of them, to see how much is the music.
4. On Pray, watch your companion for a minute. Edges should be sharp. Nothing should flicker, vanish or sit in the
   wrong place. Tap it.
5. Pick a monthly or Halloween wallpaper and watch the falling pieces.
6. In the nook, move decor around, then tap the lantern and the plant.
7. Lock the phone for ten minutes and open the app again. Pets should start moving at once.
8. Pray for someone, then go back to Pray and Me. The XP and the counts should be up to date.
9. Hop between all four tabs quickly. Nothing should stutter or show an empty space.
