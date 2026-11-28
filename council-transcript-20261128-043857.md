# LLM Council transcript — 2026-11-28 04:38

Council: Default · Chairman: The Chairman · Advisors: The Contrarian, The First Principles Thinker, The Expansionist, The Outsider, The Executor

## Original question

> What do y'all think of this apps interface, what screams ai to you? What would you immediately want to change

## Framed question

Critique the user interface of "Foot in the Door", an iOS app (Expo/React Native MVP) where door-to-door sales reps (solar, pest control, roofing, cleaning, pressure washing, window washing) practice by voice on AI homeowners, then get a scorecard showing where they lost the door. Beta goal: will D2D reps (often young, on their phones between shifts) come back weekly and eventually pay? Competitors: KnockCoach, Sales Parrot, CoachCraft.

The current interface was just redesigned: white background, Duolingo-inspired (tactile buttons with a darker bottom edge, thick lesson-style progress bar, tinted feedback panels that slide up), refined with an "unslop" pass (one neutral palette, a single front-door blue accent, green/red only for outcomes, sentence case, Nunito). Signature elements: every AI homeowner gets an illustrated painted front door with a house number; "Coach Rae", a flat cartoon field trainer, asks onboarding questions in speech bubbles and delivers the one tip on the scorecard. Home = big door + Random/Easy/Medium/Hard chips + one big Knock button + a drills row. Knock screen = homeowner line in a speech bubble over the door, big blue mic button with waveform, milestone bar (past the brush-off → real concern found → booked). Scorecard = "No. 89 booked", three colored stat tiles, coach tip, who-you-met card, patience chart, you said / try instead, score breakdown. Also Drills, Progress, Settings.

Advisors reviewed two screenshot sheets (council-app-1.png, council-app-2.png) captured from the web build with mock data. At stake: whether real reps trust it, find it credible and fun enough to return weekly, and whether it reads as a distinct product rather than a generic AI template or a Duolingo clone.

Facilitator's note given to peer reviewers and the chairman: the screenshots came from a headless browser that denied the mic, so the app fell back to typing; real installs default to hands-free voice. The three scrolled-scorecard frames were identical because the capture script's scroll failed.

## Advisor responses

### The Contrarian

The fatal flaw: this is a voice app whose UI trains people to type. The knock screen's primary control is a "Say something / Send" text field with "Use my voice" demoted to small grey text below it. Onboarding offers "Not now, I'll type" right under the mic permission. Settings shows "How you talk: Type". The drill answer is a text box with "Use my voice next time." The path of least resistance is texting a door — which skips the entire hard part of the job: saying words out loud under pressure. Reps will score well typing, freeze on a real porch, and conclude the app doesn't work. Kill typing or bury it as an accessibility option.

Second: the homeowner is a door. On the knock screen there's one bubble — "Who are you with?" — floating above ~200px of empty white. Nobody feels nervous talking to a door. Linda, 62, retired teacher, suspicious of salespeople, only appears after the call, on the scorecard. Put her on screen during the conversation.

Third, the numbers don't survive scrutiny. The scorecard says "No. 89 booked" in big green, then 72/100 — so did I win or not? "You talked 62%" with no verdict; in D2D that's probably too much and the tile doesn't say. Progress shows a 100% approval rate after one knock against a 50% goal — real D2D reps book at a fraction of that and will notice instantly. "Approval rate" instead of sets/close rate tells me nobody from the field wrote this.

Vibecoded tells: the unexplained flag "1/3" and green-check "100%" on home are Duolingo badges cargo-culted; the amber "Okay answer" panel is Duolingo's feedback sheet nearly verbatim; Progress is four stat tiles plus a one-bar chart for n=1, which looks hollow; Coach Rae has one pose everywhere; the half-dark No. 89 door reads as a rendering glitch.

Immediate change: the scorecard promises "where you lost the door," yet that's below the fold — the sticky "Knock on the next door" button covers the "you said / try instead" card, visible only as a clipped yellow strip. Lead with the loss moment, not the trophy.

### The First Principles Thinker

You're asking "does it look vibecoded?" That's not the question that decides whether reps trust this. Reps judge credibility on one thing: does this feel like real doors? Right now the numbers say no, and no palette fix will hide it.

