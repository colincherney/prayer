# Overnight loop log (branch `24-loop`)

## New home and Pray pages to compare (you asked for these at 1 am)

Each one is a switch in Labs. Only one home (and one Pray page) can be on at a time; switching one on switches
the other off. With all of them off the app is exactly as it was.

| Version | What it is | Switch | Cycle |
| --- | --- | --- | --- |
| Island tab | The **Story** tab becomes one long island you scroll down, with a building and a name for everything in the app and every Labs feature. The story is the ship at its foot, and a gold "Play the story" button stays at the bottom of the screen. Works alongside any of the others | `islandTab` | 48 |
| The day | The Home tab as the day you are in: the sky at this hour with your companion on the hill, and under it only what belongs to this part of the day. Morning, midday, evening and night are one tap apart | `hoursHome` | 45 |
| Island home | The Home tab as one island, a building for each part of the app, your companion walking it. Since cycle 47 it is drawn larger than the screen and you drag it about to look around, with a button for the whole island | `islandHome` | 39, 41, 47 |
| Pray shelves | The Pray tab as a scrolling page: companion and level, quests, the four ways of praying, then shelves of pictures for every feature | `prayShelves` | 40 |
| Pray drawer | The Pray tab with the companion kept big, only the four ways of praying under it, and everything else in a drawer you pull up | `prayDrawer` | 42 |

## Questions for Steve

1. **SDK version.** The brief says SDK 54, but the repo is on SDK 58 (package.json, and my notes say Expo Go needs 58).
   I built against what's installed and kept code version-agnostic. Nothing new needs a native build.
2. **Fable at 11 pm.** You switched the model yourself at 11 pm (`/model`), so cycles 1-23 were built on Opus 5.5
   and cycle 24 onward on Fable 5.2, directly, with no sub-agent hand-off. Commits say which model wrote them.
3. **Hidden Labs entry.** Long-press the "Saint Central" title on the Me tab. Pick a different secret spot if you like.
4. **Font.** Experiments load Playfair Display (500/600/700) themselves, whatever font the rest of the app is using
   this season. The existing screens are untouched (they still swap Inter / Playfair by event).
5. **Tests that were already failing.** Before I changed anything, 13 of 113 tests in `tests/` already failed
   (prayer-feed 31-32, widget/tour 47-57). I left them alone and check every cycle that the count doesn't go up.
   Experiments with pure logic get their own test file (`tests/labs-*.test.cjs`), so the total grows; the 13 stay 13.
6. **Candle wall, everyone else's candles.** Until the table exists, the other candles are stand-ins drawn from the
   clock (about 18 at a time, stable as time passes), so the wall isn't empty. Should the live version show
   only real candles, even if it's sparse at first?
7. **Rosary.** Prayer beads include a full Catholic rosary next to a simple strand. If the app should stay
   non-denominational, drop the rosary tab and keep the simple strand.

8. **Prayer island: the calls I made where your design and the app's data didn't line up.** (Cycle 29.)
   - `chapel` and `fountain` are in the design's trays but are not nook pieces. The chapel comes with the island; the
     fountain comes when the island reaches 7 by 7.
   - `rose` is the Rose window in the nook and a bed of roses on the island (the design uses the same id for both), so
     owning the window gives you the roses.
   - The five sky layers the nook is holding back (fireflies, snowfall, mist, petals, shooting stars) are in the
     island's Sky tray, but only for an account that owns them. A dev account sees every piece.
   - The design has eight skies. I added seven so every base nook scene has one (grove, desert with sand, meadow,
     Easter dawn, harvest, cabin, northern lights). The other collection scenes don't show on the island yet.
   - Island size uses your highest companion level, so switching to a new companion never shrinks the island.
   Tell me which of these to change.
   - **Overlap I found after building it:** the Story tab's game (Long Way Home) already has an island decorated
     with the nook's own pieces (`scripts/long-way-home-island.js`), which is where your design went. I missed it
     when I explored, because it lives in the game page and not in the app's screens. So the Labs island is a second,
     native take on the same idea: it opens at once without the game, your real companion walks on it, and earned
     keepsakes stand on pedestals. Its piece art is the design's simple shapes, while the game's island uses the
     nook's real drawings. If the game is the island's home, scrap this one, or keep it as the quick way in from the
     nook. Your call.

9. **Crisis numbers.** The well (cycle 35) always offers "Call 988" and "Text HOME to 741741", the same two the
   share screen shows when the server flags a prayer. Both are United States numbers. If people outside the US
   use the app, tell me what to show them instead; I have not changed the existing screens.
10. **Verses.** Every verse the loop added (bells, night sky, well, Advent, postcards) is King James wording,
    because it is free to use. If the app should use another translation, that is a licence question for you.

11. **Your phone hit an error at 1:03 am, and I have not found it.** About 20 seconds after you first opened the app
    from the QR code it logged "Maximum update depth exceeded" (a screen stuck re-drawing itself) and the app
    loaded again. I could not tell which screen. I have since checked every Labs screen for the usual causes and
    found none, and it has not happened again in the 10 am session. It may be in one of the app's own screens
    rather than the loop's. A listener records the screen if it happens again. If you remember what you tapped
    first that night, tell me.
    *Later (cycle 44):* every Labs screen has now been opened, used and left running in a test that fails on
    exactly this error, including with the app's hooks behaving as badly as they are allowed to. None of them
    does it. That leaves two candidates I cannot test here: one of the app's own screens, or the app reloading
    code while I was saving files (I was editing while your phone was connected). I do not know which.

## Art style (from cycle 27 on)

You told me at about 11:25 pm to use your **Saint Central Pets** designs as the main art reference and **Prayer
Island v2** for more possibilities ("prayer land v2" is how you typed it; Prayer Island v2 is the one that exists).
I read both, drew their SVG to pictures and looked at them. What I took from them, now in `src/experiments/art.tsx`
(a shared palette `NOOK` and pieces: sparkle, moon, stars, ground shadow, grass tuft, twinkle):

- Flat fills, no outlines. Things are built from circles, ellipses and rounded rects.
- Deep navy grounds, cream text, gold light. A soft dark ellipse under anything that stands on the ground.
- Gold halo discs and four-point sparkles for moments of delight. Warm halos round every flame.
- From the island: two-tone faces (lighter left, darker right), strings of lights, small scenes like dioramas.

Cycles 1-26 were drawn before this. They are dark and candlelit already, but they were not drawn from the
references. I'll bring the weakest ones over in the adjustment cycles (the Advent pictures first).

## How to see things

Me tab → long-press **Saint Central** → Labs. Every experiment opens from there. The switch on each card also turns
on its entry point in the real app.

