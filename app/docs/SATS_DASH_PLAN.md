# SATs Dash: plan (v2)

**Goal:** get Pip confidently to the expected standard (scaled score 100+), aiming for greater depth (110+), in the KS2 tests in May 2027. That is about 19 weeks from now. Scope: maths, reading and grammar/punctuation/spelling (GPS). Next, open Moorebrains to her school friends: they sign up, build an avatar, play, and appear on the leaderboard next to Pip.

**Source:** `sats-papers/`, which holds the 2016–2026 current-format papers, their mark schemes and text extracts (see its README). These are Crown copyright and for private home use; the reading texts are mostly third-party copyright too. See §7 on friends.

## Decisions so far

| # | Decision |
|---|---|
| 1 | **Claude marks open answers**, using a model provisioned in Azure (Microsoft Foundry), next to the app. A grown-up can override any mark. |
| 2 | **Laptop first.** Pip works on spare paper and types her answers in. There's no on-screen scribble pad yet. |
| 3 | **20 minutes a day**, plus a weekly mock paper in the run-up. |
| 4 | **I write new reading texts and questions ahead of time.** They're stored as JSON and reviewed on the checker page before use. |
| 5 | **Year 6 only for now**, so Elodie doesn't get SATs Dash. |
| 6 | **Look:** Dog Man-style comic around the edges, but **the question area looks like a real SATs paper**. |
| 7 | **Friends can sign up** (§7). |

---

## 1. What the papers give us

| Paper | Marks / time | Tags in the mark schemes | How we can generate new questions |
|---|---|---|---|
| Maths 1: arithmetic | 40 marks / 30 min | Curriculum code per question (e.g. `4C6b`) | **Fully by code:** each code is a family of calculations, with answers worked out exactly. |
| Maths 2 & 3: reasoning | 35 marks / 40 min each | Codes, often several per question | **Templates of real questions** with new numbers and contexts, diagrams drawn as SVG, answers computed. |
| GPS 1: questions | 50 marks / 45 min | G-codes and accepted answers | **Rule-based generators plus a sentence bank.** |
| GPS 2: spelling | 20 marks | 200 real words with sentences | **The Spelling Maze engine**, run in SATs format. |
| Reading | 50 marks / 60 min | 2a–2h, with acceptable and unacceptable answers | **Real texts first, then texts I write**, with questions matching the real domain split (2025: 2a 8, 2b 16, 2c 4, **2d 20**, 2e 2, 2f 2, 2g 3, 2h 3). |

The raw-mark to scaled-score tables (2016, 2018, 2019, 2022–2024) let us show an estimate like **"about 104"** after each mock paper.

## 2. The question bank (built once, offline)

The script `scripts/sats/ingest.ts` turns the text extracts into `app/data/sats/*.json`: one record per question. Each record holds the subject and domain codes, marks, question type (number, tick, circle, match, order, insert-punctuation, rewrite, short-text, explain, table, multi), the question text and options, the answer, and the mark-scheme lines (award, accept, reject). Some questions also need a diagram, a worked method, or a link to their reading text. Maths diagrams are cropped from the PDFs with poppler (`brew install poppler`). Older years lay the codes out differently, so each needs its own parser.

A grown-ups checker page, `/sats/bank`, shows each question next to its page crop so anything read in wrongly can be fixed or excluded. Generated and authored questions get the same tags. Generated maths answers are always worked out in code.

## 3. The game: SATs Dash

### The look

- **Around the edges: Dog Man-style comic**, matching the hub. It's hand-drawn and wobbly, with marker panels, doodles and sound effects.
  - The header strip shows the mode, a timer drawn as a comic stopwatch, and her avatar running along a drawn track, with a dotted "ghost" of her personal best.
  - Correct answers set off a POW! burst in the margin; streaks get a cheer from the avatar.