Look at Progress: "1 Doors knocked, 1 Doors booked, Approval rate 100% of 50%." Settings sets a weekly approval goal of 50%. Real D2D reps set maybe 1–5 doors out of 100. A 50% goal tells a working rep within ten seconds that whoever built this has never knocked. Same with Linda: "Hard," "suspicious of salespeople," books Thursday at 4 after two exchanges and scores 72. That's a participation trophy. The Duolingo framing — lessons, "Okay answer," progress bars filling — assumes every unit should end in success. D2D is the opposite: the core skill is absorbing 40 slammed doors and still knocking the 41st.

So rebuild the loop around the real job:

1. The unit is a shift, not a door. "Run a block: 10 doors, 6 minutes." Most brush you off fast, a few open, maybe one books. Track contacts, conversations, sets, time per door — the metrics their managers already use. That's what makes the scorecard legit.
2. The knock screen is the product, and it's mostly empty white space. The conversation is two bubbles below a small door. Show the live exchange and a brush-off counter; cut the chrome.
3. Question who pays. Young reps between shifts rarely pay for training; owners and sales managers do. "Will reps pay weekly?" may be the wrong beta question — test whether a manager pays to see their crew's block results ranked against each other. D2D runs on team competition. A crew leaderboard beats Coach Rae for retention.

The door art is charming; keep it. Fix what's true before polishing what's pretty.

### The Expansionist

Your best idea is buried. The painted door with a house number is a genuine asset, and right now it's a static placeholder — No. 89 is the same blue door with a dark slab next to it on the knock screen, the result panel, and the scorecard. Make that door the product's currency. Every homeowner you beat becomes a door on your street. The Progress screen shouldn't open with a four-tile stat grid ("1 Doors knocked," "1 Drills today") — that's the most templated screen in the app. It should be a street: your territory, booked doors painted, slammed doors grey, Hard doors with storm shutters. D2D reps already think in streets, turf, and doors per hour. Give them a street they're proud of and want to screenshot, and you've built retention and a share loop in one image. No Duolingo clone has that.

Second missed upside: the scorecard reads like a report card, but a rep's real status is the number they post in the team group chat. "No. 89 booked · Free inspection Thursday at 4pm" is a brag line. Give it a share card — door, outcome, score — and you get organic distribution through crews who knock together.

Third: Coach Rae is wasted in speech bubbles. Rae should be a voice that grades you out loud with personality, like the field trainer riding with you in the truck between streets. The weekly return hook is "Rae's debrief," not a reminder toggle.

Fourth: the onboarding industry grid (Solar, Pest control, Roofing…) is a B2B wedge in disguise. "I own the business" users are managers. Ship a "send this door to my team" path now; that's who pays.

The stat tiles, goal bars and "Okay answer" panel are generic — fine for now. Pour the craft into doors and the street.

### The Outsider

I don't know your industry, so here's what confused me as a first-time user.

Things I couldn't parse:

- "No. 89 · Linda" — I thought 89 was a score, a level, or a queue position before I figured out it's a house number. It's the headline on the knock screen and on the scorecard ("No. 89 booked") with no explanation. The door art also has a tiny "89" badge above it, and a "30" on home — and I don't know what that little knob-and-pill icon is. A doorbell? A timer?
- The milestone bar on the knock screen is a grey line with two faint ticks and no labels. The only place your concept appears ("past the brush-off, real concern found, booked") is invisible. I'd never know that's what it tracks.
- Scorecard tiles: "Homeowner: Medium" sits with the same weight as my score, so it reads like a grade I earned. "You talked 62%" — good? bad? Nothing tells me.
- The home header's "1/3" with a flag and "100%" with a check — 1 of 3 what? 100% of what? Even after reading Progress it doesn't land.
- Progress says "100% of 50%" after one knock, with one giant bar. That looks broken, not encouraging.

What feels AI-made: the door is the only thing with personality, and it's nearly the same door every time — paint color and number aren't enough. Everything else is white rounded cards with grey labels over bold text, repeated on every screen. Coach Rae looks like clip art — generic cap, clipboard, the same pose everywhere — not a field trainer with opinions.

What I'd change immediately:

1. Label the milestone bar live during the knock and show where it stopped on the scorecard. That's your product; make it the headline instead of the house number.
2. Say "House 89" or "Linda's door" in plain words.
3. Kill or label every unexplained icon.
4. Hide percentages until there's enough data for them to mean something.

### The Executor