**More menu (18 and 19 Dec, you asked for it).** The Pray tab has a **More** button in the corner under Quests. It
drops down a wheel you scroll; tap a row to open it. Since the evening of 19 Dec it holds seven things: Prayer sets,
Meditation, Slow reading, Candle wall, Gratitude jar, Hide it in your heart, Postcards (see "What you kept and what
you cut" below). The other experiments are still on the Labs page. Where a cycle below says "a button under
Quests on the Pray tab", read "in More" for those seven and "on the Labs page" for the rest. Not yet seen on a phone.
Files: `src/experiments/pray/FeatureWheel.tsx`, `src/experiments/pray/wheel.ts` (what is on it, the order, the few
words under each name), `tests/labs-pray-wheel.test.cjs`; `src/experiments/PrayDock.tsx` is gone.

**Battery and heat (19 Dec).** Every looping pet, trinket and scene animation now reads one shared clock
(`src/components/pets/anim.ts`, mounted as `<MotionClock />` in `src/app/_layout.tsx`). It ticks 30 times a second,
60 inside `SmoothMotion` (the Pray tab pet, the quest scene, the full-screen nook), and stops when nothing is
looping. Before, each loop kept its own time, so a drawing with several loops was redrawn on nearly every frame of
the screen (up to 120 a second on newer iPhones); now a drawing is redrawn once per tick. The rule is tested
(`tests/motion-clock.test.cjs`) but the change has not been seen or measured on a phone. To go further: change
`SMOOTH_TICK_MS` to 30 in anim.ts to put the Pray tab pet on 30 a second too.

**Story island colours (19 Dec).** In the story game, Decorate now starts with a row "Colours": Meadow (as it was),
Desert, Frost, Autumn, Blossom. It changes the island's ground, its cliffs and the sea round it, and is kept in the
game's save. Only the island changes: the chapters keep their own ground. It lives in
`scripts/long-way-home-colours.js`, called from `scripts/build-long-way-home.js`; the game page was rebuilt. Looked at
in a desktop browser (all five, and a save opening in its colour); not yet seen on a phone. The colour row I first
put on the Labs "Prayer island" is gone again. Rebuilding also showed the battery change above had broken the game's
build script (it could not load the new clock); `scripts/nook-island-art.js` has a stand-in for it now.

**Verse bank (19 Dec, you asked for it: "i dont want the same post card or the same verse over and over").**
`src/experiments/verses/` holds 580 King James verses (`bank.ts`), 95 breath lines (`breath.ts`) and 102 postcards
(`postcards.ts`). The verse text is not typed by hand: `node scripts/build-verse-bank.js` takes each reference from
the app's own `KJV` table and writes `bank.ts`, and checks every breath line and postcard verse word for word
against the same table. One rule hands everything out (`pick.ts`): a list is walked in a fixed mixed-up order, so
nothing comes a second time until the whole list has gone by. What uses it: Meditation (a new line each day,
"Another line" goes on to the next; 95 lines, was 6), Hide it in your heart (one new verse offered at a time out of
424, with "A different verse", then your "Still learning" and "Kept" lists; was 10 fixed verses), Postcards (102, was
24, and no card twice in 102 days), Slow reading (185 passages, was 48, each checked to exist in both Bibles; since
the evening of 19 Dec each phone walks them in its own order too).
"Lord" is written as the app's Bible writes it, not in capitals. A verse that the King James ends on a comma or
colon, because its sentence runs into the next verse, ends on a full stop here. Tests:
`tests/labs-verse-bank.test.cjs`. Not yet seen on a phone.

**Prayer beads by tradition (19 Dec).** The button at the top of Prayer beads names the tradition and the strand
and opens a list grouped by tradition: Catholic (Rosary, Seven Sorrows, prayers by heart), Orthodox (prayer rope of
33 and of 100, the Trisagion Prayers), Anglican (Anglican beads, six prayers from the 1662 prayer book), Lutheran
(Luther’s morning and evening order), Coptic Orthodox (Kyrie eleison 41 times) and Any tradition (33 beads, one of
13 short lines). 46 texts, each showing where its wording comes from, all in wording free of copyright
(`src/experiments/beads/prayers.ts`, `tests/labs-beads-prayers.test.cjs`). The creed was changed: the old one was
the 2010 Mass translation, which is not free. Left out for the same reason: the Chaplet of Divine Mercy and the
Pearls of Life. The texts were written from memory of the old sources and want one read-through by someone who
prays them. Not yet seen on a phone.

**Prayer beads read aloud (19 Dec).** You chose Chulu and Beth (women), Amir and Rowan (men). All 46 prayers are
recorded in all four voices (184 clips, one take each, ElevenLabs `eleven_v4`, 16,068 credits) and made small: mono
speech at 32 kbps, 9.8 MB for everything, about 50 KB a prayer. On the beads screen there is a **Listen** switch and
the voice's name beside it (tap the name to change voice). With Listen on, each bead's prayer is read as you come to
it; it starts off every time the screen opens. A phone fetches only the prayers it reads, in the one voice chosen,
and keeps them. The voice is heard even with the phone on silent, because it only speaks when Listen is pressed.
Code: `src/experiments/beads/voices.ts`, `speak.ts`, `tests/labs-beads-voice.test.cjs`.
The files are in Supabase (uploaded 19 Dec, once you had signed in): bucket `app-sounds`, `beads/<voice>/<prayer>.m4a`,
all 184 checked at the public address. Copies, with the original recordings, are in
`C:\Users\steve\prayer-master\beads-audio` (outside git). Nobody has listened to the
clips yet. If a prayer's words change, that prayer has to be recorded again in all four voices.
*Since 19 Dec, night:* Chulu and Amir have given way to Danielle and Bjorn, who also read in Spanish. See "Prayer
sets: Danielle and Bjorn, and Spanish" further down.

Checks each cycle: `npx tsc --noEmit` (0 errors in `src/`), `npx eslint` on touched files, `node --test tests/*.cjs`
(stays at the 13 failures that were already there), and `npx expo export --platform ios` once in a while to prove it bundles.

Looking at the art (from cycle 24 on): nothing here can run the app on a phone, so I draw the real SVG components to
PNG files and look at them. The tools are throwaway scripts outside the repo, in the session scratch folder
(`rnsvg.cjs` loads a screen with stand-in React Native modules and collects what its `react-native-svg` elements
draw; `svgprev.py` paints those paths with Pillow). They show shapes, colors and clipping. They do not show layout
of plain Views, gradients (drawn flat), text, or animation, so those are still unchecked until you run it.

---

**What you kept and what you cut (19 Dec, evening).** You went through the More menu yourself.
- **Gone from the app:** Advent calendar, Morning offering, Night prayer. Their screens, switches, pictures and tests
  are deleted. The versions from the earlier cycles are still in git history if you ever want them back. Where
  they stood on the island pages there is now a cypress, a bench and sunflowers. The cycles below that
  describe them (15, 28, 38 and the night prayer cycle) are history now.
- **New names:** Prayer beads is **Prayer sets**. Breath prayer is **Meditation** (you said "mediation or something
  different"; say the word if you want another name: it is one line in `src/experiments/flags.ts`).
- **Left alone:** Gratitude jar is still on the menu, because you did not mention it.

**Prayer sets, redrawn (19 Dec).** The beads are flat cartoon beads in the style of your Saint Central Pets page, a
different look for each tradition (olive wood and gold, wool knots with a red bead, sea green, rose, deep red, sage).
The box with the prayer's words is now a card you pull up: drag it, flick it or tap its handle and it rises to just
under the top bar; pull down or press Back to lower it. Your companion sits on the card's top edge and hops at each
large bead and at the Amen. Files: `src/app/labs/beads.tsx`, `src/experiments/beads/art.tsx`. Not yet seen on a phone:
the pull, the flick and where the pet sits all want a look.

**Candle wall: a candle of the day, and a shuffle (19 Dec).** Each day has one candle of its own, built from a wax
colour (8), a shape (5: taper, pillar, votive glass, honeycomb, floating), a holder (4 metals) and a small mark on a
seal (6): 960 candles, so none comes round again for two years and seven months, and tomorrow's never has today's
wax or shape. Each has a name (today's is "Rose taper in a brass candlestick, with a fish"). It stands unlit in the
middle of the stand under a small star; tap it and "Light today's candle". Lit once, it is kept on the phone and is
yours for good; a missed day's candle is simply not there. The candles take new seats every time the wall opens, and
a **Shuffle** button sends all but today's to new seats in one glide. The flames now read the app's shared clock, so
the wall costs less battery than before. Up to six kept candles are out at once beside today's; Shuffle brings out
others. Your own intention candles take a random seat like the rest now. Files: `src/app/labs/candles.tsx`,
`src/experiments/candles/daily.ts`, `art.tsx`, `service.ts`, `tests/labs-candles-daily.test.cjs`. No server change.
Not yet seen on a phone: the glide, the flicker, and whether the two new lines at the top clear the top shelf on a
small iPhone.

**Postcards you can send (19 Dec).** Postcards has a button "Send a postcard to a friend". It opens a maker: choose
the picture (six), who it is to, your own words (up to 150 letters, or put your companion's words back), who it is
from, or step to another card. "Share it" turns the card into a picture, with a strip under it that says where to
get Saint Central, and hands it to the phone's share sheet with a short message and the link (the App Store page on
iPhone, saintcentral.app on Android). The same maker opens from Me → settings → **Share the app with a postcard**.
Files: `src/experiments/postcards/` (art, draft rules, share, the maker), `src/app/labs/postcards.tsx`,
`src/lib/appLinks.ts`. It needs the next build (two new parts: `react-native-view-shot`, `expo-sharing`); in an
older build the words and link still go out, without the picture. Not yet tried on a phone.

**The verse of the day is on Quests (19 Dec).** Under today's quests there is a card "TODAY'S VERSE": the verse Hide
it in your heart is offering today, three dots for its three rounds, and "Learn it", which opens the game on that
verse. The verse is drawn at random for each phone and does not come back until every other verse has been offered.
It gives no XP: quests are counted by the server, and I did not change that. Hide it in your heart has a row back to
Quests. Files: `src/experiments/verses/today.ts`, `QuestVerse.tsx`, `src/app/quests.tsx`, `src/app/labs/verses.tsx`.

**Rate the app (19 Dec).** Nothing is needed in App Store Connect. The app now asks through Apple's own review box
(`expo-store-review`), the one that says "Enjoying Saint Central?" with five stars. Apple does not allow an app to
show a review pop-up of its own. It is asked for at a good moment only: after praying for someone's request, when
the day's quests are all done, a prayer set is finished or a verse is kept. Since you asked for it to come up more
often (19 Dec, late), it asks from the second good moment on, from the day after the first, and again every 30 days
(it was three moments over three days, once per version, 120 days apart). Apple itself shows the box at most three
times a year for one person and ignores the extra asks, so this is as often as it can be made to appear. The three
numbers are at the top of `src/lib/reviewRules.ts`. You cannot see it
while testing: Apple never shows it in TestFlight, and in Expo Go it would be about Expo Go, so it is skipped there. There is
also Me → settings → **Rate Saint Central** (iPhone only), which opens the App Store's write-a-review page. Files:
`src/lib/review.ts`, `reviewRules.ts`, `appLinks.ts`. Needs the next build.

**Checked by AI, once, before the build (19 Dec).** You asked for the app's built-in Haiku bot to make sure the
verses and postcards make sense and do not repeat. The app has no such bot: its only AI is the OpenAI check that
screens prayer requests on the server. So the check was done here instead: Haiku read all 606 verses, the 102
postcards and the 95 breath lines (the cards and lines twice), and a word-for-word rule now refuses two verses that
share most of their words. Taken out or replaced: 27 verses (the same refrain from four psalms, a verse inside a
longer entry, the same saying from two Gospels, fragments, one that ended on a printer's note), about twenty
postcards that told the same story as another or had the wrong picture, and seven breath lines. Nothing calls an AI
while the app runs, so it costs nothing per use and cannot misquote a verse. (Later the same day you asked for
OpenAI to do two things on the server: see the next two notes.)

**Quests written by AI, 30 a day (19 Dec, late). LIVE.** You asked for the OpenAI model the app already uses to
keep adding quests, 30 a day, in the style of the built-in ones, and never anything extreme. The 1,447 built-in
quests stay in the app; the new ones are added beside them.
- *How it runs:* every day at 03:20 UTC the database calls a new server function, `generate-quests`. It shows
  gpt-4o-mini a sample of your own quests and asks for new ones, and saves at most 30 into a new table,
  `quest_additions`. A quest is first handed out two days after it was written, so there is always time to read it.
- *What keeps it tame:* four things, and a quest must get past all of them. (1) The writing instructions. (2) Plain
  rules in code that wording cannot get round: one short sentence; nothing about fasting or going without, money,
  anything hard on the body, health, pressing on other people, strangers, vows, politics or other religions, one
  church's practices, fear or shame, posting online, drink, death; no number over ten. These are stricter than your
  own quests on purpose (they would stop about 7% of the built-in ones). (3) A second reading by the model, which
  must name the rule a quest breaks or say it breaks none. (4) The two days' wait, with a switch on every quest.
- *Scripture quests* are written with the Bible open: the function reads a few short passages from the app's own
  King James table and the model may only use verses it was shown, so the reference is real and what the quest says
  about it is taken from the words. No passage is used by two quests.
- *No repeats:* a new quest that says the same as any built-in or earlier one is dropped.
- *In the app:* the added quests join the four regular pools (never the bonus challenge) and give the usual 10 XP.
  The phone fetches new ones once a day and keeps the newest 1,000, so quests still show with no signal. The
  day's quests no longer change during the day when new ones arrive. Phones on the App Store build never see
  them; nothing changes there.
- *First run:* 30 written on 19 Dec (8 prayer, 8 scripture, 7 service, 7 daily), going out from 22 Dec. I switched
  one off by hand (number 22: it described its passage loosely; that run was before the "Bible open" change).
- *To look at them, pull one, or stop it:* three one-line queries in `supabase/SQL_CHANGES.md` under "AI quests".
- *Cost:* five requests to gpt-4o-mini a day (four to write, one to check), about 10,000 words in and 2,000 out.
  At the prices I found on price trackers (OpenAI's own page would not load) that is well under a cent a day.
- Files: `supabase/functions/generate-quests/index.ts`, `supabase/migrations/20261219_quest_additions.sql`,
  `src/lib/questAdditionRules.ts`, `src/lib/quests.ts`, `src/lib/questPool.ts`, `scripts/build-app-data.js`,
  `tests/quest-additions.test.cjs`. The app side needs the next build; it has not been seen on a phone.

**The AI proof-reader (19 Dec, late). LIVE, and it found nothing.** The same OpenAI model now has a second server
function, `review-content`, that reads the verse bank, the postcards and the breath lines and flags what does not
stand up. It ran on everything: 580 verses (1 flag), 95 breath lines (9 flags), 102 postcards (21 flags). I read
every flag against the content and none was a real fault (it called Acts 17:28's "your own poets" a printer's
note, called two cards "the same place" because both are by the sea, and so on). So nothing was changed, and I
would not lean on this model as a proof-reader: the word-for-word checks in `scripts/build-verse-bank.js` are what
actually keep repeats out. Which verse you get on which day is still plain code on the phone, with no AI. To run it
again after adding content: `node scripts/build-app-data.js`, upload the three `review-*.json` files to the
`app-data` bucket, and run the query in `SQL_CHANGES.md`.

**More menu, prayer card, beads, haptics and music (19 Dec, late).**
- *More menu on Pray:* the gap above "Prayer sets" is gone. It is a plain list that starts at the first row and
  only scrolls when the rows do not fit.
- *Prayer sets, the card:* drag the prayer card to any height and it stays there; it is remembered next time. Near
  the top or bottom it snaps home. The beads move up as the card rises, so the bead you are on stays in view.
  Tapping the handle goes between down and the height you last left it at.
- *Prayer sets, the beads:* the strand now rests on the bead nearest where you let go (plus a little carry from a
  flick), instead of pulling back to where it was.
- *Haptics:* a new **Haptics** switch on the Me tab, under Music. Off stops every tap and buzz in the app; sounds
  are separate.
- *Music:* Prayer sets, Meditation and Slow reading each have a small music button that turns the background music
  off for that screen only, and remembers it.
- None of this has been felt or heard on a phone yet.

**Read through before the build (19 Dec, night).** Three independent readers went over everything in the "game and
new features" commit, and the faults they found are fixed, each with a test:
- *Prayer sets broke at the first bead.* Pulling the strand down about a thumb's length on the first bead (or "Begin
  again" on a long strand) asked for a bead before the first one; the screen showed the "something went wrong" page
  and switched the feature off. The bead is now always one that exists.
- *Pets and scenes could stand still after the phone had slept (iPhone).* The shared animation clock compared two
  clocks, and on an iPhone one of them stops while the phone sleeps. After a night asleep, anything that started
  moving would have waited a night's length first. The clock now corrects itself on the next frame.
- *Today's verse on Quests stopped changing* after the second day for someone who never opened the verse game.
- *The day's quests could change after you had seen them:* with the app left open overnight, when another account
  signed in on the same day, or when two screens loaded at the same moment on a slow connection. Quests now read the
  day each time they load, a day's quests belong to one account, and the screens agree on one set.
- *Smaller:* finished quests no longer show as not done when the connection drops; praying through midnight no
  longer sends you back to the first bead; Listen does not start from the wrong bead after changing strand, does not
  restart when you choose a different line, and does not start a voice for every bead a flick passes; a strand still
  moving stops under your finger; a screen with its music off no longer silences a screen opened over it; an older
  build without the review or sharing part is skipped cleanly.

**Version (19 Dec).** `app.json` now says 7.2.0. The App Store has 7.1.0 live, and Apple refuses a build with a
version it already has. Any higher number will do if you want a different one.

**Prayer sets: Danielle and Bjorn, and Spanish (19 Dec, night).** You asked for the two voices from the Saint
Central ads in place of the two non-British ones, and for both of them in Spanish "for our spanish users".
- *Voices:* Danielle replaces Chulu and Bjorn replaces Amir. Beth and Rowan stay. A phone that had Chulu or Amir
  chosen moves to Danielle or Bjorn by itself.
- *Spanish:* the voice list now starts with **English / Español**. In Español the whole Prayer sets screen is in
  Spanish (the prayers, the names of the sets, the buttons) and Danielle and Bjorn read in Spanish. Beth and
  Rowan only read English, so in Español they are not offered: a phone set to Beth hears Danielle and one set to
  Rowan hears Bjorn. A phone whose own language is Spanish starts in Español; the choice is remembered. The voice
  button shows the language beside the name ("Danielle · ES"). The rest of the app is still English only.
- *Recordings:* 184 new clips (46 prayers, 2 voices, 2 languages), the recipe you picked ("B": `eleven_v4`,
  stability 0.5, similarity 0.75), one take each. Bjorn has the cleanup from the ads; Danielle only a 70 Hz
  high-pass. Every clip is brought to the same loudness. They are in the bucket `app-sounds` (`beads/danielle`,
  `bjorn`, `danielle-es`, `bjorn-es`), all 184 compared byte for byte with the copies here.
- *What "sounds perfect" was checked against:* I cannot hear, so I measured. Every clip is within half a decibel
  of the same loudness (Beth and Rowan vary by five); nothing clips; every clip starts within 80 ms and ends on a
  clean tail; the English pace is within 8 % of Beth and Rowan. A speech-to-text pass over all four voices found
  every word of every prayer in both languages, with one exception: Danielle's English Luther's Morning Prayer
  said "has" for "hast". That one clip was recorded again and the new take checked. The pass also showed nothing
  stray (no extra words, no noises). Separately, the ad cleanup was shaving the first consonant off Bjorn's clips
  (openings were 8 dB down on average, the "K" of Kyrie among them); its noise gate now opens 45 ms early and
  the openings are back at the recorded level.
- *Left as they are:* a few of Bjorn's very quiet lead-in sounds are still about 10 dB softer than recorded
  (`heavenlyKing` in English; `inTheName` and `lutherEvening` in Spanish), the last "s" of his English
  `trisagion` is shortened from about half a second to a third, and his `beStill` dips briefly after the last
  vowel. The speech-to-text pass was run before the last two fixes (the early gate and a longer lead-in), which
  only give sound back at the edges, so it was not paid for twice.
- *Cost:* 16,158 credits for the recordings, 347 for the retake and its check, and 15,263 for the speech-to-text
  pass. That last one is on me: the tool's own estimate said about 200 credits a file, the real price was about
  3,800, and I had started all four before the first bill came back. About 18,500 of 90,000 credits are left.
- *Not checked:* nobody has listened. A page with all 184 clips and their words:
  `C:\Users\steve\prayer-master\beads-audio\listen-final.html`. The Spanish wording of the prayers and of the
  screen was written by me from memory and wants a read by a Spanish speaker. Reading the phone's language has
  not been tried on a phone, and neither has the screen in Spanish (long Spanish names may want room).
- *Code:* `src/experiments/beads/voices.ts`, `lang.ts`, `spanish.ts`, `speak.ts`, `src/app/labs/beads.tsx`;
  tests `tests/labs-beads-voice.test.cjs`, `labs-beads-spanish.test.cjs`. 351 tests, the same 13 failing as
  before the loop; type checker clean; the iPhone bundle builds.

## Cycle 51: Island tab opens faster (adjustment to cycle 48)

- **Why:** the island tab has never been on a phone, and after the Pilgrim's map crash I wanted to take away
  the most likely reason for it to feel slow. I counted what it asks the phone to draw: 1,809 separate shapes,
  1,147 of them ground (each of the 262 tiles was up to five shapes, each stepping stone four pebbles).
- **What changed:** everything of one colour in a piece of ground is now one shape. The ground is 98 shapes and
  the whole island 760. The shapes of each piece are worked out once and kept, and the ground is no longer
  redrawn every time you tap a place or scroll into another district.
- **Does it look the same:** yes. I drew the ground before and after and compared them pixel by pixel: no pixel
  moved by more than a faint shade (the waves now come in three strengths, where each had its own).
- **What I cannot tell you:** how long the tab takes to open on your phone, before or after. I have no phone to
  time it on. This removes work; it is not a measurement.
- **Files:** `src/experiments/world/art.tsx`, `world/IslandWorld.tsx`, `tests/labs-world.test.cjs` (a test that
  keeps each piece of ground under 70 shapes).
- **Flag:** `islandTab` (same switch)
- **Checked:** type checker and linter clean; 259 tests, the same 13 failing as before the loop; full iOS bundle
  built.
- **Commit:** c819241
- **Rating:** keep.
- **Needs from you:** when you try the island tab, tell me if it is slow to appear or stutters when you scroll.
  The older island home (cycle 39) draws its ground the old way; it has 49 tiles, so I left it.

## Cycle 50: Island tab shows what is waiting today (adjustment to cycle 48)

- **Why:** thinking as someone who opens the island every day, a map of 28 names is the same each time. What makes
  a hub worth opening is seeing what there is to do today, and seeing it get done.
- **What changed:**
  - Seven places keep a day: quests, the hill bell, the camp (morning offering by day, night prayer after dark),
    the gratitude jar, Advent, slow reading and the postcards. Each has **a gold mark beside its name while it
    waits** (the quests show how many are left) and **a small gold tick once it is done**.
  - Tap one and its card says which: "Door 14 is waiting.", "One star folded today.", "Read today. Carry your
    line with you."
  - **A district's name across the top has a gold dot under it** while anything in it is waiting, so you can see
    from the hill that something is waiting down at the shore.
  - **Your companion stands beside the first thing waiting** in the district you are looking at, and walks to
    the next district's as you scroll.
- **Calls I made:**
  - The day begins at four in the morning (as it already does at the camp), so nothing new "waits" at 1 am.
  - The jar waits from midday, because gratitude looks back on a day. Advent only from 1 to 25 December.
  - No count in the header and no "3 of 7" bar. I considered one and left it out: it would read like a to-do
    list, which is the wrong feeling for prayer. Marks that quietly go from dot to tick seemed right.
  - "Advent calendar" is written "Advent" on the island, so its name has room for the mark.
- **Files:** new `src/experiments/world/today.ts`; changed `world/IslandWorld.tsx`, `world/map.ts`,
  `tests/labs-world.test.cjs` (4 new tests, 20 in all).
- **Flag:** `islandTab` (same switch)
- **How to see it:** Labs, "Island tab". Fold a star in the gratitude jar or read today's passage, come back,
  and the mark by its name is a tick.
- **Checked:** type checker and linter clean; 258 tests, the same 13 failing as before the loop; full iOS bundle
  built. Tests open the page with nothing done, everything done and broken saved data, and check what each place
  says. I drew the village and the garden at one in the afternoon and looked at the marks.
  **Not seen on a phone.**
- **Commit:** e013e5e
- **Rating:** keep (with the island tab).
- **Needs from you:** nothing. If the marks feel like nagging, say so and I will make them fainter or drop them.

## Cycle 49: Slow reading (new feature)

- **What it is:** one short Bible passage a day, read the old way (lectio divina) in four steps. It is the first
  Labs feature that is about reading scripture slowly, not about getting through it.
  1. **Read.** The passage, in large type, in the Bible version you chose in the app. "Read it slowly. Then read it
     once more."
  2. **Notice.** The same passage again, cut into lines where you would take a breath. Tap the line that stays
     with you (up to two).
  3. **Answer.** Your line, large, and a box to say something back to God. You can leave it empty and only say it.
  4. **Rest.** A candle in a ring that closes over one minute, with your line under it. The screen stays on. You
     can finish early; nothing makes you wait.
  At the end: "Carry it with you", and your line. The opening page lists the words you have kept, newest first,
  with what you said back.
- **Calls I made:**
  - 48 passages, two to eight verses each, one a day in turn; "Another passage" steps to the next. I picked only
    passages that are numbered the same in the King James and the Catholic version, which is why there is one psalm.
  - The words of scripture are not copied into the app. They come from the app's own Bible, with the same request
    the Bible reader makes. **I could not try the 48 references against the real Bible tables** (I do not touch
    the backend). They are written the way the reader's own rule expects, and a test checks that. If one does not
    load, or there is no connection, the page says so, asks you to open your own Bible and write your line
    yourself, and the four steps still work.
  - Two tapped lines that follow each other are kept as printed ("Abide in me, and I in you."); two from
    different places get "…" between them.
  - What you write stays on the phone. It is never shown to anyone, so there is nothing to moderate.
- **Where it shows up when switched on:** a "Read" button in the row under Quests on the Pray tab; "Quiet places"
  on the Pray shelves; the morning on the day home; and on the island tab, **a reading bench under a leafy arch
  in the garden** (where a plain bench stood), which brings the island to 28 places.
- **Files:** new `src/app/labs/reading.tsx`, `src/experiments/reading/lectio.ts` (passages, lines, what is kept),
  `src/experiments/reading/art.tsx` (the desk and the candle), `tests/labs-reading.test.cjs` (13 tests). Changed:
  `flags.ts`, `labPictures.tsx`, `PrayDock.tsx`, `pray/shelves.ts`, `home/hours.ts`, `world/map.ts`,
  `world/art.tsx`, `tests/helpers/labsHarness.cjs`, `SUPABASE_TODO.md`. None of the app's own screens changed.
- **Flag:** `slowReading`
- **How to see it:** Labs, "Slow reading". Or switch on "Island tab" and find the bench in the garden.
- **Checked:** type checker and linter clean; 254 tests, the same 13 failing as before the loop; full iOS bundle
  built. In tests the page is opened on three phones (one with no connection, one in the Catholic version) and
  pressed all the way through until a reading is saved. I drew the garden with the bench picked and looked at it.
  **Not seen on a phone:** the page itself. I have not looked at the type sizes or the keyboard over the answer
  box on a real screen.
- **Commit:** 11581a4
- **Rating:** keep, once you have read one passage with it and the type feels right.
- **Needs from you:** try a few passages ("Another passage") and tell me if any fails to load. If you would like
  the kept words to follow an account to another phone, the table is in `SUPABASE_TODO.md`.

## Cycle 48: Island tab (the island in the Story tab's slot, with everything on it)

- **Why:** you said "maybe try putting the island where the story icon slot is with all those new features on the
  island just have enough space so it doesnt feel cramped and make the story mode appearnt".
- **What it is:** a new switch. With it on, the Story tab opens on an island instead of the game, and the tab is
  called "Island" with a small island icon. With it off, the Story tab and the tab bar are exactly as they were.
- **What you see:**
  - One long island that you scroll down, as wide as the phone. Four districts joined by causeways: **Chapel
    hill**, the **Village**, the **Garden** and the **Shore**. Their names are across the top; tap one to jump
    there, and the gold line under them follows you as you scroll.
  - 27 places, each with its name written under it, so you can read the island like a map without tapping
    anything. Every part of the app is there (pray right now, pray for others, share, groups, quests, Bible,
    journal, pals, nook, keepsakes) and every Labs feature has its own building. Eleven of the buildings are
    new drawings: the chapel window, the verse slate, the bead stand, the keepsake cabinet, the postcard stand,
    the gratitude jar, the breath pond, the hourglass, the Advent tree, the little island of your own off the
    causeway, and the ship.
  - Tap a place: it hops, its name lights up, your companion walks over, and a card comes up saying what it is.
    Tap the card (or the place again) to go.
  - **The story:** a gold button, "Play the story / The Long Way Home", sits at the bottom of the screen the
    whole time, so the game is one tap away from anywhere on the island. The story is also a place: the ship
    moored at the end of the jetty at the island's foot. While you are in the game, a slim "Island" bar at the
    top brings you back (it steps aside when the game goes full screen; Back does the same on Android).
- **Room:** I checked the spacing with numbers, not by eye. There are 262 tiles of land for 25 buildings (the old
  island home had 49 tiles for 16). Buildings stand three to a band: one on each edge, then one in the middle
  three rows lower, so each has a clear tile and a half around it. A test fails if any building, tree, lamp or
  bench stands on a name or in front of another building, and trees only stand behind the first row of a district.
  Your companion only stands on stones where it covers nothing.
- **Why one-way scrolling:** my first version was wider than the screen and had to be dragged in both
  directions. Thinking as someone holding the phone in one hand, a page that only scrolls down is easier, so I
  redrew the island narrower and longer. It is about three screens tall on an iPhone 14.
- **Calls I made:**
  - The tab keeps no top row of level, streak and quests: the Home tab already has that. The season's event
    still shows as a chip beside the title when one is live.
  - The four switches that only change where a building leads (Pilgrim's map, Lantern lake, Letter share, The
    lane, Curio cabinet) do the same here: the island sends you to whichever version is switched on.
  - The camp is "Morning offering" by day and "Night prayer" after dark. Quests, the bell and the camp show a
    small gold mark beside their name when something is waiting there today.
  - If the island ever fails to draw, the switch turns itself off and the tab is the story again (the safety
    net from cycle 46).
- **Files:** new `src/experiments/world/` (`map.ts` the land, places, path and every size; `art.tsx` the ground
  and the new buildings; `IslandWorld.tsx` the page and the bar over the story; `door.ts` whether the story is
  open), `src/app/labs/world.tsx`, `tests/labs-world.test.cjs` (16 tests), three tab icons
  `assets/images/tabIcons/tab-island*.png`. Changed: `src/experiments/flags.ts`, `labPictures.tsx`,
  `home/art.tsx` (shares its drawing helpers), `home/hours.ts`, `pray/shelves.ts`, `src/app/labs/index.tsx`,
  `tests/helpers/labsHarness.cjs`.
  **Two of the app's own files changed, both only when the switch is on:** `src/app/(tabs)/story.tsx` (the story
  screen takes an optional bar; a small wrapper chooses island or story) and `src/components/app-tabs.tsx` (the
  tab's name and icon).
- **Flag:** `islandTab`. It is not in a group, so it can be on together with any home or Pray layout.
- **How to see it:** Labs, "Island tab" (first under "Start here") opens it as a page. To live with it, switch
  it on and press the third tab.
- **Checked:** type checker and linter clean; 249 tests, the same 13 failing as before the loop; full iOS
  bundle built. The page is opened in a test on three phones (one as Android) with every button pressed. I drew
  it at the top, the village with a place picked, the garden and the shore on an iPhone 14, and three screens on
  the smallest phone, and looked at each. That is how I found your companion standing on top of the candle wall,
  now fixed.
  **Not seen on a phone:** the scrolling itself, the tab's new name and icon appearing when the switch flips, and
  going into the game and back. The game starts again from its last save each time you come back to it from the
  island (the same as when you have been away from the tab for three minutes).
- **Commit:** 0035b0a
- **Rating:** needs work until you have tried it, but this is the layout I would pick so far: it is the only one
  where every feature is visible by name and nothing is behind a "More" button.
- **Needs from you:** does the island belong in this tab, or would you rather have this long island as the Home
  tab? (It is the same page either way; moving it is small.) And is "Island" the right name for the tab?

## Cycle 47: Island home, bigger, and you can look around it (rework of cycle 39)

- **Why:** you said "maybe a prayer island is default with like dragon city kinda layout". The island from cycle
  39 fitted the whole island on the screen, which made every building about the size of a thumbnail and crowded
  them together. This is the same island seen closer.
- **What changed:**
  - The island is drawn about 1.65 times larger, so it is bigger than the screen, and you drag it in any direction
    to look around. Buildings are large enough to read (the chapel is about 150 points tall on an iPhone 14).
  - The sea now runs edge to edge and up behind the greeting, where it fades into the night sky. Whatever you
    drag up there slides behind the greeting instead of over it.
  - It opens with the place the card is pointing at ("Right now") in the middle.
  - Tap a place and the island glides to bring it to the middle, with its name over its roof. Tap again to go.
  - A small round button at the island's foot (a magnifying glass) switches to the whole island on one screen,
    which is the old view, and back. The phone remembers which one you left it in. The very smallest phone
    (320 points wide) opens on the whole island, since its window is too short for the close view to be useful.
  - "More" and the season's event moved from the island's corners to that same row, so they stay put while the
    island moves.
- **How the dragging works:** it is the phone's own scrolling (one scroll view that moves both ways on iOS; one
  inside another on Android, which slides one way at a time). I chose that over a hand-written drag on purpose:
  after the Pilgrim's map crash I did not want new code on the animation thread on the first screen of the app.
  It also means the drag has the momentum and the soft bounce at the edges that the rest of iOS has.
- **Files:** `src/experiments/home/places.ts` (every size on the page is now worked out in one tested function,
  `islandView`, plus `centreOn`), `src/experiments/home/IslandHome.tsx`, `src/experiments/home/HomeHud.tsx`,
  `tests/labs-home-places.test.cjs` (two new tests: on five screen sizes the whole island fits, and close up every
  place can be brought into view with its name clear of the greeting), `tests/labs-render.test.cjs` (the island is
  also run as Android, in both views, with every button pressed), `tests/helpers/labsHarness.cjs`.
- **Flag:** `islandHome` (unchanged).
- **How to see it:** Labs, "Island home". Drag the island. Tap a building. Press the magnifying glass.
- **Checked:** type checker and linter clean; 225 tests, the same 13 failing as before the loop; full iOS bundle
  built. I drew the page close up and whole on 320, 375, 390 and 430 wide screens and looked at each; that is how I
  found the chapel's name hiding under the greeting and the moon sitting in front of the trees, both fixed.
  Not seen on a phone: the drag itself, the glide when you tap, and the two fades.
- **Commit:** cb70895
- **Rating:** needs work until you have dragged it on a phone. If the drag feels right I think this is the
  version of the island to keep.
- **Needs from you:** whether dragging feels good, and whether it should open close up (as now) or on the whole
  island.

## Cycle 46: A broken experiment can no longer take the app down (hardening)

- **Why:** after the Pilgrim's map closed your app, the tests grew a lot, but tests only catch what they think
  of. This is the net under them: if any Labs page fails while it is drawing, the failure stays on that page.
- **What happens now when something breaks:**
  - A new Home or Pray page that fails (The day, the island, Pray shelves, Pray drawer): the tab shows the app's
    own page again at once, and that experiment's switch turns itself off so it stays that way.
  - The folding dock on the Pray tab: it disappears and the Pray page carries on without it.
  - Any screen opened from Labs: you get a plain page that says "This page hit a problem", with the error text,
    "Try again" and "Go back". If that screen's switch was on (so the app's own buttons were leading to it, like
    the letter for sharing a request), the switch turns off and those buttons lead to the app's own screen again.
  - In the Labs list, the experiment that failed shows a line under it with what went wrong. Turning its switch
    back on (or "All on") clears the line and tries again. The note survives closing the app.
- **What it cannot catch:** a crash on the animation thread, which is what the Pilgrim's map was. Nothing in
  JavaScript can catch those; `tests/labs-worklets.test.cjs` is the guard for that kind, and it is why that test
  was tightened in cycle 44.
- **Files:** `src/experiments/safety.tsx` (new: the fallback wrapper and the error page),
  `tests/labs-safety.test.cjs` (new, 6 tests). Touched: `src/experiments/flags.ts` (keeps the note of what failed;
  key `saint.labs.broken` on the phone), `src/experiments/saved.ts`, `src/app/labs/index.tsx`, every file in
  `src/app/labs/` (one line each, the same way the Story tab already protects itself), `tests/helpers/` (the test's
  small React can now run this kind of wrapper), and two existing files, `src/app/(tabs)/index.tsx` and
  `src/app/(tabs)/Pray.tsx` (the wrapper round each Labs page they show).
- **Flag:** none. It is always on, and does nothing until something fails.
- **How to see it:** you should never see it. If you do, the line under the experiment in Labs tells me what broke.
- **Checked:** the tests break a page on purpose and confirm the app's own page appears, the switch goes off, the
  note is saved and shown, and a second try starts clean. One test reads the app's own screens and fails if any of
  them ever shows a Labs page without the wrapper, so a future home page cannot skip it. Type checker and linter
  clean; 222 tests, the same 13 failing as before the loop; full iOS bundle built. Not seen on a phone.
- **Commit:** 1c26673
- **Rating:** keep.
- **Needs from you:** nothing.

## Cycle 45: The day (new home page, version 2)

- **The idea:** the island sorts the app by place. This one sorts it by time. Most of what the loop built
  belongs to an hour (morning offering, the three bells, the gratitude jar, night prayer, the night sky), so the
  page shows only the handful that suit the hour it is, and the rest of the day is one tap away. It is meant to be
  the calm version: four or five rows, not a menu of twenty-five.
- **What you see:**
  - The top two fifths of the page is the sky outside as it is now. Dawn has a low sun and pink bands, midday is
    blue with clouds, dusk has the sun going down behind the far chapel, night has stars and a moon. It is the
    same sky as the window in the morning offering. Your companion stands on the hill, and dozes at night.
  - Over the sky: your level, streak and quests (the same row as the island), a greeting, and the seasonal event
    when one is running.
  - Under it, four small round pictures: Morning, Midday, Evening, Night. The page opens on the one it is now.
    Tap another to look ahead or back; its sky comes with it. A dot marks which one is now, and a part gets a
    small tick when everything in it that can be tracked is done.
  - Then the rows for that part of the day. Anything this phone knows you did today is ticked, with a line that
    says so ("Given this morning.", "Rung at 7:05 am.", "2 stars folded today.", "Door 14 is open.").
  - "Pray right now" and "Pray for others" stay at the foot of the page at every hour.
- **What is in each part** (a Labs feature only shows if its switch is on; in Labs everything shows):
  - Morning: morning offering, the morning bell, today's quests, the Advent door (December 1 to 25 only), Bible,
    verse memory, postcards.
  - Midday: the midday bell, share a request, breath prayer, sit with God, prayer beads, pray with a group.
  - Evening: the evening bell, gratitude jar, candle wall, the well, prayer garden, chapel window, journal.
  - Night: night prayer, the night sky, streak fire, prayer island, Prayer Nook.
- **Calls I made:**
  - With no Labs feature switched on, the page is thin (Morning is quests and Bible; Night is only the Prayer
    Nook). I left it honest rather than showing features whose switches are off. Press "All on" in Labs to see it
    as intended; that also leaves this home page on, since it is the newest.
  - "Pray for others" is a button at the foot, not a row, so it is never more than one tap away.
  - The companion stands left of the middle so the event's button can sit beside it without covering it.
  - The app's Simple display still wins over this page, as it does over the island.
- **Shared pieces:** the island's top row moved into `HomeHud.tsx` so both home pages use the same one. The
  morning window's sky and hills gained three options (start the colour bands lower, leave out the birds, move the
  chapel); the morning offering itself draws exactly as before.
- **Files:** `src/experiments/home/hours.ts` (what goes where, what is done, the page's sizes),
  `src/experiments/home/HoursHome.tsx`, `src/experiments/home/HomeHud.tsx`, `src/app/labs/home-hours.tsx`,
  `tests/labs-home-hours.test.cjs` (10 tests, including "every experiment is in a part of the day or listed as
  elsewhere", so a new feature cannot be forgotten). Touched: `src/experiments/home/IslandHome.tsx`,
  `src/experiments/morning/art.tsx`, `src/experiments/flags.ts`, `src/experiments/labPictures.tsx`,
  `src/experiments/pray/shelves.ts`, `src/app/labs/index.tsx`, `tests/labs-render.test.cjs`, and one existing file,
  `src/app/(tabs)/index.tsx` (three lines: show this page when its switch is on).
- **Flag:** `hoursHome` (group "home": switching it on switches the island off).
- **How to see it:** Labs, "The day" at the top of Start here. To live with it, turn its switch on and go to the
  Home tab.
- **Checked:** type checker and linter clean; 216 tests, the same 13 failing as before the loop; the page is
  opened, pressed and left running by the render tests on four phones and with no connection; a full iOS bundle
  built. I drew the page to a picture at dawn, midday, dusk and night, cream and navy, on 320, 375, 390 and 430
  wide screens and looked at each. Not seen on a phone: real text widths, the companion itself (a stand-in shape
  in my pictures), and the fade between skies.
- **Commit:** 09daa0b
- **Rating:** needs work until you have seen it. I think it is the better of the two home pages for daily use; the
  island is the more charming one.
- **Needs from you:** which of the two home pages is closer, or what to take from each.

## Cycle 44: Every Labs screen is used in a test, not just opened (hardening)

- **What changed:** the test from cycle 43 now behaves like a person. On every Labs screen and the three new tab
  pages it types into every text box (ordinary words, a very long prayer with emoji, and only spaces), presses
  every button up to three times, drags every gesture up and down, runs whatever is meant to happen when an
  animation finishes, and follows what opens next (a sheet, the next step of a prayer). About 1,300 actions on
  each phone.
- **Four phones, three kinds of day:** iPhone SE, 14 and 15 Pro Max, light and dark, with a first day's data,
  with months of use (47 prayers offered, 4 requests of your own, 4 groups, 10 requests from others including a
  very long one and a one-word one, keepsakes half earned), and with no connection at all.
- **Three more situations:**
  - Every switch on the Labs list is flipped, and "All on" / "All off" pressed, while the new Home page, both new
    Pray pages and the dock are open underneath, as they are on a phone.
  - Every app hook hands back brand-new objects each time it is called, the worst it may do, to catch a screen
    that would re-draw for ever.
  - The animation-thread scan (`tests/labs-worklets.test.cjs`) also checks what is handed to `scheduleOnRN`.
- **What it found in the screens:** nothing new. Every failure on the way was in the test's own stand-ins, which
  are now matched to the real router, keep-awake library and keepsake hook. Flows it reaches end to end include:
  lantern lake (read one, pray, tie on a note, report), the village (knock with a code, join an open circle), the
  hill bell rung through to its prayer, night prayer to "Goodnight", the well (write, let go, crisis numbers),
  the letter (write, pick a topic, seal and send), the gratitude jar, verse memory rounds, the curio cabinet.
- **What it still cannot see:** how anything looks or feels; real timing; sound and haptics; the animation thread
  itself (only scanned); a drag that has to land on a particular spot (joining the stars in the night sky is
  dragged, but not star to star); and anything in the app's own screens outside Labs.
- **Files:** `tests/helpers/labsHarness.cjs`, `tests/helpers/tinyReact.cjs`, `tests/labs-render.test.cjs` (now 25
  tests, about 30 seconds), `tests/labs-worklets.test.cjs`. No app code changed.
- **Flag:** none.
- **Commits:** 830dfe4, 1132d50, 9a8b2df
- **Rating:** keep.
- **Needs from you:** open the Pilgrim's map once on your phone. That is the fix I most want confirmed.

## Cycle 43: Every Labs screen is opened in a test (hardening, after "make sure u make everything work")

- **Why:** the Pilgrim's map passed every check I had and still crashed on your phone. I cannot run a phone, so I
  built the closest thing I can run here, and it now runs with the other tests every cycle.
- **What the new tests do** (`tests/labs-render.test.cjs`, 15 tests):
  - **First frame.** Each of the 26 Labs screens, the three new tab pages, the Pray dock and all 25 Labs pictures
    are drawn by the real React on three phones (iPhone SE, 14, 15 Pro Max), light and dark, motion on and off,
    morning, midday and night, with nothing switched on and with everything switched on.
  - **Opened and left running.** Each screen is then opened on a small React of my own that does run effects: it
    lets saved data load, fires every timer twice, and closes the screen.
  - **Leftover data.** The same again with something unexpected saved under every key: text that is not JSON, an
    object of the wrong shape, a list of the wrong things, a number, the word null, an empty string.
  - A screen fails if it throws, never stops re-drawing itself (the "Maximum update depth" error), puts text
    straight inside a View, changes the order of its hooks, or produces a size or an SVG number that is NaN,
    undefined or negative.
- **What it found:** eight places that would not open if the phone held leftover data in an unexpected shape:
  the Advent calendar, the hill bell, the gratitude jar, night prayer, postcards, verse memory, the candle wall
  and the Pray dock. This is not hypothetical for you: several of those experiments changed what they save between
  cycles, and your phone has been running them since the first night. All eight are fixed. Everything that reads
  saved data now goes through `src/experiments/saved.ts`, which never throws and keeps only the expected shape.
- **What it did not find:** any screen that throws on a normal open, any update loop, any bad geometry at the three
  sizes. So the 1:03 am "Maximum update depth" error is still unexplained (question 11).
- **What these tests cannot see:** anything that needs a real phone. Animation on the UI thread (covered separately
  by `tests/labs-worklets.test.cjs`), gestures, sound, haptics, how a screen looks, and anything that only happens
  after you tap something. Tapping is next.
- **Files:** `tests/helpers/labsHarness.cjs` (stand-ins for the phone's libraries, with checks built in),
  `tests/helpers/tinyReact.cjs` (the small React), `tests/labs-render.test.cjs`, `tests/labs-saved.test.cjs`
  (4 tests), `src/experiments/saved.ts`, and the eight screens above.
- **Flag:** none. No screen looks or behaves differently unless its saved data was unreadable.
- **Commit:** 74ef85c
- **Rating:** keep.
- **Needs from you:** nothing.

## Fix: the Pilgrim's map closed the app (you reported it at 10:20 am)

- **What happened:** opening the Pilgrim's map closed the app, twice (your phone's log shows the app going away at
  10:17 and 10:18, with no error message).
- **Cause:** my mistake, from the redraw in cycle 36. Your companion's position on the road is animated, and the
  animation called an ordinary function (`petFeetOffset`). Animations run on a separate thread where that is not
  allowed, and on iOS it closes the app instead of showing an error.
- **Fix:** the offset is worked out once, outside the animation. Commit 9a71afe.
- **Not confirmed on your phone.** You had closed the app before the fix landed. Please open the map once.
- **Everything else:** I checked all 59 Labs files for the same mistake. None of the others have it. I also checked
  for screens that set state in a loop, for text drawn outside a text element, and for components rebuilt on every
  draw, and found none.
- **So it stays fixed:** `tests/labs-worklets.test.cjs` (commit 8b94908) now fails if any Labs screen calls an
  ordinary function from an animated style, an animated prop, a gesture or an animation-finished callback. It runs
  with the other tests every cycle.
- **What this means for the ratings below:** every "keep" in this log was given from a type-check, lint, tests and
  a drawing rendered on the computer. None of them were given from a phone. The Pilgrim's map passed all of those
  and still crashed. Treat a rating as "the design is worth keeping", not as "tested on a device".

## Cycle 42: Pray drawer (new Pray page, version 2)

- **What it does:** The other answer to the Pray page. Cycle 40 lays everything out; this one keeps your companion
  the star and tidies everything else away.
  - Your companion is big in the middle (242 points on an iPhone 14, close to the current page), with its name,
    level, stage and XP bar under it. Quests (with its four dots) and the season's event sit above as two buttons.
  - At the bottom is a drawer. Shut, it shows only the four ways of praying as pictures: Pray right now, Pray for
    others, Share a request, Pray with group.
  - Pull the handle up, or tap "More ways to pray", and the drawer rises over the pet with every other feature in
    a grid, sorted the same way as the shelves: Today, Quiet places, Yours to tend, Close at hand. Tap outside it,
    tap "Close", or pull it down to shut it.
  - On a short phone (iPhone SE) there is no room to stack the pet and its level, so the level goes beside it.
- **Switchable:** `prayDrawer` swaps the Pray tab. Only one Pray layout can be on; switching this on switches the
  shelves off. The current page is untouched.
- **Files:** `src/experiments/pray/PrayDrawer.tsx` (the page), `src/experiments/pray/shelves.ts` (`drawerLayout`,
  the sizes for any screen), `src/experiments/pray/Framed.tsx` (the picture tile, now shared by both layouts),
  `src/app/labs/pray-drawer.tsx` (Labs preview), `src/app/(tabs)/Pray.tsx` (the switch),
  `tests/labs-pray-shelves.test.cjs` (1 more test: the layout fits four phone sizes, shut and open).
- **See it:** Labs, then Pray drawer. Or switch it on and open the Pray tab.
- **Commit:** 80453f6
- **Rating:** needs work, on purpose: version 2 to compare with version 1. Checked as drawings, shut and open, in
  the cream and navy themes, at 320 and 390 wide. Your phone opened the Labs preview at 10:16 with no error, but I
  did not see the screen. The drag on the handle is the part most likely to need tuning on a phone; tapping the
  handle does the same thing if the drag feels wrong.
- **Needs from you:** which Pray page you prefer: the current one, the shelves, or the drawer.

## Cycle 41: Island home, marks for what is waiting today (adjustment to cycle 39)

- **What it does:** The city-builder games you mentioned show a bubble over a building when something is ready.
  The island now does the same, from real state:
  - over the **signpost**, a gold mark with how many of today's four quests are left;
  - over the **tent**, a mark until today's morning offering is given (4 am to 5 pm), or tonight's night prayer is
    said (from 7 pm);
  - over the **bell**, a mark while one of its three hours is open and you have not rung it.
  The marks bob slightly, go away once the thing is done, and come back the next day. The card under the island
  says the same in words ("Today has not been given yet.", "The midday bell is rung.") and no longer suggests
  something you have already done today.
- **Where the state comes from:** what those screens already save on the phone. The island only reads it, and
  reads it again every time you come back to the Home tab. Nothing new is stored.
- **Not marked, on purpose:** "Pray for others" has no mark for requests waiting, because that needs a count from
  the server (see SUPABASE_TODO.md, "Island home: requests waiting").
- **Files:** `src/experiments/home/places.ts` (`statusOf`, and `suggest` now skips what is done),
  `src/experiments/home/IslandHome.tsx` (the marks, reading the saved state),
  `tests/labs-home-places.test.cjs` (2 more tests, 8 in all).
- **Flag:** `islandHome` (same switch as cycle 39).
- **See it:** switch on Island home, plus Morning offering and The hill bell, and open the Home tab.
- **Commit:** 31c755d
- **Rating:** keep, if the island is kept. Checked as a drawing with all three marks showing. Not seen on a phone.
- **Needs from you:** nothing.

## Cycle 40: Pray shelves (new Pray page, version 1)

- **What it does:** Your idea of the Pray page as "a display page of all the features we have". The page scrolls,
  so nothing is squeezed into small buttons. Top to bottom:
  - "How will you pray?", then your companion (tap it and it reacts) beside its name, level, stage and an XP bar.
  - A **Quests** cell with a dot for each of the day's four, and beside it the season's event while one is running
    (The Long Winter, right now).
  - **Pray right now** as one wide night picture with the chapel, since it is the main thing.
  - **Pray for others, Share a request, Pray with group** as three pictures in a row, with the XP each gives.
  - Then shelves you slide sideways, a picture for each feature: **Today** (morning offering, night prayer, streak
    fire, Advent calendar, gratitude jar), **Quiet places** (the well, candle wall, chapel window, Sit with God,
    breath prayer, beads, the bell), **Yours to tend** (prayer island, garden, night sky, verses, postcards) and
    **Close at hand** (Bible, journal, prayer pals, Prayer Nook). After dark, night prayer moves to the front of
    Today.
  - A Labs feature is on its shelf only while its switch is on, and a shelf with nothing on it is left out. With
    every switch off you get the app's own things and nothing else. The Labs preview shows all of it.
  - It follows the app's colour theme. On dark themes the night pictures get a thin edge so they don't vanish.
- **Also in this commit:** the island home (cycle 39) now shows the live event too, bottom right of the island. I
  had left it off, and The Long Winter is running.
- **Switchable:** the current Pray page is untouched. The switch `prayShelves` swaps the Pray tab. "Simple
  display" keeps its own page.
- **Files:** `src/experiments/pray/shelves.ts` (what goes on which shelf), `src/experiments/pray/PrayShelves.tsx`
  (the page), `src/app/labs/pray-shelves.tsx` (Labs preview), `src/experiments/EventChip.tsx` (the live event
  button, shared by both new pages), `src/app/(tabs)/Pray.tsx` (four lines: show the shelves when the switch is
  on), `src/experiments/home/art.tsx` (building pictures can now close in on a small building),
  `tests/labs-pray-shelves.test.cjs` (5 tests; one fails if a new experiment is added without a shelf).
- **See it:** Labs, then Pray shelves (shows everything). Or switch it on and open the Pray tab. "All on" in Labs
  fills every shelf.
- **Commit:** 22fa3f6
- **Rating:** needs work, on purpose: version 1 of something to compare. Checked as drawings in the cream and navy
  themes at 320, 390 and 430 wide, and a full iOS bundle builds. Not seen on a phone. What I would look at first:
  - Your companion is about half the size it is on the current page. If the pet should stay the star, the next
    version keeps it big and puts the shelves in a sheet that slides up over it.
  - With every switch on there are 17 pictures below the fold. If that is too much, the shelves could show only
    the two or three that suit the hour.
- **Needs from you:** which way to push it: more pet, or more features.

## Cycle 39: Island home (new home page, version 1)

- **What it does:** Your idea of a prayer island as the default page, laid out like a small city-builder island.
  The Home tab becomes one 7 by 7 island at night on a dark sea, in the same drawing manner as your Prayer Island
  design. Every part of the app is a building:
  - the **chapel** at the back is Pray right now; the **lantern line** is Pray for others (three lanterns float off
    on the water beside it); the **post box** is Share a request; the **lectern** is the Bible; the **cottages**
    are Groups; the **signpost** at the front is Quests; the **desk** is the Journal; the **pal house** is Prayer
    pals; the **hut with the chimney** is the Prayer Nook.
  - Labs features get a building when their switch is on: the bell, the well, the streak fire, the garden bed,
    the telescope (night sky), the tent (morning offering by day, night prayer after dark) and the candles. With a
    switch off, a tree or flowers grow on that plot. Anything else that is switched on is behind a "More" button.
  - **How it works:** tap a building and it jumps, its name appears over the roof, and the card under the island
    says what it is. Tap the building again, the name, or the card to go there. Tap the grass to put it down.
  - With nothing picked, the card says "Right now" and points at one thing by the hour: the morning offering
    early, night prayer late, quests while any are left, otherwise someone waiting for prayer.
  - Along the top: your level in a ring that fills with XP, your streak, and today's quests. Under the island:
    the two buttons the current home has, Pray right now and Pray for others, so those stay one tap.
  - Your companion walks between the stepping stones every few seconds.
- **Switchable:** the current home is untouched. The switch `islandHome` swaps the Home tab. "Simple display"
  keeps its own page either way.
- **Files:** `src/experiments/home/places.ts` (what stands where, routes, the hour's suggestion),
  `src/experiments/home/art.tsx` (16 new buildings, the land, the sea), `src/experiments/home/IslandHome.tsx`
  (the page), `src/app/labs/home-island.tsx` (Labs preview, with every building standing),
  `src/app/(tabs)/index.tsx` (two lines: show the island when the switch is on),
  `src/experiments/flags.ts` (the switch, and "groups" so two versions of one page can't both be on),
  `tests/labs-home-places.test.cjs` (6 tests).
- **See it:** Labs, then Island home (shows everything). Or switch it on and open the Home tab.
- **Commit:** c0a4144
- **Rating:** needs work, on purpose: it is version 1 of something you said to keep trying. I looked at the island
  and all 16 buildings drawn large, and the whole page on five phone sizes (320 to 430 wide). Not seen on a phone.
  What I would look at first when you try it:
  - Two taps to enter a building (one to see its name). If that feels slow, the fix is small name labels that are
    always showing, at the cost of a busier island.
  - Buildings are about 45 points across on a 390-wide phone. Bigger means fewer of them, or an island you drag.
- **Needs from you:** tell me what you think of this one, so the next versions go the right way.

## Cycle 38: Morning offering (new feature)

- **What it does:** The pair to Night prayer, in the same bedroom at the other end of the day. The shutters are
  closed and your companion is asleep on its cushion. Tap the shutters (or pull them apart) and they fold back, the
  room brightens, light falls across the floor, and at dawn the sun climbs over the hills outside, with the chapel
  from the pilgrim's map a long way off. Your companion wakes and sits up. Then a short offering, one line at a
  time ("Lord, this day is Yours before it is mine."), and one optional line of your own: what today is for. After
  "Give the day" you get a morning verse (18, a new one each day) and a row of suns for the mornings given this
  month.
  - Opened later in the day, the window shows the hour it is (day, dusk or night) and the words change to match.
    The day can be given at any hour.
  - **Night prayer now reads the morning's line back** at its "Notice" step ("This morning you gave the day for
    Mum."), today's line only.
  - While I was in Night prayer I fixed its Psalm 4:8, which was a modern translation's wording; it is King James
    now, like every other verse in the loop.
- **Privacy:** the one line is kept on this phone only, replaced the next time you give a day. Nothing is sent.
- **Files:** `src/app/labs/morning.tsx`, `src/experiments/morning/offering.ts`, `src/experiments/morning/art.tsx`,
  `tests/labs-morning-offering.test.cjs` (4 tests), `src/app/labs/night.tsx` (two small changes), plus the
  flag, dock button and Labs picture.
- **Flag:** `morningOffering`. On: a "Morning" button under Quests on the Pray tab.
- **See it:** Labs, then Morning offering.
- **Commit:** fe9906d
- **Rating:** keep. I looked at the room drawn at dawn (shut, sun rising, given), by day, at dusk and at night, on
  three phone sizes. Not checked on a phone: the shutters turning, the pull gesture and the keyboard.
- **Needs from you:** nothing. If you want the line to follow an account to another phone it needs a small table
  (noted in SUPABASE_TODO.md).

## Cycle 37: Candle wall redrawn flat, and Labs opens on the newest work (adjustment)

- **What changed:**
  - **Candle wall (cycle 1).** It was the oldest drawing in the loop and the one that leaned most on colour blends.
    Each candle is now two flat tones of wax (lit on the left, in shade on the right), its halo is three flat discs
    of light, the chapel window is flat panes in a dark stone frame, and the iron trays are two flat bands. The
    flicker, the flare when you pray at a candle and the embers are unchanged.
  - **Labs "Start here" row.** It still led with work from before you sent the art references. It now leads with
    the well, the night sky, the Advent calendar (December only), the pilgrim's map and the letter, then the
    island, and shows six.
  - **The lane's "still rough" note is gone.** It said long names and many open circles make a very long lane;
    cycle 8 already capped names at two lines and open circles at six with "Walk further". The note was stale.
- **Files:** `src/app/labs/candles.tsx`, `src/app/labs/index.tsx`, `src/experiments/flags.ts`.
- **Flag:** `candleWall` (unchanged).
- **Commit:** a3869c3
- **Rating:** keep. I looked at the wall drawn with 18 candles on a 390 by 844 screen. The candle's own layout is
  built from views, so the picture I checked was drawn to the same numbers by hand, not by the screen itself.
- **Needs from you:** nothing new. Question 6 (stand-in candles until there is a table) still stands.

## Cycle 36: Pilgrim's map redrawn, and rewards get their moment (rework of cycle 16)

- **What changed:**
  - **The map.** It was a parchment with thin brown outlines, the last screen still drawn nothing like your
    references. It is now hill country at night in flat colour: five ranges of hills, trees, a cream road winding
    up from a village with lit windows to a chapel on the top hill. The chapel's windows are dark until all four
    of the day's quests are done, then they light gold with a halo and your companion stands beside it.
  - **Milestones** are round waystones in the quest's colour: a dim ring before you start, a bright ring with a
    small lamp once under way, filled with a check when done. The bonus quest is a star on a stone, off a side
    path, clear of the road (it used to cross the whole map).
  - **Rewards.** A new level or a new keepsake used to be one line of text under the map. Now, a moment after
    your companion walks on, a card opens with the keepsake's own art in a glow ("The Olive Branch Vase is
    yours"), what it was for, and "See it on your shelf". A level with no keepsake shows your companion hopping.
- **Unchanged:** the quests, accepting, swapping, completing and XP are the app's own, as before.
- **Files:** `src/app/labs/pilgrim.tsx` (reworked), `src/experiments/pilgrim/road.ts` (where the road runs),
  `src/experiments/pilgrim/art.tsx` (the scene and markers), `tests/labs-pilgrim-road.test.cjs` (3 tests).
- **Flag:** `pilgrimMap` (unchanged).
- **Commit:** ee696f2
- **Rating:** keep (was "needs work"). I looked at the map drawn at three points in a day. Not checked on a
  phone: the reward card, since I cannot finish a quest from here. It opens only when the server says a level or
  keepsake was earned.
- **Needs from you:** nothing.

## Cycle 35: The well (new feature)

- **What it does:** "Casting all your care upon him; for he careth for you." A stone well stands on the night hill
  with your companion beside it. You write what is weighing on you and press "Make it a stone". The words become
  a stone in your hand (a pebble for a few words, a rock for a long outpouring). You drag it up to the well and
  let go: it falls in, the water rings, the bucket goes down and comes back up glowing, with a verse of comfort.
  Sixteen verses, in order, so none repeats until you have seen them all.
- **Why:** The app has ways to share a prayer and to give thanks. It had nowhere to simply let go of a worry
  without it going anywhere. This is that, and it takes under a minute.
- **Privacy:** what you write is **never saved and never sent**. It is cleared the moment the stone is let go.
  The only thing kept is a number ("7 cares set down here."), on this phone. The screen says so under the button.
- **Care for someone in trouble:** because nothing is sent, the server's check for someone in crisis cannot run
  here. So there is always a quiet link, "Too heavy to carry alone?", which opens the same 988 call and text
  buttons the share screen shows.
- **Without dragging:** "Or tap here and it will go by itself" sends the stone to the well, and a screen reader
  can do the same by double tapping the stone.
- **Files:** `src/app/labs/well.tsx`, `src/experiments/well/cares.ts` (verses and rules),
  `src/experiments/well/art.tsx` (well, bucket, stones), `tests/labs-well-cares.test.cjs` (4 tests), plus the
  flag, a "Well" dock button and a Labs picture.
- **Flag:** `theWell`.
- **How to see it:** Labs, then "The well".
- **Backend:** none, on purpose. I would not move the count to the account either; it is not worth a column.
- **Commit:** 8276ced
- **Rating:** keep. I looked at the well, bucket and stones drawn, and at the whole screen at three stages on a
  large and a small phone. **Not checked on a phone:** the drag, the fall, the rings on the water and the bucket's
  trip down and up, which are all movement.
- **Needs from you:** try the drag. And a decision only you can make: whether 988 is right for everyone who uses
  the app, since it is a United States number (the share screen has the same question).

## Cycle 34: Lantern lake, looking up (adjustment to cycle 10)

- **What changed:** The lake had no history, which the current "Pray for others" has. Now there is a "Look up"
  link under the title. It turns from the water to the sky, where every prayer you have prayed for hangs as a lit
  lantern: the newest lowest and largest, older ones higher and smaller. Scroll up through them; tap one to read
  it again ("You lit this one. 3 others have prayed for it too."). "Back to the water" returns you.
  - It reads the same history the current screen's history button reads (`fetchVigilHistory`), keeping only the
    ones you prayed for. Nothing new is stored and no backend change is needed. It holds your last 60, the same
    limit the current screen has.
  - A lantern you already lit cannot be lit twice here, the same as the current screen.
  - Reported prayers are left out, and reporting one from the sky takes it down.
  - The lanterns themselves are redrawn in flat colours (they were the last of the early art using colour blends),
    on the water and in the sky.
- **Files:** `src/app/labs/lanterns.tsx`, `src/experiments/lanterns/sky.ts` (where each lantern hangs),
  `tests/labs-lantern-sky.test.cjs` (3 tests).
- **Flag:** `lanternLake` (unchanged).
- **Commit:** b568181
- **Rating:** keep. I looked at the sky drawn with 17 lanterns and at the new lanterns lit and unlit at every size.
  Not checked on a phone: the scrolling, and that the sky opens at the bottom (newest) rather than the top.
- **Needs from you:** nothing. The lake's "still rough" note is gone from the Labs list.

## Cycle 33: The letter really folds (rework of cycle 3's Letter to heaven)

- **What changed:** "Seal and send" used to shrink the letter and fade an envelope in. Now it is a small piece of
  paper craft, about three and a half seconds:
  1. the sheet lifts from where you wrote it to the middle of the screen,
  2. its bottom third folds up, then its top third folds down over it (you see the blank back of the paper),
  3. an envelope arrives with its flap open, and the folded letter slides down into it,
  4. the flap closes over it and the wax seal lands on the point of the flap,
  5. it rises away, as before, with your companion watching from the bottom of the screen.
- **Also fixed while in there:**
  - It now plays in the middle of the screen for a letter of any length. Before, a long letter sealed somewhere off
    the top of the scroll.
  - If the prayer is refused (the name check, or no connection) the folding stops there and then and your letter is
    back as you wrote it. Before, you watched the whole thing seal and then got the error.
  - The envelope is drawn in flat fills like the rest of the new art, in pieces so the letter can go between its
    back and its front.
- **Files:** `src/app/labs/letter.tsx` (reworked), `src/experiments/letter/fold.ts` (where things sit and when),
  `src/experiments/letter/art.tsx` (envelope and seal), `tests/labs-letter-fold.test.cjs` (3 tests: the folded
  letter fits the envelope and everything stays on screen, on five screen sizes and six letter lengths).
- **Flag:** `letterShare` (unchanged). What it sends is unchanged too: the same `submit-prayer` call.
- **Commit:** 5c8bc4a
- **Rating:** keep, **but this is the one to look at on a phone first.** I checked the envelope drawings and the
  key frames of the sequence drawn flat, for a short and a long letter. I could not see the folds themselves turn:
  they are real 3D turns of each third, which my preview cannot draw. Two things to watch for: (1) the thirds
  should swing towards you; if they look wrong on Android, say so. (2) at the moment you press send, the box you
  typed in is swapped for a still copy of the letter; if a line of text jumps at that instant, tell me which phone.
- **Needs from you:** send one letter "Just to God" (nothing leaves the phone) and watch it.

## Cycle 32: The night sky (new feature)

- **What it does:** Each night a shape is hidden in the stars over the hill. One star glows; you put your finger on
  it and draw to the next one that glows, and a gold line follows. Or tap them in turn. When the last star is
  joined, every star sparkles, a shooting star crosses, your companion hops, and the shape gets its name and a
  verse (the Dove with Matthew 3:16, the Anchor with Hebrews 6:19, the Ladder with Genesis 28:12, and so on).
  Sixteen shapes, a new one each night, kept in an album along the bottom; tap a found one to see it again. A
  night runs noon to noon, so the shape does not change at midnight while you are looking at it.
- **Why:** It is a thirty-second quiet thing to do at bedtime that ends on Scripture, and a reason to come back
  tomorrow that is not a streak. Nothing is lost by missing a night; the shapes come round again.
- **Files:** `src/app/labs/sky.tsx`, `src/experiments/sky/stars.ts` (the shapes and rules),
  `tests/labs-sky-stars.test.cjs` (5 tests), plus the flag, a "Stars" dock button and a Labs picture.
- **Flag:** `nightSky`.
- **How to see it:** Labs, then "The night sky". "Labs only: skip to the next night" at the bottom lets you see all
  sixteen without waiting; that link should come out before real use.
- **Backend:** none. The album is saved on this phone (AsyncStorage `saint.labs.sky.album`). To follow an
  account it would be one more small object inside `user_progress`, no new table.
- **Commit:** c42637d
- **Rating:** keep. I looked at all sixteen shapes drawn out (each reads as what it is named; I redrew the dove
  once) and at the screen at five stages. **Not checked on a phone:** the finger-drawing itself, which is the
  whole experience. If stars feel hard to catch, raise `reach` in `sky.tsx`.
- **Needs from you:** try the drag on a phone. The verses are King James wording, like the rest of the loop's
  verses; say if you want another translation.

## Cycle 31: The bell has a voice, and the hourglass stays awake (adjustment to cycles 21 and 27)

- **What changed:** The two things holding those experiments back.
  - **A real bell.** The app's sound set has no bell and I can't use ElevenLabs, so I made one from a bell's own
    overtones (the hum an octave down, the minor third, the fifth, the octave up, each fading at its own pace):
    `node scripts/make-labs-bell.js` writes `assets/sounds/labs-bell.wav` (150 KB, 3.4 seconds). It ships inside
    the app, so there is nothing to download. The hill bell now tolls with it on every pull, and tolls overlap as
    real ones do. Sit with God rings it softly when the glass turns and again when the last grain falls. It
    follows the Me tab's sound-effects switch and the phone's silent switch, like every other sound.
  - **The screen stays on during a sit.** Sit with God now keeps the phone awake while the sand runs, and lets it
    sleep again the moment the sit ends or you leave.
- **New package (the only one this whole loop):** `expo-keep-awake ~58.0.4`, added with `npx expo install`. It was
  already in node_modules and in every Expo build, because the `expo` package itself depends on it, so it works
  in Expo Go and should need no new native build. `package.json` and `package-lock.json` changed by a few lines.
- **Files:** `src/experiments/bells/sound.ts` (new), `scripts/make-labs-bell.js` (new),
  `assets/sounds/labs-bell.wav` (new), `src/app/labs/bells.tsx`, `src/app/labs/hourglass.tsx`,
  `tests/labs-bell-sound.test.cjs` (4 tests), `package.json`, `package-lock.json`.
- **Flags:** `hillBell`, `hourglass` (unchanged).
- **Commit:** 91e6cfe
- **Rating:** keep, but **I have not heard the bell.** I can only measure it: it starts cleanly, never clips, its
  loudest tones are where a bell's are, and it fades smoothly over three seconds. If it sounds wrong to you, a bell
  from ElevenLabs saved over that one file replaces it with no code change. Sit with God moves from "needs work"
  to "keep".
- **Needs from you:** a listen.

## Cycle 30: Labs list reworked (UI rework)

- **What changed:** The Labs list was 19 numbered cards. Now it opens with a **Start here** row: five large pictures
  to open first (Prayer island, The hill bell, Chapel window, the Advent calendar while it is December, Postcards),
  each with a few words on why. Below it, **New ideas** and **Redesigns**, with a line under each heading saying
  what the switch does there. Every experiment has its own small picture, drawn in the style of your pet designs.
  Nine experiments carry a plain **Still rough** line saying what is unfinished (no bell sound, the screen may
  lock, saved on this phone only...), so you know what you're looking at before you open it. The top line counts
  how many are showing in the app.
- **Files:** `src/app/labs/index.tsx`, `src/experiments/labPictures.tsx` (new: 9 new pictures, 10 shared with the
  Advent calendar), `src/experiments/flags.ts` (a `rough` note on experiments), `tests/labs-registry.test.cjs`
  (4 tests: every experiment has a screen and a picture, and every dock button belongs to one).
- **Flag:** none. It is the Labs screen itself.
- **See it:** Me tab → long-press **Saint Central**.
- **Commit:** 3bc7832
- **Rating:** keep. I looked at all 19 pictures drawn large and at list size. The page layout itself I could not
  see.
- **Needs from you:** nothing.

## Cycle 29: Prayer island (your Prayer Island v2 design, built)

- **What it does:** Your design as a real screen. A checkered island floats on a dark sea under the scene's sky.
  Pick a piece from the trays, tap a tile, and it pops up there. Standing pieces (candles, lantern, cross, chapel,
  trees, bench, hay, fire pit, fountain...) take a tile and your real companion walks around them, one tile every
  few seconds, in front of and behind things as it should be. Rugs, mats and flagstones lie on the grass and can be
  walked over. Sky pieces switch on and off over the whole island: string lights and fireflies twinkle, snow and
  petals fall, mist, garland, bunting, a shooting star. Keepsakes you've earned stand on stone pedestals, drawn
  with the app's own keepsake art. The scene sets the sky, the sea and the ground (snow for Advent and Alpine, sand
  for Desert, northern lights, rain on the rainy scene). The island is 5 by 5, then 6 by 6 at companion level 5 and
  7 by 7 at level 10.
- **What it uses from the real app (read only):** nook item ids and what you own (`useOwned`), release dates,
  earned keepsakes (`useTrinkets`), companion levels, and the nook's current scene for a new island's sky. Pieces
  you don't have show dimmed and say so when tapped. Nothing is bought or unlocked here.
- **Small things I added to the design:** tapping a piece with the same piece in hand takes it away; if you place
  something where your pal stands, it steps aside (it only refuses when boxed in); pieces pop up from their base,
  and the island deals itself back to front when the screen opens; "Clear island" asks for a second tap; with a
  screen reader on, every tile is a labelled button. The snow is a little bluer than the design's so cream candles
  show on it.
- **Backend:** none. The island is saved on the phone. `SUPABASE_TODO.md` has the shape for
  `user_progress.nook.island` and the two places in the app that would change.
- **Files:** `src/app/labs/island.tsx`, `src/experiments/island/model.ts` (rules), `art.tsx` (every drawing),
  `service.ts` (storage), `tests/labs-island-model.test.cjs` (7 tests), flags + dock.
- **Flag:** `prayerIsland`. On: an "Island" button under Quests on the Pray tab.
- **See it:** Labs → Prayer island.
- **Commit:** 3649d38
- **Rating:** keep or scrap, your call (see question 8: the Story game already has an island). I drew six islands (a new free account's, the design's full starting
  layout, a full 7 by 7 in snow, desert, aurora, rainy), every tray picture, every scene and the pedestals, and
  looked at them: they match your design. What I could not see: taps landing on the right tile, the companion at
  this small size and its layering with the pieces, and any of the motion. iOS bundle export passed after this
  cycle.
- **Needs from you:** answers to question 8 at the top. If you like it, the next steps are saving it with the nook
  and a way in from the nook itself.

## Cycle 28: Advent pictures redrawn (adjustment to cycle 15's Advent calendar)

- **What changed:** The calendar had 13 gold line icons shared between 25 doors, repeating, and not tied to the
  verses. Now every door has its own picture drawn for that day's verse, in the style of your pet designs: the great
  light over dark hills (Isaiah 9:2), a swaddled child (9:6), a candle in a window for Immanuel, the little town of
  Bethlehem, the winding way, a shoot from a stump, an angel, a lily, a song, Joseph's dream, a heart, the dayspring,
  the decree as a scroll, the donkey, a lantern, a bell, a small brave flame, an open book, a crown, the gates, the
  stable with an empty manger, a sheep, a trumpet, a dove with an olive sprig, and on the 25th the child in the manger
  under the star. The recess behind each door is night blue and the picture fills it. The verse card under the
  calendar now shows the picture beside the date.
- **Files:** `src/experiments/advent/pictures.tsx` (new), `src/app/labs/advent.tsx`.
- **Flag:** `adventCalendar` (unchanged).
- **See it:** Labs → Advent calendar. It is December 13, so doors 1 to 13 open now.
- **Commit:** be3e63c
- **Rating:** keep. I looked at all 25 drawn large and at door size; each one reads. Not checked on a phone.
- **Needs from you:** nothing.

## Cycle 27: The hill bell

- **What it does:** A small gold bell under a wooden roof on a hilltop, for praying three times a day. Pull the rope
  down (it gives, then resists) or tap the bell: it swings, the clapper hangs back, three haptic beats fade out,
  sparkles leap off it and your companion hops. Three tolls, then the hour's verse (a different one each day, five
  per hour, KJV) and a short prayer fade in, and the hour is marked kept. The sky is the hour: a sun rising behind
  the hills in the morning, high at midday, moon and stars in the evening. From midnight to five the bell is quiet
  and your companion sleeps. Under it: today's three hours, and the last seven days as three dots a day.
- **Art:** the first screen drawn from your references. See "Art style" at the top.
- **Backend:** none. Hours kept are saved on the phone (`saint.labs.bells.kept`, five weeks).
- **Files:** `src/app/labs/bells.tsx`, `src/experiments/bells/hours.ts`, `src/experiments/art.tsx` (new shared art
  pieces), `tests/labs-bell-hours.test.cjs` (4 tests), flags + dock.
- **Flag:** `hillBell`. On: a "Bell" button under Quests on the Pray tab.
- **See it:** Labs → The hill bell.
- **Commit:** aee0846
- **Rating:** keep (it has a bell sound since cycle 31). I looked at the scene drawn for all four times of day. Not checked on a phone: the rope drag,
  the swing, and where the bell and rope sit over the frame (they are placed by numbers, not by eye).
- **Needs from you:** a bell sound. The app's sound set has no bell, so it tolls by haptics only. One short bell
  note from ElevenLabs in the `app-sounds` bucket, added to `src/lib/sounds.ts`, would finish it. Reminders at the
  three hours would be a natural next step and need notification work, so I left them out.

## Cycle 26: Art check of earlier screens, and the hourglass sand fixed (adjustment)

- **What I did:** Drew the SVG art from the earlier cycles to pictures and looked at all of it: the six postcard
  scenes, cottages, garden plants, lanterns, envelope and seal, paper stars, the 13 Advent pictures, the fireplace,
  the lamp, the jar, the candle chapel, the night room, the lane sky, the lake, and the hourglass at seven stages.
- **What was wrong:** The hourglass. The fallen sand was a square-shouldered block that stuck out through the curved
  glass, and the sand in the top bulb was a straight-sided triangle that didn't touch the glass.
- **Fix:** The sand is now clipped to the glass outline, and its level comes from a table of how much glass there
  is at each height (`src/experiments/hourglass/sand.ts`). So the top sinks slowly while the bulb is wide and fast
  near the neck, the bottom fills the same way in reverse, and the two always hold the same amount.
- **What else I saw:** Everything else draws as intended. Weakest art: the Advent pictures. There are only 13 for 25
  doors, they repeat, they don't match the day's verse, and the dove, lamb and angel are hard to read. Worth a pass.
- **Files:** `src/app/labs/hourglass.tsx`, `src/experiments/hourglass/sand.ts`, `tests/labs-hourglass-sand.test.cjs` (3 tests).
- **Commit:** 45fade4
- **Rating:** keep. Sit with God still "needs work" for the screen-lock question in cycle 21.

## Cycle 25: The Pray dock folds (UI rework)

- **Why:** With every experiment switched on, the dock under Quests was a column of 12 buttons that ran down over
  the Pray tab. It only looked right with two or three on.
- **What changed:** Up to three switched on: the same small buttons as before. More than that: the dock shows the two
  you opened most recently (kept in a fixed order so they don't jump around) and a "More" button. More opens a sheet,
  "From Labs", with every switched-on experiment as a round icon tile in a three-column grid, and a link to Labs to
  switch things on and off. What you open from the sheet takes one of the two spots next time.
- **Files:** `src/experiments/PrayDock.tsx` (recents kept in AsyncStorage `saint.labs.dock.recent`).
- **Flag:** none of its own; it follows the flags.
- **See it:** Labs → All on, then the Pray tab.
- **Commit:** 69bf343
- **Rating:** keep.
- **Needs from you:** nothing.

## Cycle 24: Chapel window (stained glass)

- **What it does:** A pointed chapel window of 30 pieces of stained glass. Every person you pray for sets one piece.
  The glass is a sunburst around a round medallion: the light closes in from the edges, ring by ring, and the
  medallion with the window's symbol is lit last. Pieces set since your last visit light up one after another when
  you open the screen. The window throws its colors on the floor, where your companion sits. Tap a piece to see the
  day it was set. A finished window shows its verse, joins a row of finished windows (tap one to look at it again),
  and a new window in new colors begins: Dawn (sun), Mercy (heart), Spirit (flame), Star, Cross, Crown, then round
  again. If a window was finished since your last visit, it opens on that one first.
- **Backend:** none new. It reads the prayers you've offered with `fetchOfferedPrayerHistory`, like the streak does.
  Only "pieces seen so far" is kept on the phone.
- **Files:** `src/app/labs/glass.tsx`, `src/experiments/glass/window.ts` (geometry, themes, symbols; pure math),
  `tests/labs-glass-window.test.cjs` (4 tests), flags + dock.
- **Flag:** `stainedGlass`. On: a "Window" button under Quests on the Pray tab.
- **See it:** Labs → Chapel window.
- **Commit:** ee4a58a
- **Rating:** keep. I drew the real SVG paths to a picture and looked at all six windows, the symbols and the floor
  light before committing, so the art is checked; the lighting-up animation and taps are not checked on a phone.
- **Needs from you:** nothing. If you like it, the piece count per window (30) is one number to tune.

## Cycle 23: Streak fire wired to the Me tab (adjustment)

- **What changed:** With `streakFire` on, tapping "N day streak" on the Me tab opens the fireplace on every platform.
  On iOS, the fire screen has a "Keep the fire on your lock screen" link to the existing Live Activity controls, so
  nothing is lost. Flag off: the chip behaves exactly as before.
- **Files:** `src/app/(tabs)/me.tsx`, `src/app/labs/fire.tsx`, `src/experiments/flags.ts`.
- **Commit:** 5e63d3e
- **Rating:** keep.

## Cycle 22: Streak fire (redesign of the streak display)

- **What it does:** The prayer streak as a stone fireplace with a mantel. The fire is built from the streak: one log
  per day up to seven, and the flames grow taller and more numerous (2 to 5 flicker independently). At 0 it's a cold
  hearth with ash. The title reads "7-day fire" or "The hearth is cold", with a plain line on how long it lasts
  ("Still warm from yesterday. Pray for someone today to add a log before midnight."). Your companion sits by it,
  warmed, dozing once the fire is big. Stats: now / longest / days prayed. Below, twelve weeks of embers in a weekday
  grid (today outlined). "Pray for someone" if you haven't today (honors the lantern-lake flag).
- **Backend:** none new. `fetchOfferedPrayerHistory` + `getPrayerStreak`, the same as the streak widget.
- **Files:** `src/app/labs/fire.tsx`, flags + dock.
- **Flag:** `streakFire`. On: a "Fire" button under Quests on the Pray tab.
- **See it:** Labs → Streak fire.
- **Commit:** e5f455c
- **Rating:** keep. The Me tab's streak chip could open this on Android (on iOS it already opens Live Activity controls).
- **Needs from you:** nothing.

## Cycle 21: Sit with God (hourglass)

- **What it does:** Silent prayer with a wooden hourglass, your companion beside it. Pick 2, 5, 10 or 20 minutes and
  "Turn the glass": it flips over and the sand runs for exactly that long. The top surface sinks into a funnel, a
  thin stream falls through the neck, and a mound grows below (all drawn live). Every few minutes a gentle line fades
  in and out ("You don't need words.", "If your mind wanders, gently come back."…). Your companion dozes off. At the
  end, a warm double haptic and "Amen." Total minutes are kept on the phone.
- **Files:** `src/app/labs/hourglass.tsx`, flags + dock.
- **Flag:** `hourglass`. On: a "Sit" button under Quests on the Pray tab.
- **See it:** Labs → Sit with God.
- **Commit:** f1ddccf
- **Rating:** needs work. The screen may lock during a 20-minute sit: `expo-keep-awake` isn't installed, and I didn't add
  a package for this. There's no chime because the app's sound set has no bell.
- **Needs from you:** decide whether to add `expo-keep-awake` (works in Expo Go) and a soft bell sound.

## Cycle 20: Labs sections, Advent any year, more postcards (adjustment)

- **What changed:** Labs now has two sections, "New ideas" and "Redesigns of screens you have" (each experiment has a
  `kind`). The Advent calendar keys off the current year instead of 2026, so it comes back each December with fresh
  doors. Postcards has 24 places instead of 12 (Sychar's well, a vineyard, Cana, Siloam, the lost lamb, the storm
  stilled, the Transfiguration…). One card said "I wrote your name in the sand"; the app never knows a name, so it's
  now "your worries".
- **Files:** `src/experiments/flags.ts`, `src/app/labs/index.tsx`, `src/app/labs/advent.tsx`, `src/app/labs/postcards.tsx`.
- **Commits:** 055c089, 8fd1fd1
- **Rating:** keep.

## Cycle 19: Curio cabinet (redesign of the keepsakes gallery)

- **What it does:** Keepsakes behind glass in a tall dark-wood cabinet with a crown molding and base, three per glass
  shelf. Earned ones come first and stand in a pool of light in their rarity color; the rest are dim shapes. The
  shelves are a virtualized list and nothing on them animates (the old gallery's 90+ loops were a known frame-rate
  problem). Tap one to "take it out": it zooms up into a spotlight, fully animated and tappable (TapTrinket), with
  rarity in plain colored text (no pill), name, how to earn it, and a progress bar, "I did this" for honor
  keepsakes, or a link to quests.
- **Backend:** none new. `useTrinkets()` (same list and claim as `trinkets.tsx`).
- **Files:** `src/app/labs/curio.tsx`, `src/experiments/flags.ts` (`trinketsRoute()`), `src/app/(tabs)/me.tsx`.
- **Flag:** `curioCabinet`. On: tapping the keepsake shelf on the Me tab opens the cabinet.
- **See it:** Labs → Curio cabinet.
- **Commit:** 1d5d8bb
- **Rating:** keep. It should also be lighter on the phone than the current gallery.
- **Needs from you:** nothing.

## Cycle 18: Postcards

- **What it does:** Each day you open it, a postcard drops in through a mail slot (spring and a warm haptic) from
  somewhere your companion "visited": the Sea of Galilee, Bethlehem's fields, the Jordan, the Mount of Olives, the
  wilderness, the road to Emmaus, the still waters, Sinai… (12 places). The front is a painted scene (sea, hills,
  desert, garden, river or starry night) with "Greetings from…" and your actual companion standing in it. Tap and it
  flips over in 3D: "Dear friend," a short note in your pet's voice, "Love, (your pet's name)", a stamp, a verse and a
  postmark with the date. Earlier cards are pinned at slight angles on a corkboard, and they flip too. The card for a
  day comes from the date; only the list of days is saved.
- **Files:** `src/app/labs/postcards.tsx`, flags + dock.
- **Flag:** `postcards`. On: a "Mail" button under Quests on the Pray tab.
- **See it:** Labs → Postcards.
- **Commit:** 309b61c
- **Rating:** keep. A real "come back tomorrow" hook that fits the prayer pals. 12 places repeat quickly; it needs
  ~60 for a season. Could arrive as a push notification later.
- **Needs from you:** nothing.

## Cycle 17: Pilgrim's map, second pass (adjustment)

- **What changed:** A quest's reading is now a link that opens the app's own BiblePassageReader ("Back to the map").
  Finishing a quest makes your companion hop on the road, reloads XP and keepsakes, and the line says "Level N!" or
  "The X is yours", with the warm double haptic, the way the quest book does.
- **Files:** `src/app/labs/pilgrim.tsx`.
- **Commit:** 6d53f11
- **Rating:** keep. The map now covers the daily loop fully; the weekly journey still lives in the quest book.

## Cycle 16: Pilgrim's map (redesign of Quests)

- **What it does:** Quests on a parchment map drawn in brown ink: hills, little trees, a dotted road winding up from
  "the village" to "the chapel" on the hill. Today's four quests are milestones in their category colors (dashed
  outline = not started, solid = under way, filled with a check = done). The bonus quest is a star off on a dashed
  side path. Your companion stands on the road at your last milestone and walks (spring) to the next when you finish
  one; after all four it reaches the chapel and its windows light gold. Tap a milestone: the quest text, XP, readings,
  and "Take this road" → "I walked it", or "Another road" (reroll). A link goes to the full quest book (weekly journey,
  keepsakes, Bible reader).
- **Backend:** none new. `useQuests()`: the same accept, reroll and `complete_quest` as `quests.tsx`, plus a pet XP
  and keepsake reload afterward.
- **Files:** `src/app/labs/pilgrim.tsx`, `src/experiments/flags.ts` (`questsRoute()`), `src/app/(tabs)/Pray.tsx`.
- **Flag:** `pilgrimMap`. On: the Quests badge on the Pray tab opens the map.
- **See it:** Labs → Pilgrim's map.
- **Commit:** f720e78
- **Rating:** needs work at the time. Both fixed since: the reading opens in the Bible reader (cycle 17) and rewards
  get their own card (cycle 36), where the map was also redrawn.
- **Needs from you:** nothing.

## Cycle 15: Advent calendar

- **What it does:** A painted wooden cabinet with snow along the top and 25 colored doors in a 5×5 grid, your
  companion sitting under it. Doors up to today (Dec 13 now) open; later ones shake when tapped. Tap one and it swings
  open on its left hinge in 3D (spring) to a small gold picture in the recess (star, candle, dove, lamb, crown, bell,
  heart, lantern, tree, snowflake, angel, gift; a manger under a star on the 25th). The day's verse appears below.
  The 25 KJV verses walk from Isaiah and Micah through Luke 1 and Matthew 1 to Bethlehem, the shepherds and Luke 2:11
  on Christmas Day. Opened doors swing open again whenever you come back. After the 25th, every door opens.
- **Files:** `src/app/labs/advent.tsx`, flags + dock.
- **Flag:** `adventCalendar`. On: an "Advent" button under Quests on the Pray tab.
- **See it:** Labs → Advent calendar.
- **Commit:** 9511300
- **Rating:** keep. Timely: if you want it in this year's build it would need to ship within days. It's hard-coded
  to 2026; the year should become a variable.
- **Needs from you:** nothing.

## Cycle 14: Polish pass on beads and night prayer (adjustment)

- **What changed:** Prayer beads no longer clicks when it restores today's place on open (only real bead moves click).
  Night prayer fades the companion and lamp out while the keyboard is up, so the writing box never covers them
  awkwardly on small phones.
- **Files:** `src/app/labs/beads.tsx`, `src/app/labs/night.tsx`.
- **Commit:** 7100398
- **Rating:** keep.

## Cycle 13: Prayer garden (redesign of My Prayers)

- **What it does:** A golden-hour garden behind a white picket fence, with your companion at the gate. Each of your
  20 most recent prayers is a plant in a raised bed: a **seed** (no prayers yet), a **sprout** (1+), **leaves** (3+),
  a **bud** (10+, or marked progress), and **in bloom** with a colored flower once marked answered. A setback leans
  it. One firefly hovers over a plant for each encouragement note (up to 4). Header: "N planted, N in bloom, N prayers
  have watered them." Tap a plant to read it, see who prayed (as a count) and the notes left for you, each with
  Report; reported notes disappear. Marking answered or progress still happens in My Prayers (a button goes there).
- **Backend:** none new. Same `fetchPrayerHistory` and `fetchPrayerStats` as `myPrayers.tsx`; ReportSheet for notes.
- **Files:** `src/app/labs/garden.tsx`, flags + dock.
- **Flag:** `prayerGarden`. On: a "Garden" button under Quests on the Pray tab.
- **See it:** Labs → Prayer garden.
- **Commit:** d2680fb
- **Rating:** keep. I'd like to see it on a real account with real prayers. The plant art is simple but readable.
- **Needs from you:** nothing.

## Cycle 12: Hide it in your heart (verse memory game)

- **What it does:** Ten short, well-known verses (KJV: Psalm 23:1, Psalm 46:10, 1 John 4:19, Psalm 119:105, Psalm
  118:24, Philippians 4:13, John 14:27, Proverbs 3:5, Matthew 11:28, John 3:16), each with three progress dots.
  Open one: words are blanked out as underlines, and tiles below hold the missing words plus two decoys from other
  verses. Tap them in order: a right word springs into the blank in the accent color and your companion hops; a wrong
  one shakes with an error haptic. Round 1 blanks a third of the words, round 2 two thirds, round 3 all of them. A round
  with no slips moves the verse forward; after three it's "kept". Saved on the phone.
- **Files:** `src/app/labs/verses.tsx`, flags + dock.
- **Flag:** `verseMemory`. On: a "Verses" button under Quests on the Pray tab.
- **See it:** Labs → Hide it in your heart.
- **Commit:** d6d74ba
- **Rating:** keep. Could count toward the scripture quests later. Uses KJV; the app has a Bible version setting
  (`lib/bibleVersion.ts`) this could follow.
- **Needs from you:** nothing.

## Cycle 11: Lantern lake, notes (adjustment)

- **What changed:** The lantern card has "Tie on a note": a 140-character box ("A few kind words. No names."). The
  button becomes "I prayed. Tie on the note and light it." The note goes through the same moderated
  `submit-reflection` edge function as the vigil's notes. If it's blocked, the lantern stays on the water with
  "Try rewording it", so nothing goes up half-done. The header adds "…, N with a note". The card now moves up for
  the keyboard.
- **Files:** `src/app/labs/lanterns.tsx`.
- **Commit:** d645e07
- **Rating:** keep. This closes the main gap with the vigil (history is still missing).

## Cycle 10: Lantern lake (redesign of Pray for others)

- **What it does:** A night lake under stars and a moon, with the moon's path on the water. Up to ten unlit paper
  lanterns bob on the water in three rows (smaller further back), each one a request from the feed. Tap one and it
  opens in a card showing its category, the request, and how many have prayed. **"I prayed. Light it."** closes the
  card, and that lantern lights orange and drifts up over about five seconds, swaying, to its own spot in the sky,
  where it stays. The header counts "N lanterns lit tonight". When the water is empty, "Set out more lanterns" loads
  the next batch. "Report" opens the existing ReportSheet, and a reported request leaves the lake.
- **Backend:** none new. `fetchPrayerFeedPage`, the same `prayer_interactions` insert (action `prayed`), and the same
  streak, widget and event refreshes as `explore.tsx`. **Turning the flag on means real prayers get counted from it.**
- **Not carried over (yet):** the 140-character encouragement notes and the vigil history live only in the current screen.
- **Files:** `src/app/labs/lanterns.tsx`, `src/experiments/flags.ts` (`othersRoute()`), `src/app/(tabs)/Pray.tsx`.
- **Flag:** `lanternLake`. On: "Pray for others" on the Pray tab opens the lake.
- **See it:** Labs → Lantern lake.
- **Commit:** e745072
- **Rating:** keep / needs work. The feeling is right. It needs notes before it could replace the vigil.
- **Needs from you:** nothing.

## Cycle 9: Night prayer

- **What it does:** A bedtime examen in a dim room: a round window with a crescent moon, floorboards, a lamp casting
  warm light, and your companion lying beside it. A row of small moons shows the nights you've prayed this month.
  Five steps with a progress line at the top: **Be still** (a glowing circle breathes three slow breaths),
  **Give thanks**, **Notice** (close / far from God), **Let go** (type it, tap "Set it down", the words vanish and
  "It's in God's hands tonight" fades in), **Rest** (Psalm 4:8). "Turn off the lamp" fades the room almost to black
  over a couple of seconds, your companion is already asleep by then, and "Goodnight. Amen." fades in. You can also
  tap the lamp itself. The answers are never saved; only the date goes toward the moons.
- **Files:** `src/app/labs/night.tsx`, flags + dock.
- **Flag:** `nightPrayer`. On: a "Night" button under Quests on the Pray tab.
- **See it:** Labs → Night prayer.
- **Commit:** 2e20c28
- **Rating:** keep. Check on a phone that the text panel doesn't cover the pet and lamp when the keyboard is up on
  small screens.
- **Needs from you:** nothing.

## Cycle 8: Lane and Labs tidy-up (adjustment)

- **What changed:** The lane shows 6 open circles, then a "Walk further (N more)" button that adds 6 at a time.
  Labs has an "All on / All off" button top-right that flips every flag that has an in-app entry point.
- **Files:** `src/app/labs/village.tsx`, `src/app/labs/index.tsx`, `src/experiments/flags.ts` (`setAllFlags`).
- **Commit:** 3ab1f88
- **Rating:** keep.

## Cycle 7: The lane (redesign of Groups)

- **What it does:** Groups as a lane at dusk under the stars. Each of your circles is a cottage (roof color picked from
  the group id) with one lit window per person praying (attic window once there are more than four), chimney smoke
  drifting up, and a wooden sign with the group name. A private circle's door has a keyhole. A winding dashed path
  runs down between them. A brass plate at the top takes a code (paste the whole share message and it pulls out the
  code, same as now) and you "Knock". Open circles are dimmer cottages further down; tap one to show "Knock and join".
  "Build a cottage of your own" goes to Create group.
- **Backend:** none new. The same two reads and the same `join_group` RPC as `groups.tsx`, and it shares its cache key.
- **Files:** `src/app/labs/village.tsx`, `src/experiments/flags.ts` (`groupsRoute()`), `src/app/(tabs)/Pray.tsx`.
- **Flag:** `groupVillage`. On: "Pray with group" on the Pray tab opens the lane.
- **See it:** Labs → The lane.
- **Commit:** d13a22e
- **Rating:** needs work. Charming, but long group names on the sign and 50 open circles make a very long lane. Open
  circles should probably be capped at around 8 with a "more" link.
- **Needs from you:** nothing.

## Cycle 6: Gratitude jar

- **What it does:** A glass jar with a wooden lid and twine stands on a shelf. Type something you're thankful for and
  "Fold it into a star": a colored paper star drops in from the top, spinning, and springs to rest on the pile.
  Up to three a day. Each month gets its own jar; arrows step back through past months. Tap the jar and it wobbles,
  and a slip tumbles out showing something you were thankful for and the day you wrote it.
- **Files:** `src/app/labs/jar.tsx`, flags + dock.
- **Flag:** `gratitudeJar`. On: a "Thanks" button under Quests on the Pray tab.
- **See it:** Labs → Gratitude jar.
- **Commit:** 51cb453
- **Rating:** keep. The star stacking is a simple grid with jitter, not real physics. A full month (90 stars) gets
  dense but still fits.
- **Needs from you:** nothing (private by design; it could sync through `cloudProgress` later).

## Cycle 5: Candle wall, second pass (adjustment)

- **What changed:** Your companion now sits on the chapel floor by the stand, lit warm by the candles, and hops when
  you light a candle or stop to pray at one. Seven embers drift up off the candles and fade (off with Reduce Motion).
  The stand now scales to fit between the title and the button, so it doesn't run into the button on an SE or mini.
- **Files:** `src/app/labs/candles.tsx`.
- **Flag:** `candleWall` (unchanged).
- **Commit:** e22eba0
- **Rating:** keep. The pet makes it feel like the app instead of a separate thing.

## Cycle 4: Prayer beads

- **What it does:** A strand of wooden beads hangs down the top half of the screen on a cord that sways. Swipe up to
  pull the next bead into the lit band where your fingers hold it: it grows a little, clicks (soft haptic on small
  beads, firmer on large ones), and the prayer for that bead fills the card below. A flick moves two beads at most.
  **Rosary** follows the day's mysteries (Joyful Mon/Sat, Sorrowful Tue/Fri, Glorious Wed/Sun, Luminous Thu) with
  the Creed on the cross, an Our Father on each large bead, Hail Marys counted "4 of 10", and Hail, Holy Queen on the
  medal. **Simple beads** is 33 beads for one short prayer (Jesus Prayer / trust / thanks). Back and Next buttons do
  the same without swiping. Your place is kept for the day.
- **Files:** `src/app/labs/beads.tsx`, `src/experiments/beads/prayers.ts`, flags + dock.
- **Flag:** `prayerBeads`. On: a "Beads" button under Quests on the Pray tab.
- **See it:** Labs → Prayer beads.
- **Commit:** 4e5de2d
- **Rating:** needs work. The idea is strong. The swipe feel needs tuning on a real phone (spacing 46, spring 18/180).
  Is the rosary right for your audience? The app reads as broadly Christian, so I added the simple strand as the
  non-Catholic option. Your call (see Questions).
- **Needs from you:** nothing.

## Cycle 3: Letter to heaven (redesign of Share a prayer)

- **What it does:** "Share a prayer request" rebuilt as letter-writing. A sheet of ruled letter paper already begins
  "Dear Lord," and ends "Amen. Unsigned, always." Topics are a quiet row of underlined words, not chips. You choose the
  community / your group, or "Just to God". **Seal and send**: the letter folds down into an envelope, a red wax seal
  with a pressed cross stamps it shut (spring and haptic), and once the server has accepted it the envelope tilts and
  rises off the screen. Then "Sent." with your companion watching where it went. If moderation blocks it, the letter
  unfolds back with the same message the current screen gives. The 988 / 741741 crisis panel is kept for
  `sensitive: self-harm`.
- **Backend:** none new. It calls the same `submit-prayer` edge function with the same body as `prayerRequest.tsx`.
  **Turning the flag on means real prayers get posted from it**, same as the current screen.
- **Files:** `src/app/labs/letter.tsx`, `src/experiments/flags.ts` (`shareRoute()`), `src/app/(tabs)/Pray.tsx`,
  `src/app/group/[id].tsx`.
- **Flag:** `letterShare`. On: "Share request" on the Pray tab and "share a prayer" on a group page open the letter
  instead. Simple mode and My Prayers still use the current screen.
- **See it:** Labs → Letter to heaven.
- **Commit:** c7e013c
- **Rating:** keep / needs work. The fold is an approximation (scale and fade, not a real paper fold). Urgency
  ("weight on your heart") was dropped; the current screen doesn't send it to the server either.
- **Needs from you:** nothing.

## Cycle 2: Breath prayer

- **What it does:** A guided breath prayer. Choose one of six lines (Psalm 46:10, the Jesus Prayer, Psalm 23, John
  14:27, 1 Samuel 3:10, Matthew 11:28), a pace (slow / gentle / short) and 5, 10 or 20 breaths. A ring of candlelight
  swells as you breathe in and settles as you breathe out; your companion sits inside it, rising and breathing with
  you, warmly lit. The first half of the line shows on the in-breath, the second half on the out-breath, and a soft
  haptic tap marks each turn so you can pray it with your eyes closed. It ends with "Amen" and a sleepy pet, plus a
  running count kept on the phone.
- **Files:** `src/app/labs/breath.tsx`, `src/experiments/flags.ts`, `src/experiments/PrayDock.tsx`.
- **Flag:** `breathPrayer`. On: a "Breathe" button under Quests on the Pray tab.
- **See it:** Labs → Breath prayer.
- **Commit:** 7e8442d
- **Rating:** keep. Simple and fits the app. It could give XP or count toward quests later, but I didn't touch the XP system.
- **Needs from you:** nothing.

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
