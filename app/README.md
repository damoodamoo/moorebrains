# Moorebrains

A collection of learning games for Pip (Year 6) and Elodie (Year 2). The hub at `/` is a hand-drawn comic-book front page where they pick a game. Every game pays points into one shared wallet, which they spend on their avatars in the Style Studio.

| Game | Where | What |
|---|---|---|
| The Spelling Maze | `/maze` | Timed 3D spelling rooms and the Dome, inspired by adventure game shows. |
| SATs Dash | `/sats` | Coming next: KS2 SATs-style practice for Pip. |

## Code layout

- `src/routes/+page.svelte`: the Moorebrains hub. The games it lists come from `src/lib/games/registry.ts`.
- `src/routes/maze/**` and `src/routes/api/maze/**`: the Spelling Maze, including its Parents panel (`maze/+layout.svelte`).
- `src/routes/avatar/**` and `src/routes/api/avatar`: the shared Style Studio.
- `src/lib/server/db.ts`: the shared database connection, players, looks, purchases, and the **points ledger** (the `earnings` table).
- `src/lib/server/spelling.ts`: the Spelling Maze tables and logic.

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
- Points are shared across every Moorebrains game. Each finished Maze room pays its score, and each finished Dome pays the team score to everyone who played in that game. These payouts are recorded in the `earnings` table by `syncEarnings()` in `spelling.ts`.
- Her **lifetime total** unlocks items; her **balance** (earned minus spent) pays for them.
- Prices and unlock levels are in `src/lib/avatar/catalog.ts`.

**Trying things on:** anything can be tried on, even locked items. A look only saves if she owns everything in it. The server checks this in `saveLook` and `buyItem` in `src/lib/server/db.ts`.

**The character** is built entirely in code with Three.js. Everything lives in `src/lib/avatar/`:
- `body.ts`: the skinned skeleton and sculpted head, with the eyelids, lashes and mouth expressions.
- `kit.ts`: materials, the tube builder, and a verlet physics solver for hair, skirts, capes, scarves, ears and tails.
- `model.ts`: the animations and the leg and arm IK.
- `hair*.ts`, `clothes*.ts`, `extras*.ts` and `rides*.ts`: the wardrobe, which plugs in through `parts.ts`.

**Previews**
- **One look:** while the dev server runs, open `/avatar/lab?look={json}&anim=ride`. Or run `node scripts/lab.mjs out.png '{"hair":"hair-bob"}' idle` to save a screenshot.
- **Many looks at once:** `node scripts/clothes-sheet.mjs out.png '[{…},{…}]'` renders a contact sheet.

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
