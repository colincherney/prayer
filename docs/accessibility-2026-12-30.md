# Accessibility check, December 30, 2026

The prayer app against WCAG 2.2 AA and Apple's advice on accessibility labels.

This lowers the risk of a complaint. It does not remove it: nobody can promise that an app can't be sued, this was not
a legal review, and no one has yet gone through this version with VoiceOver on a real iPhone. The 15-minute test at the
end is that step, and it matters more than anything else on this page.

**How it was checked.** Every screen's code was read by a script for names, roles and labels. Colors were measured in
all 4 themes and every wallpaper, plus the event palettes by calculation. The main screens were opened in a browser
in cream, pink, Window Seat, All Hallows' Eve, the Long Winter and Simple light and dark; a few of them again with
text at 160%. A browser is not an iPhone: VoiceOver's order, its announcements and real Dynamic Type were not tested.

## Fixed

| What was wrong | Rule | Now |
| --- | --- | --- |
| 57 things you can tap didn't say they were buttons; 12 text boxes had no label | 4.1.2 | All do |
| Wallpaper, theme and app-icon tiles didn't say which was chosen | 4.1.2 | They are named and say "checked" |
| About 20 screens had no heading to jump to, Home and Pray included | 1.3.1, 2.4.6 | Added |
| Small gray words, accent words and some button words were too faint in cream, navy, forest, pink and several wallpapers (as low as 1.8 to 1; the rule is 4.5) | 1.4.3 | At least 4.5 to 1 wherever a palette color sits on its own background. Accents in the light looks are a little darker. The painted art is unchanged |
| The faintest event words (Long Winter, Beloved, Sword) | 1.4.3 | Stronger |
| With large text, words on Home's two cards spilled out over the page | 1.4.4 | Home scrolls, and the cards grow or stack |
| Errors, "prayer shared", "candle lit" and "encouragement delivered" were silent in VoiceOver, because the setting used works on Android only | 4.1.3 | Spoken on iPhone (`src/lib/say.ts`) |
| In the normal vigil, a prayer that failed to save showed no message | 3.3.1 | Shows and speaks one |
| A Bible note could be deleted only by a long press | 2.1.1 | A Delete button in the reader, and a VoiceOver action in the history |
| "Free move" in the Prayer Nook was drag only | 2.5.7 | Left, Right, Up and Down buttons |
| Five buttons had a spoken name that left out the words on them (this breaks Voice Control) | 2.5.3 | Match |
| Moving verse strips were read out three times | 1.3.1 | Skipped |
| No way in the app to report a barrier | good practice | "Accessibility help" beside Terms and Privacy opens an email |

`tests/accessibility.test.cjs` fails if a new button has no name or role, a new field has no label, or a theme or
wallpaper has words that are too faint.

## Already right

- Music stays off while VoiceOver or TalkBack is on, has its own switch (Me, Settings) and follows the silent switch.
- Event intro clips have no sound, so need no captions. The read-aloud prayers show their words.
- Loops, the layered pets and the scenes stop with Reduce Motion, and an intro clip doesn't play by itself.
- Sign-in fields work with password managers and code autofill, and nothing blocks paste.
- The vigil, beads, bells, stars and well can each be done by tapping instead of dragging.

## Still open, most important first

1. **The website has no accessibility page.** `saintcentral.app/accessibility` did not load. The text is ready in
   `docs/legal/accessibility.md` (updated today: it said every tap target is 44 points, which isn't true). Publish it
   and link it in the footer. The site gives support@saint-central.com and the app gives the Gmail address: pick one
   that is read.
2. **The story game can't be played with a screen reader.** It is one drawn web page: 28 tap handlers, only 17 real
   buttons, and zoom is turned off (1.4.4). This is the largest gap, and a project of its own. The draft statement
   says so honestly.
3. **No iPhone test yet.** See below.
4. **Words over painted wallpapers.** Home's title, tagline and moving verses are gone (January 2027). The day and its
   verse, which stand there now, were measured on the picture itself in all 27 looks at 393 x 852 and 375 x 667 with
   ordinary text: at least 4.5 to 1, and 3 to 1 for the large letters. On other pages words are still only measured
   against the wallpaper's base color.
5. **Some words stop growing or are shortened.** The Pray wheel's labels stop at 120 to 130%, and the Prayer Pals
   filter row shrinks or shortens. Their spoken names are complete.
6. **Some buttons are smaller than 44 points**: back buttons are about 36 to 40, the nook's move buttons 32 high. All
   those measured are above the 24 that WCAG asks for; 44 is Apple's advice. The vigil's small candles and calendar
   days weren't measured on a phone.
7. **Portrait only** (1.3.4). Allowing rotation means changing `orientation` in `app.json` and making a new build,
   then side-notch spacing, and new layouts for Home, Pray, the nook, the vigil and full-screen events, which are all
   drawn for a tall screen. Several days, not a switch. Simple mode would be the easiest place to begin.

## The 15-minute iPhone test

Turn VoiceOver on: Settings, Accessibility, VoiceOver (or ask Siri). Swipe right for the next thing, double tap to
press, three fingers to scroll. For each step: does it say what the thing is, and can you finish without looking?

1. **Sign in (2 min).** Sign out first. Every field has a name, the password can be filled in, and a wrong password is
   spoken.
2. **Home and Pray (2 min).** Turn two fingers to "Headings" and swipe down: it finds the day. Then come the
   verse, your companion, the two ways to pray and the four doors. Every item on the Pray wheel has a name.
3. **Share a prayer (2 min).** Choose "Just to God" so nothing is posted. It says "Your prayer is offered."
4. **Pray for others (2 min).** Light a candle: it says "Your candle is lit." Reach the next prayer without swiping the
   card.
5. **Make it yours (2 min).** Each wallpaper says its name and whether it is checked. Choose another.
6. **Prayer Nook (2 min).** Choose Free move, pick a piece, move it with the four buttons, then Remove.
7. **Me, Settings (1 min).** Music, Sound effects and Haptics say on or off. "Accessibility help" opens an email.
8. **VoiceOver off (2 min).** Text size: turn on Larger Accessibility Sizes and go near the top. Look at Home, Pray and
   Share a prayer for cut or overlapping words. Then turn on Reduce Motion: pets and scenes hold still.

Write down the screen and what it said for anything that fails.