Monday morning, the problem isn't the paint — it's that the core action is hidden. You're selling voice practice, but the knock screen's primary control is a "Say something / Send" text field, with "Use my voice" in tiny grey text below. Settings shows "How you talk: Type". The drill says "Use my voice next time". Every screen I see defaults to typing. A rep who types three doors has used a chatbot, not roleplay, and won't come back. Fix order:

1. Knock screen: make the mic the default. A big mic button where the text field is now; typing becomes a small link. There's also ~200px of dead white space between "Your turn" and the speech bubble — use it for a live transcript or the milestone labels. The milestone bar is three unlabeled ticks; nobody knows what "past the brush-off" means.
2. Scorecard: unstick the footer. The "Knock on the next door" bar covers the "you said / try instead" card — I can see its yellow edge peeking out in all three scroll shots. That card is the actual lesson, and it's buried. Move the coach tip and "try instead" directly under the title, ahead of "who you met". Also add a target to "You talked 62%" — good or bad?
3. Fix the scroll screenshots: all three scorecard frames are identical. Either scroll is broken in the web build or the capture script is. Verify before the next review; we're critiquing screens nobody has seen.
4. Progress empty state: one knock gives a "100%" headline and a single tall bar. That reads as fake data. Below 5 knocks, show "Knock 4 more to see your trend" instead of a chart.
5. Home header: "1/3 ✓100%" is cryptic. Write "1 of 3 knocks this week".
6. Onboarding: cut screens 2 and 3. Ask role later; show the privacy note inline with the mic permission prompt. Get from Continue to the first door in two taps.

The doors and Rae are fine for now. Ship 1 and 2 this week, then put the build in front of five real reps instead of another polish pass.

## Peer reviews

### Reviewer 1

1. Strongest: E — the only response that connects the UI to the beta question (weekly return, payment) with field-credible evidence a rep would notice in seconds: a 50% approval goal vs real rates of roughly 1–5 per 100, and a "Hard" Linda booking after two exchanges scoring 72. Its prescriptions (block/shift unit, crew results sold to managers) follow from that diagnosis. A is the best pure first-time-user audit (unlabeled milestone bar, "No. 89" read as a score) but stays surface-level.
2. Biggest blind spot: C (B close behind). C's "fatal flaw" — the UI trains typing — rests on what the facilitator said is a capture artifact; voice is the default in real use. B makes the same mistake as its #1 fix and lists "fix the screenshot pipeline" even though the facilitator already explained the scroll failure. The onboarding "Not now, I'll type" escape hatch is still a fair point; "Settings: Type" is probably the same fallback.
3. All missed: the voice experience itself. No screenshot showed hands-free mode, yet that is the product. Nobody asked about latency, turn-taking, interruption, audio/haptic cues for "your turn", whether the screen matters if the rep isn't looking at the phone, or transcription accuracy feeding "you said / try instead". Also the weekly return trigger itself — notifications, streaks, session length. The council should demand a recorded real voice session before more verdicts.

### Reviewer 2

1. Strongest: E. Only it ties the critique to whether reps will return and whether anyone will pay, and it identifies what would actually lose them. A 50% approval goal and a "Hard", suspicious homeowner booking after two exchanges are credibility failures a real rep spots in seconds; no polish fixes that. Its two moves (practice by block/shift; crew rankings for managers) follow from the problem, not from taste. C reaches the same numbers problem; A's first-time confusion audit is the best quick-fix list.
2. Biggest blind spot: C (B close behind). C's "fatal flaw" was a side effect of the capture — the headless browser denied the mic. B makes typing its top priority and asks to "fix the screenshot pipeline", which helps no user. Some evidence may hold (the onboarding "Not now, I'll type"), but both built the headline on a test artifact. D's opposite gap: it dreams up features (a street, share cards) while skipping visible bugs.
3. All missed: this is a voice product and nobody judged the voice. Response latency, interrupting mid-sentence, how real the AI voice sounds, transcription errors, using it one-handed with earbuds between real doors, noisy outdoor sound — these decide weekly return. Static screenshots can't show any of it. Ask for a recorded live session, or timings from one, before ranking visual fixes.

### Reviewer 3

