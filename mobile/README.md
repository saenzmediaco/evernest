# EverNest phone app

The EverNest app for iPhone and Android: sign in, add a milestone with a photo or video and the story behind it, and see every first on one timeline.

It uses the same Supabase project as the EverNest website in this repository, so children you already added there show up here too.

**What it does:**
- Create an account, start a nest for your child (or several children), and switch between them.
- Add, edit and delete milestones with a photo or video, a date, a kind, a story, and who can see it (whole family or just parents).
- Timeline with filters and "Coming up" suggestions, and a Scrapbook view with polaroids in chapters by year.
- Invite a co-parent (can add and edit) or family (can view, heart and leave notes) with an 8-letter code you share by text or email. Remove people or cancel invites any time.

**Step 2 update (more photos per moment, people, places, albums, search):** in the Supabase SQL Editor, run [`supabase/002_photos_people_albums_search.sql`](supabase/002_photos_people_albums_search.sql) the same way. It only adds new things, and the app keeps working before you run it (the new parts just stay hidden).

**Step 5 update (color schemes for each child, light and dark):** in the Supabase SQL Editor, run [`supabase/005_themes.sql`](supabase/005_themes.sql). Then pick colors in the app under Family > Colors.

**Step 4 update (letters to the future, sharing a moment with chosen people, AI help writing a moment's story):**
1. In the Supabase SQL Editor, run [`supabase/004_letters_sharing.sql`](supabase/004_letters_sharing.sql). It only adds things.
2. Deploy the new function from the `mobile` folder: `npx supabase functions deploy story --use-api`.
3. Run `npm install` (adds expo-notifications for letter reminders), then restart Expo.

**Step 3 update (AI memory assistant and monthly recaps):**
1. In the Supabase SQL Editor, run [`supabase/003_ai.sql`](supabase/003_ai.sql). It only adds new tables.
2. In Supabase, open Edge Functions > Secrets and add `ANTHROPIC_API_KEY` with your key from console.anthropic.com. Never paste the key anywhere else. Optional: `AI_DAILY_LIMIT` (questions per person per day, default 100).
3. Deploy the two functions from the `mobile` folder: `npx supabase login`, then `npx supabase link`, then `npx supabase functions deploy ask` and `npx supabase functions deploy recap`.
4. Run `npm install` (adds expo-print and expo-sharing for PDF recaps), then restart Expo.

The AI only reads memories the signed-in person is allowed to see, answers only from them, and links every answer back to the moments it used. Recaps use only moments visible to family. Photos are never sent to the AI and nothing is used for training.

**Updating from version 1:** run [`supabase/schema.sql`](supabase/schema.sql) again in the Supabase SQL Editor (same as step 1.3 below). It only adds what's new.

---

## Set it up (about 20 minutes, once)

You'll do three things: get the database ready, start the app on your computer, and open it on your phone.

### 1. Get the database ready in Supabase

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) and sign in. Open the project you use for EverNest. (No project yet? Click **New project**, give it a name and a database password, pick the free plan, and wait a minute for it to start.)
2. In the left menu, click **SQL Editor**, then **New query**.
3. Open the file [`supabase/schema.sql`](supabase/schema.sql) in this folder, copy everything in it, paste it into the editor, and click **Run**. You should see "Success. No rows returned." It's safe to run again later; it doesn't touch what you already have.
4. *(Recommended while testing)* In the left menu, go to **Authentication → Sign In / Providers → Email** and turn off **Confirm email**, then save. This lets you sign up in the app without clicking an email link. You can turn it back on before you share the app.
5. Go to **Project Settings → API Keys** (on some projects it's called **API**). Keep this page open: you'll need the **Project URL** and the **anon public** key (newer projects call it the **publishable** key). Never use the key marked **secret** or **service_role** in the app.

### 2. Start the app on your computer

1. Install **Node.js** (the "LTS" version) from [nodejs.org](https://nodejs.org) if you don't have it.
2. Get this code onto your computer: install [GitHub Desktop](https://desktop.github.com), sign in, and choose **File → Clone repository → saenzmediaco/evernest**.
3. In the `mobile` folder, make a copy of the file `.env.example` and name the copy `.env`. Open it in any text editor and paste your two values from step 1.5 after the `=` signs:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
   ```
   Save it. This file stays on your computer and is never uploaded.
4. Open **Terminal** (Mac) or **PowerShell** (Windows), go into the `mobile` folder, and run these two commands (the first one takes a few minutes the first time):
   ```
   npm install
   npx expo start
   ```
   A QR code appears.

### 3. Open it on your phone

1. Install **Expo Go** from the App Store or Google Play.
2. Make sure your phone is on the same Wi-Fi as your computer.
3. iPhone: point the **Camera** app at the QR code and tap the link. Android: open **Expo Go** and tap **Scan QR code**.
4. EverNest opens. Tap **Create account**, then add your child and your first milestone.

If the phone can't connect (common on work or public Wi-Fi), stop the app with Ctrl+C and start it with `npx expo start --tunnel` instead.

---

## How it works (for developers)

- Expo SDK 58 with Expo Router; screens live in `src/app/`.
- Supabase handles sign-in (email and password), the database and file storage.
- Photos and videos go to a **private** storage bucket called `media`, in a folder per child. The app shows them through links that expire after a few hours.
- Access rules are enforced in the database (row level security), not only in the app: only members of a child's nest can see its milestones and files, family members can't see milestones marked "just parents", and only parents can add or edit.
- Invites are single-use codes that expire after 3 days, with at most 5 wrong tries an hour per account (`create_invite` and `join_nest` database functions, step 11). Only the parent who started a nest can invite a co-parent or remove people.
- The website's `children` table is reused as is. The phone app adds `child_members`, `milestones`, `profiles`, `child_invites`, `milestone_hearts` and `milestone_notes`.

Useful commands, from the `mobile` folder:

```
npx expo start        # run the app
npx tsc --noEmit      # check types
npx eslint src        # lint
```

### Publishing to TestFlight and the App Store

You need an Apple Developer account ($99 a year, from developer.apple.com/programs). Then, once:

1. **Let reset emails open the app.** In Supabase, go to Authentication → URL Configuration → Redirect URLs and add `evernest://**`, `exp://**` and `exps://**`.
2. **Turn on in-app account deletion.** From this `mobile` folder: `npx supabase functions deploy delete-account --use-api --yes`.
3. **Connect the project to Expo's build service.** `npx eas-cli@latest login`, then `npx eas-cli@latest init`.
4. **Give the cloud build your Supabase address and public key** (the `.env` file isn't uploaded):
   `npx eas-cli@latest env:create --environment production --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value https://YOUR-PROJECT.supabase.co --visibility plaintext`
   and the same for `EXPO_PUBLIC_SUPABASE_ANON_KEY` (and `EXPO_PUBLIC_SUPPORT_EMAIL`).
5. **Build and send to TestFlight.** `npx eas-cli@latest build --platform ios --profile production --auto-submit`. It asks you to sign in to Apple the first time and handles certificates for you. About 20 minutes later the build appears in TestFlight, where you can invite testers.

The privacy policy is in the app (Settings → Privacy policy) and on the website at `/privacy`; App Store Connect asks for that web address.

### Home screen widgets (iPhone)

Four widgets live in `src/widgets/EverNestWidgets.tsx` (built with `expo-widgets`): **On this day**, **Age counter**, **Add a moment** (also on the Lock Screen) and **Coming up**. Home refreshes them every time it loads (`src/lib/widgetSync.ts`), saving small copies of photos in the shared widget folder. Signing out clears them.

- They don't run in Expo Go. Expo Go keeps working; the widget code simply switches itself off there.
- They need a real build (`eas build --profile preview` or TestFlight). The widget extension and its App Group (`group.com.saenzmedia.evernest`) are added automatically; EAS sets up the Apple side the first time you build with your Apple Developer account.
- Widget layouts run in Apple's widget extension: inside a `'widget'` function only use `@expo/ui/swift-ui` views and props, nothing defined elsewhere in the file.
- To add one: touch and hold the iPhone home screen, tap **Edit → Add Widget**, and search for EverNest.

### Voice notes

Each moment can have a voice note (recorded in the app with `expo-audio`, saved as `.m4a` in the private `media` bucket). Run `supabase/006_voice.sql` once in Supabase (SQL Editor > New query > Run) to add the `voice_path` and `voice_seconds` columns and let family members who can see a moment play its voice note. Until then, saving without a voice note works as before.

### Child profile photo

Parents can tap the round bubble next to the age on Home to add, change or remove the child's photo (shrunk to 600px, saved in the private `media` bucket). Run `supabase/007_child_photo.sql` once in Supabase (SQL Editor > New query > Run) to add the `avatar_path` column and let everyone in the nest see it. Until then the bubble shows the child's first letter.

### EverNest Plus (the paid plan)

Run `supabase/008_plans.sql` once in Supabase (SQL Editor > New query > Run). It adds the free plan limits (`app_config`), who has Plus (`subscriptions`), and database checks for the limits. Nothing changes for anyone yet: until `paywall_live` in `app_config` is set to `true` at App Store launch, everyone has Plus.

- Free plan limits live in the `free_limits` row of `app_config` (children, videos, video_seconds, family, story_month, ask, recaps, letters, themes). Edit a number in Supabase's Table Editor and it applies straight away, no app update.
- Plus belongs to a nest's parents: if either parent has it, both do, and the nest's family shares it. Family members never see the Plus screen.
- Settings > EverNest Plus has "Preview the free plan" (only before launch): it makes the app act like a free account on your phone so you can try the limits and the Plus screen. The database is not changed.
- The AI functions (`ask`, `story`, `recap`) ask the database `ai_allowed` before running. Redeploy them after running 008.
- Purchases are not connected yet: that comes with RevenueCat and a TestFlight build. The Plus screen shows the planned prices ($4.99 a month, $39.99 a year with 7 days free, $99.99 lifetime for the first 500 families).

### Security (step 11)

Run `supabase/011_security.sql` once in Supabase (SQL Editor > New query > Run), after 008 to 010, then redeploy the `ask`, `story` and `recap` functions (they need it: AI stays off until it's run). It:

- Makes invite codes 8 characters from a secure random source, valid 3 days and once only, with at most 5 wrong tries an hour per account (`join_nest` replaces `join_with_code`).
- Stops anyone changing who started a nest from the app, so only that parent can delete it. The old website rule on `children` is removed.
- Counts each AI request before it runs (`start_ai` / `finish_ai`), with a daily limit of `ai_daily_limit` (30) per person. The website's story generator uses the same check and needs sign-in.
- Allows only photo, video and sound uploads, gives each nest a storage allowance (`storage_gb`), checks that a moment's file is in its own nest's folder and really is the kind of file it says, and checks themes against `free_themes`.
- Limits a nest to `max_coparents` (2) co-parents, and lets one subscription cover at most `plus_partners` (3) other parents.

Sign-in links from email use the code flow (PKCE): a reset link only works on the phone that asked for it. Links to private photos last 1 hour. The video length limit (`video_seconds`) is still checked only in the app, because the server can't measure a video's length without a video service.

### Real purchases for EverNest Plus (step 13)

Purchases go through Apple's App Store, with [RevenueCat](https://www.revenuecat.com/docs/getting-started/installation/expo) keeping track of who has Plus. They only work in a real build (TestFlight or the App Store), not Expo Go. The paywall stays off for everyone until `paywall_live` is set to `true`; until then, turn on Settings > EverNest Plus > "Preview the free plan" to try buying with a free TestFlight test purchase.

App Store Connect, in the EverNest app (In-App Purchases and Subscriptions):
- Subscription group "EverNest Plus" with two auto-renewable subscriptions: `com.saenzmedia.evernest.plus.yearly` ($39.99 a year, introductory offer: free for 1 week, new subscribers) and `com.saenzmedia.evernest.plus.monthly` ($4.99 a month).
- A non-consumable in-app purchase: `com.saenzmedia.evernest.plus.lifetime` ($99.99, "Founding family").

RevenueCat:
- Entitlement `plus`, attached to all three products.
- Offering `default` (current) with packages Annual, Monthly and Lifetime.
- Webhook URL `https://<project-ref>.supabase.co/functions/v1/revenuecat-webhook`, with an Authorization header value of your choosing.

Supabase:
1. Run `supabase/013_purchases.sql`.
2. Edge Function secrets: `REVENUECAT_SECRET_KEY` (RevenueCat secret API key, `sk_…`) and `REVENUECAT_WEBHOOK_AUTH` (the same value as the webhook's Authorization header).
3. Deploy `plus-sync` normally and `revenuecat-webhook` with `--no-verify-jwt` (RevenueCat can't sign in; the function checks its own secret).

Expo (expo.dev > EverNest > Environment variables), for the preview and production environments: `EXPO_PUBLIC_REVENUECAT_IOS_KEY` = RevenueCat's public Apple key (`appl_…`). Then make a new TestFlight build, because purchases add native code.

After a purchase the app calls `plus-sync`, so Plus turns on at once; RevenueCat's webhook keeps `subscriptions` right after renewals, cancellations and refunds. Rows with source `gift` or `promo` are never touched by either.
