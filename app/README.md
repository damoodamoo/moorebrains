# SATs Cats

A collection of learning games for Pip (Year 6) and Elodie (Year 2). The hub at `/` is a hand-drawn comic-book front page. For Year 6 players it is SATs Dash's front page (Daily Dash, Arithmetic Sprint, Problem Solver, Grammar Gym, Reading Room, the SATs countdown and the Most Wanted villain wall), with the Spelling Maze as an icon in the bottom-left corner. Everyone else gets the game list. Every game pays points into one shared wallet, which they spend on their avatars in the Style Studio.

| Game | Where | What |
|---|---|---|
| The Spelling Maze | `/maze` | Timed 3D spelling rooms and the Dome, inspired by adventure game shows. |
| SATs Dash | `/sats` | KS2 SATs practice for Year 6 (see below). |

## Code layout

- `src/routes/+page.svelte`: the SATs Cats hub. Year 6 gets the SATs Dash modes (data from `overview()` in `src/lib/server/sats.ts`); everyone else gets the games listed in `src/lib/games/registry.ts`.
- `src/routes/maze/**` and `src/routes/api/maze/**`: the Spelling Maze, including its Parents panel (`maze/+layout.svelte`).
- `src/routes/avatar/**` and `src/routes/api/avatar`: the shared Style Studio.
- `src/lib/server/db.ts`: the shared database connection, players, looks, purchases, and the **points ledger** (the `earnings` table).
- `src/lib/server/spelling.ts`: the Spelling Maze tables and logic.

**Players and sign-in:**
- **The app password** (`APP_PASSWORD`, in `src/hooks.server.ts`) is the front door. Share it with friends' families yourself.
- **Behind it, `/who` asks "Who's playing?"**
  - Players already on this device are a tap away.
  - Others sign in with their nickname and a **picture password** (4 of 12 emoji, stored hashed, with a 1-minute lockout after 5 wrong tries).
  - New players join at `/join`. They choose a nickname, school year, colour and picture password; no personal data is collected.
- **Households:** each new player gets their own. The Spelling Maze, the Style Studio and the Grown-ups panel only show your own household (Pip and Elodie are `moore`).
- **The Board** on the hub ranks everyone by points earned this week.
- **Grown-ups → Players** lists every account. From there you can reset a picture password or remove a player and all their data.
  - **In production, set `GROWNUP_PASSWORD`.** Without it, anyone counts as a grown-up. That would let someone sign in as Pip or Elodie before they've chosen their picture passwords.
- Code: `src/lib/server/auth.ts` (signed device and player cookies), `src/routes/who`, `src/routes/join`, `src/routes/api/who`, `src/routes/api/grownup`.

**SATs Dash** (`/sats`, Year 6 only; plan in `docs/SATS_DASH_PLAN.md`):
- **Modes:**
  - **Daily Dash** (~20 minutes): an arithmetic warm-up, then her weakest topics, then questions she got wrong before.
  - **Arithmetic Sprint**: 10, 20, or a full 36-question Paper 1.
  - **Grammar Gym**: 15 grammar and punctuation questions.
  - **Topic Training**: 8 questions on one topic, getting harder as she goes.
- **Look:** comic style around the edges. The question area looks like a real paper, with the number in the margin, "Tick **one**.", answer boxes, stacked fractions and "1 mark".
- **Questions** come from three places:
  - past papers, which only the Moore household sees;
  - the generators in `src/lib/sats/gen/` (every arithmetic topic code, and 46 grammar G-codes);
  - all of them converted into one shape, `src/lib/sats/q.ts`.
- **Marking** happens on the server (`src/lib/sats/marking.ts`), and the browser never gets the answers.
- **Mastery:** each topic gets an Elo-style rating (`src/lib/server/sats.ts`). Weak, rarely seen or rusty topics, weighted by how often they appear in real papers, come up more often.
- **Points:** 5 per mark, +20 for finishing a run, and +15 for beating your ghost (your best run of the same kind, shown racing you along the track).

**SATs question bank** (built for SATs Dash; see `docs/SATS_DASH_PLAN.md`):
- **Building it:** `node scripts/sats/ingest.ts` builds `data/sats/*.json` from the past papers in `../sats-papers` (add `--no-images` for the JSON only, or `--force` to re-render every picture). Pictures are rendered with pdf.js in headless Chrome. `npm test` then checks the bank: question counts, mark totals, and that every arithmetic answer recalculates correctly.
- **Reviewing it:** grown-ups can check every question at `/sats/bank`.
- **Copyright:** past-paper content is Crown copyright and for home use only. The pictures live in `data/sats/img`, not `static/`, and are only served (`/sats/img/...`) to the Moore household or a grown-up. Friends will get generated and authored questions only.

**Adding a game:**
1. Add the game to `GAMES` in `src/lib/games/registry.ts`, and its id to `GameId` in `src/lib/server/db.ts`.
2. Give it routes under `src/routes/<id>/`.
3. Pay players with `earn(playerId, '<id>', ref, points)`. `ref` makes each payout happen only once, for example `'dash:42'`.

# The Spelling Maze

## Play

```bash
npm install
npm run dev -- --open
```

Open it in Chrome or Safari on the laptop, with the sound on. Progress is saved in `data/spelling.db` (SQLite).

## How a game works

