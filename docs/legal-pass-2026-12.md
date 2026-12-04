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
| DMCA §512 safe harbor | Designated agent + repeat-infringer policy | `docs/legal/terms-of-use.md` §10 (you still have to register the agent) |
| CA Civ. Code §1789.3 | Consumer complaint unit notice | Terms §17 |
| Crisis | Point people to 988/911 | Already in the app on self-harm flags; added to the gate, the report "thank you" and the Terms |

## Still on you

1. **Apply the database migration.** The permission system blocked me from applying it to the live database myself.
   Either let me apply it, or paste `supabase/migrations/20261204_legal_compliance.sql` into the dashboard's SQL editor.
   Until then, Report/Hide shows an error and acceptances save only on the phone (they sync later).
   Then log it in `supabase/SQL_CHANGES.md`.
2. **Redeploy 3 edge functions by hand** (dashboard › Edge Functions › Code › paste › Deploy):
   `delete-account`, `notify-daily-reminder`, `submit-pair-intent`.
3. **RevenueCat secret key:** add `REVENUECAT_SECRET_API_KEY` (RevenueCat › API keys › secret, v1) as an edge function
   secret. Without it, account deletion just skips RevenueCat.
4. **New build:** `expo-age-range` is a native module, so it needs a fresh EAS build. In the Apple Developer portal,
   make sure the App ID has the **Declared Age Range** capability. EAS usually syncs it from `app.json`.
5. **Website:** paste the three files in `docs/legal/` (privacy → /privacy, terms → /terms, health → new
   /health-data page; Washington's law also wants a link to it on your homepage). Fill every `[BRACKET]`: postal
   address, LLC state and county, backup window.
6. **DMCA agent:** register at dmca.copyright.gov ($6) and put the number in Terms §10.
7. **Arbitration (Terms §15):** have a lawyer approve it, or delete it.
8. **Moderation queue:** check `private.open_reports` in the SQL editor regularly. Set a report's `status` to
   `actioned` or `dismissed` in `content_reports`, and set a held prayer's `approved` back to `'y'` if it was fine.
   Apple expects reports to be handled within 24 hours.
9. **App Store Connect:** update the privacy "nutrition label" so it lists health and religious content (linked to
   the user, not used for tracking), and set the age rating to 13+ if it isn't already.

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
