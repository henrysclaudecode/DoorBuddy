# Foot in the Door (MVP)

Door-to-door reps practice on realistic AI homeowners by voice, then get a scorecard that shows exactly where they lost the door. This is the v1 beta MVP from the PRD, built to run in **Expo Go**.

- **App:** Expo SDK 58 + Expo Router (`src/`)
- **Backend:** Supabase Postgres + Edge Functions (`supabase/`). An LLM plays the homeowner and scores the knock: Google Gemini's free tier for testing, or Claude for the beta, switched with one setting. No AI keys ship in the app.

## What's in the MVP

| PRD area | MVP |
|---|---|
| Onboarding | Industry (6 packs + validated "Other"), role, mic permission, first knock (always Easy), no account |
| The knock | Knock button, Random/Easy/Medium/Hard (hidden until the scorecard), new persona every door (age, situation, mood, hidden concern, brush-off, 1 of 8 voices/accents), hidden patience, 5-minute impatience and 7-minute in-character close enforced server-side, knock/doorbell/footsteps/door/dog/TV sounds (can be turned off) |
| How a knock ends | Win only with a specific next step and a time; door closed, flyer or "maybe later" all count as a loss; walking away is a loss |
| How the user talks | Hands-free (end of speech detected from mic levels), hold-to-talk, or typing (homeowner still speaks, with captions) |
| Scorecard | Score out of 100 across 6 parts minus trust penalty, one fix, difficulty revealed, who you met with brush-off and real concern, patience timeline marked "you lost them here", exact line plus a better line, delivery stats, transcript, replay of your own audio when Save audio is on |
| Daily drills | 5 objection flashcards a day, 15-second spoken answer, rating plus example. Drills never count toward approval rate |
| Goals and history | Weekly knock and approval-rate goals, opt-in daily reminder (max 1/day, no streaks), knock list, weekly approval-rate and average-score charts |
| Privacy | Text transcripts and scores only; audio stays on the phone and is off by default; "Delete all my data" erases the phone and the server |
| Cost controls | Per-user weekly knock limit, 7-minute hard stop, per-turn token cap, rolling summary instead of resending long transcripts |
| Analytics | PostHog events for the 6 beta numbers, sent over HTTP so it works in Expo Go |

### Deliberate Expo Go trade-offs (vs. the PRD)

1. **Speech-to-text runs on the server.** Expo Go can't load native iOS speech recognition, so clips upload to the `transcribe` function (Groq Whisper by default, or OpenAI, behind an adapter in `supabase/functions/_shared/stt.ts`). On-device STT can return with a dev build.
2. **Homeowner voices use on-device iOS TTS** (`expo-speech`) behind a `VoiceAdapter` (`src/lib/voice.ts`). A hosted OpenAI TTS function is already in `supabase/functions/tts`, ready to wire up.
3. **No sign-in yet.** Each phone gets an anonymous Supabase user; history lives on the phone. Sign in with Apple/Google comes with the EAS dev build (Google sign-in doesn't work in Expo Go).
4. **No paywall.** The beta is free, per the PRD.

## Run it

### 1. Backend (Supabase)

You need the [Supabase CLI](https://supabase.com/docs/guides/cli) and a Supabase project (free). For a completely free setup, also get a **Gemini API key** (aistudio.google.com, free tier) and a **Groq API key** (console.groq.com, free tier, for speech-to-text). Note: Google may use free-tier content to improve its products, so practice with made-up pitches.

To switch to the paid beta setup later, set `LLM_PROVIDER=anthropic` with `ANTHROPIC_API_KEY`, and `STT_PROVIDER=openai` with `OPENAI_API_KEY`, then redeploy. No code changes.

```bash
supabase link --project-ref YOUR-PROJECT-REF
```

```bash
supabase db push
```

In the Supabase dashboard, turn on **Authentication → Sign In / Providers → Allow anonymous sign-ins**.

```bash
cp supabase/.env.example supabase/.env   # fill in GEMINI_API_KEY and GROQ_API_KEY
```

```bash
supabase secrets set --env-file supabase/.env
```

```bash
supabase functions deploy
```

### 2. App (Expo Go)

```bash
npm install
```

```bash
cp .env.example .env   # EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY
```

```bash
npx expo start
```

Scan the QR code with the camera on your iPhone and it opens in Expo Go (install Expo Go from the App Store first).

## Tuning

Edge Function secrets (see `supabase/.env.example`):

- `LLM_PROVIDER`: `gemini` (default, free) or `anthropic`.
- Gemini: `GEMINI_MODEL` (default `gemini-3.5-flash-lite`, minimal thinking for speed).
- Claude: `HOMEOWNER_MODEL`, `SCORING_MODEL`, `UTILITY_MODEL` default to `claude-opus-5-5`, homeowner turns at low effort. The PRD wants replies starting within ~1.5 s; if beta measurements miss that, point `HOMEOWNER_MODEL` at `claude-sonnet-5-5` or `claude-haiku-5-5`.
- `KNOCKS_PER_WEEK_LIMIT` (default 150)
- Homeowner content (objection seeds, moods, concerns, voices) is in `supabase/functions/_shared/content.ts`. Edit it there after the rep content review.

## Develop

```bash
npm run typecheck && npm test && npm run lint
```

Edge Function tests (Deno):

```bash
cd supabase/functions && deno test --allow-env tests/
```

## Layout

```
src/app/            screens (Expo Router): onboarding, (tabs)/{index,drills,history,settings}, knock, scorecard/[id]
src/components/     UI kit, Door, BarChart, pickers, goals card
src/lib/            api client, store (AsyncStorage), voice + sounds + mic/VAD, stats, content, analytics
supabase/migrations schema with RLS (hidden homeowner state never reaches the app)
supabase/functions  knock-start, knock-turn, knock-score, transcribe, validate-industry, drill-rate, tts, delete-account
```