- **The question area: a real SATs paper.**
  - White A4-proportion pages with a thin black border and plain sans-serif text (SATs papers use a clear, Arial-like font).
  - Question numbers sit in the left margin.
  - Instructions are bold and match the real wording: "Tick **one**.", "Circle…", "Show your method".
  - The real answer formats: "**1 mark**" in the right margin, answer boxes, dotted answer lines, and tick boxes.
  - In maths, the shaded "Show your method" box.
  - Reading opens the text as a booklet on the left, with the answer booklet on the right.
- **During a mock paper the comic edge dims** so it feels like the real thing. A "pencils down" moment ends it.

### Modes

| Mode | What | Length |
|---|---|---|
| **Daily Dash** | Mixed questions picked by the trainer (§4), mostly her weakest domains. Daily target: ~20 minutes. | 20 min |
| **Arithmetic Sprint** | A freshly generated Paper 1: 10, 20 or the full 40 questions. | 8–30 min |
| **Topic Training** | Pick a strand, then work up a short ladder of harder questions. | 5–15 min |
| **Spelling Paper** | 20 SATs-style words, read aloud, filled into gapped sentences. | ~15 min |
| **Reading Room** | One text and its questions, untimed or at real pace. | 15–25 min |
| **Mock Paper** | A full real or generated paper under exam timing, then marking, a scaled-score estimate and questions to review. | 30–60 min |

**Answer inputs:**
- a number entry that handles fractions, decimals, remainders and units;
- tick, circle and tick-one boxes;
- drag to order and drag to match;
- tap a gap to insert punctuation;
- text lines for written answers;
- table cells.

Working out happens on paper. For 2-mark arithmetic questions, a correct answer earns both marks, as in the real test. After answering, she sees the formal method step by step.

**Rewards:**
- Points into the shared wallet for every mark: `earn(id, 'sats', ref, points)`.
- Bonuses for streaks, beating her ghost, and finishing a mock.
- A badge for each domain.

## 4. The trainer

- **Mastery per domain:** an Elo-style rating for each curriculum code, G-code and reading domain, which drops again if a topic goes unpractised.
- **Choosing questions:** by how far she is from mastering each domain, times how often that domain appears in the real tests.
- **The daily 20 minutes:**
  - roughly 8 minutes of arithmetic or GPS warm-up;
  - 10 minutes on her weakest topics;
  - 2 minutes of review of earlier mistakes.
- **Timetable:**
  - weeks 1–12: build skills;
  - weeks 13–17: one mock paper a week;
  - weeks 18–19: light revision.
  - A countdown on the hub.
- **Grown-ups dashboard** (comic style): predicted scaled score per subject, the weakest domains, a curriculum heat map, mock-paper history, and "go through these together".

## 5. Marking with Claude on Azure

- **Automatic marking:** numbers, ticks, circles, matches, ordering and punctuation are marked exactly in code. That covers roughly 80% of maths and GPS questions.
- **Claude marking:** the open answers. That means "explain", "give two…" and the 2–3-mark reading questions, plus any short GPS or maths answer that doesn't match the key exactly.
- **Setup:**
  - **Model:** **Claude Opus 5.5** (`claude-opus-5-5`) on a Microsoft Foundry deployment **hosted on Azure**, so it sits next to the app. Opus 5.6 is only on Anthropic-hosted Foundry deployments.
  - **Client:** the official `@anthropic-ai/foundry-sdk` (`AnthropicFoundry`), called from a SvelteKit server route. The key and resource name are app settings, never sent to the browser.
  - **The request:** a fixed system prompt with the marking rules, then the reading text, then that question's mark scheme. Those three are cached, because every question on a text shares them. Pip's answer goes last.
  - **The response:** structured output in this shape: `{ marks, maxMarks, matched: 'award'|'accept'|'reject'|'none', reason, feedback }`. `reason` is for grown-ups; `feedback` is one kind, child-friendly sentence such as "Good! Now say *why* she felt nervous."
  - **Effort:** `low`, since this is classification-style work. Raise it only if spot checks show mistakes.
