# Legal pass: California + U.S. (2026-12-04)

This is not legal advice. It's an engineering audit plus the fixes. Have a lawyer read `docs/legal/*` once before
posting. A one-time review of documents this short usually costs a few hundred dollars.

## Built (uncommitted, not yet tested on device)

| Law / rule | What it needs | Where it's built |
|---|---|---|
| CA auto-renewal law (B&P §17600 ff., incl. AB 2863) | Renewal terms next to the Subscribe button; yearly reminder; cancellation info | `src/app/store.tsx` (terms under the card and in the sheet); `notify-daily-reminder` sends a yearly push via `claim_subscription_reminders()`; delete-account screen warns that deleting doesn't cancel |
| CA AB 2426 (B&P §17500.1) | "Buy" for digital goods must say it's a license | License note on every one-time buy and in the store footer; "Owned" → "Unlocked"; no "never lose" promises |
| FTC Act §5 / UCL §17200 (deception) | Don't promise features you lack; no fake numbers | Report + hide built (below). The daily reminder's made-up "Three people are waiting" is gone. The Swamp King test count gets reset to 0 (in the migration). |
| App Store 1.2 (user content) | Report + block | `ReportSheet` on the prayer feed, group prayers, public groups, encouragement notes and paired intentions. Hiding a person is enforced in the database's row-level security (RLS) and in pairing. Settings › "Hidden people" undoes it. 3 reports hold content for review. |
| COPPA (federal) | Don't collect from under-13s | `LegalGate`: neutral month/year question (or the OS age signal). Under 13 is locked out on that phone, and a guest's data is deleted. |
| CA AB 1043 (from 2027-01-01); Utah, Texas and Louisiana app-store laws | Request the OS/app-store age signal at launch | `expo-age-range` (Apple Declared Age Range / Play Age Signals) in `src/lib/legal.ts`; entitlement in `app.json` |
| WA My Health My Data Act, NV SB 370 | Separate, explicit consent + a separate health-data policy | Second checkbox in `LegalGate`; `docs/legal/consumer-health-data-policy.md` → saintcentral.app/health-data, linked in the app |
| Clickwrap (makes the Terms enforceable everywhere) | Affirmative "I agree", with proof | `LegalGate` checkbox; `record_legal_acceptance()` stores version + server time per account in `user_legal`; bumping `TERMS_VERSION` asks everyone again |
| CCPA/CPRA + 18 other state privacy laws, CalOPPA, Shine the Light, GPC | Rights, categories, retention, no-sale statement, appeals, effective date | `docs/legal/privacy-policy.md` |
| CCPA service-provider deletion | Pass deletions on to processors | `delete-account` now deletes the RevenueCat customer (needs a secret key, see below) |
| DMCA §512 safe harbor | Designated agent + repeat-infringer policy | `docs/legal/terms-of-use.md` §10 (agent registered December 7, 2026: DMCA-1088781) |
| CA Civ. Code §1789.3 | Consumer complaint unit notice | Terms §17 |
| Crisis | Point people to 988/911 | Already in the app on self-harm flags; added to the gate, the report "thank you" and the Terms |

## Still on you

1. ~~Apply the database migration~~ Done 2026-12-04 through the connector (logged in `supabase/SQL_CHANGES.md`).
2. ~~Redeploy 3 edge functions~~ Done 2026-12-04: `submit-pair-intent` v9, `delete-account` v8,
   `notify-daily-reminder` v4.
3. **RevenueCat secret key:** add `REVENUECAT_SECRET_API_KEY` (RevenueCat › API keys › secret, v1) as an edge function
   secret. Without it, account deletion just skips RevenueCat.
4. **New build:** `expo-age-range` is a native module, so it needs a fresh EAS build. In the Apple Developer portal,
   make sure the App ID has the **Declared Age Range** capability. EAS usually syncs it from `app.json`.