1. Strongest: E. Only it judges the UI by whether reps will trust it, and trust decides weekly return and payment. Concrete field evidence: a 50% approval goal against real rates of 1–5 per 100; a "Hard" suspicious homeowner booking after two exchanges and scoring 72; Duolingo's "every unit is a win" clashing with a job built on rejection. Its fixes match the beta goal: block/shift as the unit, the live exchange on the knock screen, crew results for managers. A is the most useful first-time audit but covers surface only.
2. Biggest blind spot: C (B close behind). C's "fatal flaw" is the primary text field, which the facilitator note says only appeared because the mic was denied; "Settings: Type" is probably the same fallback. B leads with the same mistake and spends a priority slot on the screenshot pipeline. C's valid points (onboarding "I'll type" escape hatch, lead with the loss) get buried under a wrong headline.
3. All missed: nobody reviewed the real product — a voice conversation. Latency, interrupting or talking over the homeowner, turn-taking cues, what the screen shows while the AI speaks, noisy places, AirPods, practicing in a car between doors. And whether the AI's scoring is accurate or fair — one bad "you said / try instead" loses a veteran rep faster than any visual tell. Get a capture with the mic allowed, or a recording of a real voice session, before ranking fixes.

### Reviewer 4

1. Strongest: E. Only it ties the interface to whether reps return weekly and pay, with evidence a rep would notice: a 50% approval goal, and a "Hard", suspicious Linda who books after two exchanges and scores 72 — both show the builder has never knocked. Its point that D2D is about absorbing rejection, which the Duolingo "every unit is a win" frame works against, is the deepest insight. Two concrete remedies: block/shift as the unit; crew results sold to managers. D shares the retention instinct but leans on gamification rather than credibility. A is the best clarity audit.
2. Biggest blind spot: C (B close behind). C calls typing its fatal flaw, but the text field is a fallback because mic permission was denied; the "Type" setting and the typing drill may come from that too. B makes the same mistake as #1, and #3 spends effort on the capture script. Neither critiques the real mic-first knock screen. C's other points (Linda off-screen, unclear win state, lead with the loss) still hold.
3. All missed: the voice experience itself — how fast the homeowner replies, interruption in both directions, what happens when speech recognition is wrong, AirPods/car/outdoors/eyes-off use. Also trust in the score (every grade should link to the exact transcript moment) and measuring the beta (how many reps return each week, how long a first session takes before it pays off).

### Reviewer 5

1. Strongest: E. It answers the beta question the user asked: will reps return weekly and pay? Specific, hard-to-dismiss evidence: a 50% approval goal when real reps book roughly 1–5 per 100; a "Hard" Linda booking after two exchanges scoring 72; the Duolingo frame assuming every unit is a win when the real skill is absorbing rejection. It turns that into structural fixes: block/shift as the unit, a live exchange plus brush-off counter on an empty knock screen, manager-paid crew rankings. A is the best on legibility but stays cosmetic.
2. Biggest blind spot: C. Its fatal flaw comes from the capture setup (mic denied → typing fallback), which the facilitator explained. The onboarding option does exist, but the rest is likely the fallback. "Kill typing" would also strip a legitimate option for reps practicing in public or quiet places. B makes the same misread and spends a point on the screenshot pipeline.
3. All missed: the voice loop itself — reply time, interrupting mid-sentence, what the screen does while Linda speaks, how the rep knows they're heard, hands-free use with AirPods in a car, outside in sunlight, one-handed. Weekly return depends on a conversation that feels real in your ear, not on pixels. Nobody proposed measuring week-two return directly either.

### Anonymization map

- Response A → The Outsider
- Response B → The Executor
- Response C → The Contrarian
- Response D → The Expansionist
- Response E → The First Principles Thinker

## Chairman's synthesis

Facts supplied to the chairman alongside the counsel: the typing fallback and scroll failure were capture artifacts; the sticky footer does overlap content and "you said / try instead" is far down the scorecard; the user's PRD itself sets an example approval-rate goal of 50% and notes ~2% of real knocks become a sale; Door Rush (10 quick doors) is already planned for v1.1; team plans and manager dashboards are out of scope for v1.

### Where the Council Agrees

- **The door is the one thing with real personality, and the rest looks templated.** Everything else is white rounded cards with a grey label over bold text, repeated. This is the main thing that reads as vibecoded. The specific tells:
  - unexplained Duolingo badges on Home ("1/3" flag, green-check "100%")
  - an amber "Okay answer" sheet lifted almost exactly from Duolingo
  - four stat tiles and a one-bar chart after a single knock
  - "100% of 50%" on Progress, which looks broken
  - Coach Rae in one clip-art pose
  - a half-dark open door that looks like a rendering glitch
  - an unlabeled knob-and-pill icon on the door art