- **Safety net:** check `stop_reason`. A refusal or failed output falls back to "a grown-up will mark this" and is queued on the dashboard. Every mark can be overridden there, and overrides are logged so the prompt can be tuned.
- **Cost:** about a penny per answer marked, so 15–25p for a full reading paper and a few pence for a daily dash. These are Foundry's standard API rates, billed through Azure.
- **Before going live:** build a test set of ~100 real answers marked by hand against the official schemes. Check Claude agrees with the official mark on 90% or more.

## 6. Build phases

| Phase | Deliverable | Size |
|---|---|---|
| **0. Ingest** | The question bank for arithmetic, GPS and spelling, plus the checker page. | M |
| **1. Accounts and leaderboard** | Sign-up, logins, households, and the leaderboard (§7). Done early, because adding it later means more rework. | M |
| **2. Dash MVP** | `/sats` with the comic frame and the paper-style question area, Daily Dash, Arithmetic Sprint and GPS, the generators, mastery tracking, points, and the hub chapter turned on. | L |
| **3. Spelling paper** | The SATs-format spelling paper. | S |
| **4. Reading and Claude marking** | The Reading Room, real texts, the Foundry marking route and the test set, then the first texts I've written. | L |
| **5. Maths reasoning** | Cropped past questions, templates with SVG diagrams, and table and multi-part inputs. | L |
| **6. Mocks and dashboard** | Timed mock papers, scaled-score estimates, the grown-ups dashboard and the countdown. | M |

Each phase gets a smoke test and generator unit tests.

## 7. Friends: sign-up, avatars and the leaderboard

### Who can join, and how
- **Invite-only.** You create invite links in the Grown-ups panel (`/join/<code>`, single-use, expiring after 14 days) and send them to the friend's parent.
- **A parent completes sign-up:**
  - the child's first name or nickname (no surname, no photo);
  - school year;
  - a consent tick for the privacy note;
  - optionally, an email address for login resets.
- **You approve new names** before they appear on the leaderboard.
- **Each child then:** chooses a colour, builds their avatar in the Style Studio, and sets a **picture password** (pick 4 of 12 emoji). That's easier for kids than typing a password. It's stored hashed and rate-limited.

### Login
- The current single family password, from `hooks.server.ts`, becomes per-child sessions: a long-lived httpOnly cookie on that laptop or tablet.
- The "Who's playing?" screen shows the avatars that have logged in on that device. Each one needs its picture password.
- Your grown-up account can see everyone, reset picture passwords and remove accounts.

### Data model
- **New tables:**
  - `households`: Moore, and each friend's family;
  - `invites`;
  - `sessions`.
- **Changes to `players`:**
  - add `household_id`, `pin_hash`, `approved` and `created_at`;
  - the word lists and Maze settings come from school year by default.
- Pip and Elodie become the first household; their existing progress and points are kept.
- **The Spelling Maze** is a team game, so each household gets its own Maze games.
- **SATs Dash** is per child; Year 6 only for now.

### The board
- A comic-style **leaderboard** on the hub: everyone's avatars, with **points this week** and **all-time**, plus a "SATs Dash streak" column.
- Names shown are first names or nicknames only. No chat, and no text from one child is ever shown to another.
- It resets weekly, so newcomers can top it. There's also a "most improved" award.

### Things to know
- **Copyright:** the real past papers are licensed for private home practice, and the reading texts belong to their publishers. Recommendation:
  - real past papers stay for the Moore household;
  - **friends get the generated and authored questions only**, which are nearly as good once phases 2–5 are built.
- **Children's data:** collect the minimum (above). Add a plain-English privacy note, and the ability to delete an account and its data on request. Keep data in a UK Azure region.
- **Cost:** Claude marking grows with the number of children: about a penny per open answer. Daily limits per child keep it predictable.