5. **Website:** paste the three files in `docs/legal/` (privacy → /privacy, terms → /terms, health → new
   /health-data page; Washington's law also wants a link to it on your homepage). Fill every `[BRACKET]`: postal
   address, LLC state and county, backup window.
6. **DMCA agent:** done. Registered December 7, 2026 as DMCA-1088781 ("Copyright Agent, Saint Central LLC"); it is in Terms §10. The registration has to be renewed every three years, so by December 2029.
7. **Arbitration (Terms §15):** have a lawyer approve it, or delete it.
8. **Moderation queue:** check `private.open_reports` in the SQL editor regularly. Set a report's `status` to
   `actioned` or `dismissed` in `content_reports`, and set a held prayer's `approved` back to `'y'` if it was fine.
   Apple expects reports to be handled within 24 hours.
9. **App Store Connect:** update the privacy "nutrition label" so it lists health and religious content (linked to
   the user, not used for tracking), and set the age rating to 13+ if it isn't already.
10. **Accessibility page (added 2026-12-06):** paste `docs/legal/accessibility.md` into saintcentral.app/accessibility
    and link it in the footer.
    Nobody has yet run VoiceOver or TalkBack over the app: do that, or pay for an audit.
11. **Terms filled in 2026-12-06:** governing law is now Arizona and courts are Maricopa County, on the owner's word
    that the LLC is organized in Arizona. Section 15 (arbitration) is no longer marked optional and now has a seat, a
    mass-arbitration batching rule and a one-year time limit. A lawyer still has to approve it (item 7).
12. **Photosensitivity note (added 2026-12-06):** Terms section 12 warns about flashing and screen shake in the game.
    The App Store listing should say the same if the store asks about it.

## Checked and fine

- Account deletion cascades through all 24 user tables.
- No ads, analytics, IDFA or tracking SDKs.
- Bible text is public domain (KJV, CPDV).
- Fonts are under the OFL.
- Event characters are original.
- No paid randomness (loot boxes).
- Social-proof pushes use real counts.
- The prayer feed isn't personalized, so CA SB 976 likely doesn't apply.
- There's no AI chatbot, so CA SB 243 doesn't apply.

## Second pass: all 50 states (2026-12-08)

Still not legal advice. Nobody can promise an app won't be sued; this is the list of what would make a suit hard to
win and what is still open, in order of risk.

### Fixed in code today (uncommitted)

- **Screen readers:** a scan of all 213 touchable controls found 11 that VoiceOver/TalkBack could not name (back
  buttons on Customization, Notification settings and the email-code step, the candle dots on the Light a candle
  screen, the "weight on your heart" blocks on a new prayer, sheet backdrops, the journal date wheel). All named now.
- **Music and screen readers (WCAG 1.4.2):** music no longer plays while a screen reader is on. Sound, music and game
  vibration each have an off switch (the switches were stuck on; fixed).
- **Policies:** the privacy policy now lists the 2027/2028 states (Alabama, Louisiana, Oklahoma, Vermont), says game
  saves and sound settings stay on the phone, and mentions the "Prayed for" list. The accessibility page covers sound.

### Open, highest risk first

1. **Teens (13 to 17). The biggest gap.** The app treats a 15-year-old exactly like an adult: public prayers,
   anonymous notes from strangers, pairing, groups, purchases. The only "parental consent" is the teen ticking a box.
   About 21 states now have laws on minors and platforms where users post to each other (Tennessee, Louisiana,
   Mississippi, Texas SCOPE, Utah, Georgia, Florida; South Carolina from 2027-01-01, Minnesota from 2027-07-01), plus
   New York's Child Data Protection Act and the app-store laws (Texas in effect, Utah, Louisiana, Alabama and
   California AB 1043 from 2027-01-01). Many are tied up in court and some only reach big companies, but several let
   parents sue. Pick one:
   - **18+ only** (simplest and safest: one constant, a Terms/privacy edit, store age rating 17+/18+), or
   - **teen mode**: 13 to 17 can pray, read the Bible, keep a nook and play the story, but cannot post publicly, send
     or receive notes from strangers, pair, or buy without a parent, or
   - keep it as it is and have a lawyer confirm which state laws reach an app this size.
2. **Nobody has run VoiceOver or TalkBack through the app.** Accessibility suits (ADA Title III, California Unruh at
   $4,000 per visit, New York) rose 27% in 2025, and courts use WCAG 2.1 AA. A scan finds missing names, not whether a
   blind person can actually finish a prayer. An hour with VoiceOver on, or a paid audit, and a note of the date in
   this file: a documented, ongoing program got one 2026 case dismissed.
3. **The story game is not usable with a screen reader.** The accessibility page says so, and nothing else depends on
   the game, which is the right posture. Keep it that way: never put a reward that matters outside the game behind it.
4. **Lawyer read of the Terms**, above all section 15 (arbitration, class waiver, one-year limit). It is the single
   strongest protection in the documents, and the easiest to lose if drafted wrong.
5. **Website:** the policies only protect you once they are live at saintcentral.app/privacy, /terms, /health-data and
   /accessibility. The DMCA agent is registered (DMCA-1088781) and named in Terms section 10 here; the website's copy
   of the Terms has to name the agent too, or the safe harbor does not reach what is published there.
6. **Moderation queue within 24 hours** (`private.open_reports`). A report feature nobody answers is worse than none.
7. ~~ElevenLabs licence~~ Checked 2026-12-08: the account is on the paid Starter plan, which includes a commercial
   licence. Keep it paid while the sounds are in the app.
8. **RevenueCat secret key** for account deletion (item 3 above), and the App Store privacy label (item 9 above).
9. **Breach plan:** all 50 states require telling people (and often the state attorney general) quickly after a data
   breach. Keep a one-page note of who does what; Supabase would tell you first.
10. **Business basics a lawsuit goes after:** keep the LLC in good standing and its money separate from yours, and
    get a small general-liability + cyber/media policy. Insurance is what actually pays for a defence.

### Checked today and fine

No location, contacts, camera, microphone (the audio plugin is set to request none) or photos; no analytics or ad
SDKs; no image uploads (so the Take It Down Act's image rules have nothing to act on); no donations; no health or
healing claims in the copy; restore purchases exists; text scaling is never switched off; reduced motion is honoured
in 22 places.

### Decided 2026-12-08: the app is 18+

The owner chose adults only, which closes item 1 above. `MINIMUM_AGE` is 18 in `src/lib/legal.ts`; the gate turns away
anyone under 18 (and still deletes a guest's data when they are under 13); `TERMS_VERSION` is 2026-12-08, so everyone
is asked their age and the Terms again on the next build. Terms section 1 and privacy section 7 say 18+.

Still to do by hand: set the age rating to 18+ in App Store Connect and Google Play (and answer their age
questionnaires to match), and change any "13+" on saintcentral.app. A teen who had bought something is locked out and
told to email: refund or delete on request. The website files and instructions were zipped for the site's maintainer
(saintcentral-site-legal-2026-12-08.zip).