- **The scorecard is in the wrong order.** The most useful content ("you said / try instead") sits under stat tiles, the coach tip, who-you-met and the patience chart, and the sticky "Knock on the next door" footer covers the bottom of it. Lead with the moment you lost the door.
- **The win state is unclear.** "No. 89 booked" in big green next to 72/100 leaves the rep asking whether they won. "You talked 62%" gives no target or verdict. "Homeowner: Medium" has the same weight as the score, so it reads like a grade the rep earned. "No. 89" reads as a level or queue position.
- **The knock screen wastes its best space.** One speech bubble sits above about 200px of empty white. The milestone bar, the one place the product idea shows, is grey with unlabeled ticks. Linda (62, suspicious of salespeople) only appears on the scorecard, never during the conversation.

### Where the Council Clashes

- **Typing.** The Contrarian and the Executor led with "the app is typing-first." That was mostly a capture artifact: the headless browser denied the mic. What still holds is that onboarding offers "Not now, I'll type" right under the mic prompt, which invites people to skip voice. Keep typing as a quiet fallback for public or quiet places. Don't kill it.
- **Rebuild vs. ship.** The First Principles Thinker says the frame is wrong: Duolingo assumes every unit is a win, but door-to-door is a rejection job. The Executor says fix the order of things this week and get it in front of reps. Both are right at different speeds. The "block of doors" idea isn't a rebuild either: your PRD already plans Door Rush for v1.1. Pull it forward.
- **Who pays.** The First Principles Thinker and the Expansionist both see managers as the buyer (crew results, "send this door to my team"). Your PRD puts team features out of v1, and the beta is 20–50 free reps. Don't build dashboards. The 3% willingness-to-pay goal can be tested with a share card or a simple question.
- **Craft spend.** The Expansionist wants a street or territory view of your doors for Progress. The Contrarian wants the numbers made honest first. Honesty comes first. The street view is a good use of the door art once the numbers mean something.

### Blind Spots the Council Caught

- **Nobody critiqued the voice experience itself, which is the actual product.** Things nobody looked at:
  - reply latency (the PRD targets about 1.5s)
  - turn-taking and interruption cues
  - what the screen shows while Linda speaks
  - how the rep knows they're being heard
  - AirPods, car, outdoor and one-handed use
  - transcription errors
  - how realistic the voice sounds
- **Trust in the grading.** Every grade and every "try instead" should link to the exact transcript line it's about. One bad suggestion loses a veteran rep.
- **The realism numbers are your PRD's, not the UI's.** The PRD itself sets a 50% approval goal (wins ÷ knocks), yet it also says real reps get about 2% of knocks to a sale and that homeowners are tough even at Easy. A Hard, suspicious Linda booking after two exchanges and scoring 72 is the LLM prompt being too generous. A field rep will notice within minutes. A practice win rate can be higher than the field, but calling it "approval rate" and setting 50% signals that no one who has knocked doors wrote it.

### The Recommendation

**Fix now (this week):**

1. **Scorecard.** Make the headline where the door was lost on the labeled milestone bar ("Got past the brush-off → never found the real concern"). Put "you said / try instead" right under it, linked to the transcript line. Push stat tiles below. Fix the sticky footer overlap.
2. **Knock screen.** Put Linda (face, name, one-line mood) on screen. Label the milestone ticks and light them up live. Use the empty space for a live transcript and a "listening / Linda is talking" state.
3. **Kill the unexplained elements.** Remove or label the flag, the check badge and the door icon. Write "1 of 3 knocks this week." Say "Linda's door" or "House 89," not "No. 89."
4. **Honest numbers.** Under about 5 knocks, show "Knock 4 more to see your trend" instead of percentages. Give "You talked 62%" a target band. Retune Hard and Medium so booking takes real work. Rename "approval rate" to set rate and lower its goal.
5. **Onboarding.** Move "I'll type" out from under the mic prompt into Settings.

**Next:** pull Door Rush forward as the main mode. Measure week-2 and week-4 return directly. Add a share card. Leave manager dashboards and the street view until after the beta signal.

### The One Thing to Do First

Record five real voice sessions on a phone, with the mic allowed, ideally with actual reps. Watch for latency, turn-taking, transcription misses and whether the grades feel fair. Every visual fix above matters less than whether talking to Linda feels like a real door. You can't rank the fixes until you've seen that.
