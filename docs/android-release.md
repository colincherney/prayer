# Releasing on Google Play

The app side is ready for Android (see "What changed in the app" at the end). What's left is account and console
setup that only the owner can do. Work through the steps in order: later steps depend on earlier ones.

Package name: `com.saintcentral.app` (it can never change after the first upload). Version 7.1.0; EAS assigns the
Android version code (`appVersionSource: remote`, auto-incremented on production builds).

## 1. Google Play Console app

1. In [Play Console](https://play.google.com/console), **Create app**: name *Saint Central*, app (not game), free.
   The app is free to download; Saint Central+ is an in-app subscription.
2. **Personal developer accounts created after November 13, 2023 must run a closed test with at least 12 testers,
   opted in for 14 days in a row, before they can apply for production.** Organization accounts don't. Plan the
   launch date around this if it applies.
3. Set up a payments profile (Monetize › Payments profile), which selling Saint Central+ requires.

## 2. Push notifications (Firebase)

Android push goes through Firebase Cloud Messaging even though the app uses Expo's push service.

1. In the [Firebase console](https://console.firebase.google.com), create a project (or reuse one) and add an
   Android app with package `com.saintcentral.app`. Download `google-services.json`.
2. Give it to EAS as a file variable (the app's `app.config.js` picks it up; without it the app still builds but
   can't get a push token on Android):
   ```sh
   eas env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility sensitive --environment production --environment preview --environment development
   ```
3. In Firebase › Project settings › Service accounts, **Generate new private key**. Upload it with
   `eas credentials -p android` › production › *Google Service Account* › *Manage your Google Service Account Key
   for Push Notifications (FCM V1)*. Expo's push service needs this to deliver to Android.

## 3. First build and upload

```sh
eas build -p android --profile production
```

The first run asks to generate an Android upload keystore. Let EAS generate and keep it (Google Play App Signing
holds the actual app-signing key). Then:

1. To upload from Play Console, download the `.aab` from the build page and create a draft release under
   Testing › Internal testing.
2. To [submit with EAS](https://docs.expo.dev/submit/android/), create a Google Cloud service account with Play
   Console access, upload its key with `eas credentials -p android` › *Google Service Account Key for Play Store
   Submissions*, and run `eas submit -p android --profile production`. This also supports the first release.
   The submit profile targets the internal track as a draft.

For testers without Play, `eas build -p android --profile preview` makes an installable APK.

## 4. Saint Central+ on Google Play (RevenueCat)

1. Play Console › Monetize › Subscriptions: create **`saintcentral_plus_monthly`** with an auto-renewing monthly
   base plan named **`monthly`** at USD 5.99 in the US. RevenueCat already uses
   `saintcentral_plus_monthly:monthly`, so the base plan ID must match.
   If any individual cosmetics get App Store ids in `cosmetic_products.store_product_id`, create Play in-app
   products with exactly the same ids.
2. In the [RevenueCat Play Store app](https://app.revenuecat.com/projects/2274ffdf/apps/appbc044af911), upload the
   [Google Play service account credentials](https://www.revenuecat.com/docs/service-credentials/creating-play-service-credentials)
   and enable [real-time developer notifications](https://www.revenuecat.com/docs/platform-resources/server-notifications/google-server-notifications).
3. The RevenueCat product is linked to entitlement `saint_central_app_pro` and the monthly package in offering
   `monthly_599`. The public SDK key is configured in the local `.env` and in EAS development, preview, and
   production. The Android subscription webhook is active and its Supabase endpoint accepted a test event.
4. Install the signed build from a Play testing track as a license tester. Confirm the published paywall shows
   the Play price, a test purchase grants Saint Central+, and **Restore purchases** finds the subscription.

## 5. Backend changes (Supabase): done December 1, 2026

Applied to project `ubmjxpvnxzujcyeowmqm`; iOS behavior is unchanged.

- Migration `20261201042526_play_subscription_stores.sql`: `revenuecat_subscription_config.allowed_stores` is
  now `{app_store, play_store}`, so either store's Saint Central+ subscription grants access.
- Migration `20261201042536_content_reports.sql`: the `content_reports` table and `report_content` RPC behind the
  Report buttons. Checked in a rolled-back transaction: a signed-in user (guests included) can report; repeats are
  ignored; bad reasons and types are rejected; signed-in users can't read or insert reports directly; signed-out
  callers can't report.
- `revenuecat-subscription-sync` (JWT on) and `revenuecat-subscription-webhook` (JWT off) redeployed as version 3
  with the new `_shared/subscription.ts`. Smoke checks: webhook TEST → 200, malformed JSON → 400, anonymous
  RevenueCat id → ignored; sync without a token → 401.

Reports arrive in `content_reports` (service role only, so reporters stay anonymous). Review them regularly; the
query is at the top of the migration. Unapprove or delete the content, then mark the report `actioned`.

## 6. Account deletion web page

Play requires a **web page** where people can ask for their account and data to be deleted without reinstalling the
app (in-app deletion under Me › Delete account already exists). Publish one, e.g.
`https://saintcentral.app/delete-account`, that says:

- In the app: Me › Delete account (guests can delete without an email code).
- Without the app: email a support address from the account's email, and you'll delete it within a stated time.
- What's deleted (account, prayers, notes, journal, companion progress) and anything kept (e.g. purchase records
  RevenueCat or Google keep for tax law).

Enter the URL under App content › Data safety and App content › Data deletion.

## 7. Store listing

Graphics in `docs/play-store/`: `icon-512.png` (512×512) and `feature-graphic-1024x500.png`.
Still needed: at least 2 phone screenshots (portrait 1080×1920 or larger works). Take them on an Android phone or
the emulator from a preview build: Home with the companion, Pray for others, a group hearth, the nook.

**App name:** Saint Central

**Short description** (77/80):
> Share prayer requests and pray for one another — anonymously. No names, ever.

**Full description:**
> Saint Central is a quiet place to share what's on your heart and to pray for others, fully anonymously. No names
> appear anywhere: not on prayers, not on notes of encouragement, not by the fire.
>
> • Share a prayer request and know when people have prayed for it.
> • Pray for others: move through requests one at a time and light a candle for each.
> • Send a short, anonymous note of encouragement.
> • Gather in circles: join a private circle with a code from your church or friends, browse open circles, or start
>   your own. Every member's companion rests together by the group's hearth.
> • Raise a companion (a lamb, dove, lion, ember, sea dragon and more) that grows as you pray.
> • Read Scripture, keep a prayer journal, and set gentle reminders to pray.
> • Seasonal events through the year add challenges and keepsakes.
>
> Praying is always free. You can use everything as a guest; an account is only needed to buy something. The
> optional Saint Central+ subscription unlocks cosmetic decorations for your nook.
>
> Prayers and notes are moderated, and anything inappropriate can be reported from the app.
>
> For adults, 18 and over.

Category: **Lifestyle**. Tags: prayer, Christian, faith.

## 8. App content declarations

**Privacy policy:** `https://saintcentral.app/privacy`. Make sure it mentions Google Play, Firebase Cloud
Messaging, RevenueCat, Supabase, and that prayer and note text is checked by an automated moderation service
(OpenAI) before it's posted.

**Ads:** No ads.

**App access:** Everything works as a guest; buying requires creating a free account in the app (email + code).
Give reviewers a ready test account so they don't need a real inbox.

**Target audience:** **18 and over**, and no other group. The app has been for adults only since 8 December 2026, and an
app where strangers share things anonymously may not be aimed at children on Google Play (Families policy). Where Google
asks whether the listing could appeal to children without meaning to, the honest answer is yes: the pals are cartoon
animals. Read there what follows from a yes. If the page offers a setting that keeps minors out, switch it on.

**Content rating (IARC):** answer that users can share content with each other (prayers and notes, anonymous and
moderated), that there's no sharing of location, and that there are digital purchases.

**Data safety** (from what the code collects; adjust if the backend does more):

| Data type | Collected | Shared | Why | Optional |
| --- | --- | --- | --- | --- |
| Email address | Yes | No | Account management | Yes (guests have none) |
| User IDs | Yes | No | Account management, app functionality | No |
| Purchase history | Yes | No | App functionality (subscription) | Yes |
| Other in-app messages (encouragement notes) | Yes | No | App functionality | Yes |
| Other user-generated content (prayers, journal, Bible notes) | Yes | No | App functionality | Yes |
| App interactions (prayed counts, streaks, quests) | Yes | No | App functionality | No |
| Device or other IDs (push token) | Yes | No | App functionality (notifications) | Yes |

- Data is encrypted in transit: **Yes** (HTTPS to Supabase, RevenueCat, Expo).
- People can request deletion: **Yes** (in-app, plus the web page from step 6).
- "Shared" is No because Supabase, RevenueCat, OpenAI (moderation) and Expo/Firebase (push) process data on the
  app's behalf, which Play counts as service providers, not sharing.
- No location, contacts, photos, health, or advertising IDs are collected. The device timezone is stored only to
  time reminders; it isn't location data.

## 9. Test on a real Android phone before release

Install a preview build (`eas build -p android --profile preview`) and check:

- Sign up, email code, guest start, sign out and back in.
- Push: allow notifications on first ask (Android 13+ shows a system prompt), then get a reminder and a group alert.
  The status-bar icon should be the white candle.
- Typing a prayer, a note and a sign-in code: the keyboard must not cover the field (Android draws edge-to-edge).
- Back button/gesture on every screen and full-screen modal.
- Rename your companion (tap its name on Pray): Android uses an in-app dialog.
- Report a prayer in Pray for others and in a group, and a note in My Prayers.
- Me › Customizations: switch to the pink icon and back.
- Store: price loads, subscribe through the paywall (Play test card), restore.
- Light and dark mode; large font size.

## What changed in the app for Android

- Launcher icons now use the candle (the Android icons were still Expo's template artwork), with a themed
  (monochrome) icon for Android 13+ and a matching pink alternate. The pink alternate used to reference a missing
  resource and would have failed the Android build; `plugins/with-pink-icon-fallback.js` also adds bitmaps for
  Android 7.
- Notification small icon (white candle) and flame-orange accent replace Expo's defaults.
- Blocked permissions the app doesn't use: `SYSTEM_ALERT_WINDOW` and legacy storage read/write.
- Renaming a companion works on Android (it used iOS-only `Alert.prompt`).
- The Apple EULA link only shows on iOS.
- Google Play subscription ids (`id:baseplan`) are matched to the shared catalog id on the phone and on the server.
- Report buttons on prayers (Pray for others, group circles) and on received notes (My Prayers). Reported items are
  hidden for the reporter right away.
- `eas.json`: preview builds make an APK; production builds an app bundle; `eas submit` targets the internal track.