1. **Start a new game** on the home screen. A game is **6 rooms** shared between the players, then the Dome.
2. On the **3D map**, pick any room, then pick who goes in. The words come from that player's own lists.
3. In the room: **5 minutes, 10 spellings** hidden around a 3D room. Drag or use the arrow keys to look around (up and down too). Click a glowing object to open its spelling. Each one is spoken and used in a sentence.
   - Pip types the letters. Elodie taps letter tiles (she can type too).
   - 3 wrong tries locks a word, shows the right spelling and brings it back later.
   - Clues cost time: 🔍 reveal a letter (−15 s), 🔦 light the torches to show faint hidden objects (−10 s).
   - Once all 10 are done the exit opens. Escape with enough right (Pip 8, Elodie 7) to win a **crystal**.
4. Between rooms there's an **exercise break**: star jumps, ducking under the table, spinning round…
5. **The Dome**: each crystal = 5 seconds. Real and misspelt words fall. Click the correct ones (+10) and avoid the wrong ones (−5).

Grown-ups: **/maze/progress** shows words secure, the trickiest words and recent mistakes.

## How the words are chosen

Each player has their own review boxes (0–5) per word. A room is filled with struggling words first, then reviews that are due, then new words. No word repeats for the same player within a game. Easy puzzle types (choose, unscramble) can only move a word up to box 2; it needs gaps (box 3) or a full spelling to go higher. A word counts as "secure" at box 4+.

Word lists, tricky bits and sentences are in `src/lib/words/data.ts`. Edit them and restart, and the database re-syncs.

## Puzzle types

Each room mixes at least two kinds of puzzle, weighted by how well the child knows each word:

- **Fill the gaps**: the tricky letters are missing.
- **Spell the whole word**: for Pip, a single text box with no length hint, as in the SATs.
- **Choose**: pick the correct spelling (Pip gets 5 options, Elodie 3).
- **Unscramble**: tap the word's letters in order.

A room scores up to 100: 10 for each word right first time with no clue, 5 for each word solved in the end. **Hall of Fame** (`/maze/scores`) charts each child's room scores by date.

## Parents panel

The **👪 Parents** tab on the left edge opens behind a times-table question. Paste the week's spellings there, one per line, optionally as `word | sentence`, and pin them to a room for a child. Up to 10 per room; pinned words always appear in that room and show a ⭐. Words that aren't in the list yet are added. The panel also has the voice picker and speed control.

## Style Studio (avatars)

Each child designs their own character at `/avatar`, which is linked from the hub, the Maze menu and the map. They can drag to spin the character and play Ride!, Wave, Cheer or Dance. On the map, the "Who's going in?" picker shows each girl on her chosen ride.

**Points**
- Points are shared across every SATs Cats game. Each finished Maze room pays its score, and each finished Dome pays the team score to everyone who played in that game. These payouts are recorded in the `earnings` table by `syncEarnings()` in `spelling.ts`.
- Her **lifetime total** unlocks items; her **balance** (earned minus spent) pays for them.
- Prices and unlock levels are in `src/lib/avatar/catalog.ts`.

**Trying things on:** anything can be tried on, even locked items. A look only saves if she owns everything in it. The server checks this in `saveLook` and `buyItem` in `src/lib/server/db.ts`.

**The character** is a 2D comic drawing, built as layered SVG in the hub's hand-drawn style: wobbly marker lines, animal-head mashups and two-frame poses. Everything lives in `src/lib/avatar2d/`:
- `index.ts`: stacks every layer of a look into one SVG.
- `head.ts`, `body.ts`, `extras.ts` and `rides.ts`: the parts.
- `ink.ts`: the marker style.

The view is `src/lib/components/AvatarView2D.svelte`. Its `snapshot()` gives the portrait shown on The Board.

**Previews**
- **One look:** while the dev server runs, open `/avatar/lab?look={json}&anim=ride`. Or run `node scripts/lab.mjs out.png '{"hair":"hair-bob"}' idle` to save a screenshot.
- **Many looks at once:** `node scripts/clothes-sheet.mjs out.png '[{…},{…}]'` renders a contact sheet of chosen looks. `node scripts/avatar2d-sheet.mjs` draws every item.

## 3D graphics

The map and rooms are rendered with three.js, using photo-scanned models, textures and HDRI lighting from [Poly Haven](https://polyhaven.com) (all CC0, free for any use). They live in `static/assets/`. To re-download them, or to fetch new ones after editing `src/lib/three/manifest.json`, run:

```bash
npm run assets   # downloads from Poly Haven and compresses (meshopt + WebP); skips anything already present
```

Each zone has its own treasures, so a challenge might be a vase, a pipe wrench, a moon rock or a war hammer. Everything in a room reacts when clicked: gears spin, banners flap, steam vents puff, the fire pit flares and the chandelier swings. Solved treasures turn to gold.

- `src/lib/three/kit.ts`: renderer, PBR materials, flames and particles
- `src/lib/three/room.ts` and `src/lib/three/decor.ts`: the rooms
- `src/lib/three/map.ts`: the map

For visual checks, `node scripts/shots.mjs /tmp/shots [room-id|map …]` saves screenshots.

## Music

All music and sound effects are original, synthesised live in the browser (`src/lib/audio/music.ts`). To use your own recordings, add `maze.mp3`, `room.mp3` or `dome.mp3` to `static/audio/`. The 🎵 button mutes everything.

## Development

```bash
npm test          # unit tests for the word engine and seed data
npm run smoke     # full browser play-through on a throwaway database (needs Chrome)
npm run check     # type check
```

Reset all progress: stop the server and delete `data/`.
