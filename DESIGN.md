# The Spelling Maze: Design Draft v0.2

A Crystal Maze–style spelling game for two players:

| Player | Age | Year | Goal | Word source |
|---|---|---|---|---|
| **Pip** | 10 | Year 6 | KS2 SATs SPaG (Paper 2 spelling) | Y3/4 + Y5/6 statutory lists, plus the KS2 spelling patterns (-cious/-tious, -ough, -ible/-able, silent letters, homophones…) |
| **Elodie** | 7 | Year 2 | KS1 confidence | Y1 + Y2 common exception words, plus Y2 patterns (-tion, -ful, -ly, `kn`/`wr`, -dge…) |

---

## 1. Core loop

```
Choose Pip / Elodie / Team ──► The Maze (3D aerial map, 4 zones round the Dome) ──► Pick a room
                                                                                     │
                ┌────────────────────────────────────────────────────────────────────┘
                ▼
     3D ROOM: 15:00 on the clock, 10 challenges hidden around the room
     ─ drag / arrow keys to look round; challenges sit on walls, floor and ceiling
     ─ click one → camera moves in → spelling puzzle opens (spoken + sentence)
     ─ word shown as blanks, or partially completed
     ─ solve all 10 → exit opens → win the CRYSTAL
     ─ clock hits zero → "LOCKED IN!" (unsolved words go to the practice pile)
                │
                ▼
     Room result ──► crystals pile up ──► THE CRYSTAL DOME (finale)
```

### The four zones (themes for rooms)
Modelled on the show's zones; each zone is a visual skin *and* a word family, so the map doubles as a curriculum map.

| Zone | Look | Pip's rooms (examples) | Elodie's rooms (examples) |
|---|---|---|---|
| **Aztec** | sandstone, torches, jungle | Tricky Y5/6 list A–H | "Door, floor, poor" family |
| **Industrial** | rivets, pipes, steam gauges | Suffixes: -cious / -tious / -cial / -tial | -ful / -less / -ly |
| **Futuristic** | neon, glass, hum | Silent letters & -ough | `kn` / `wr` / `gn` |
| **Medieval** | stone, banners, candlelight | Homophones (aloud/allowed, affect/effect) | Y2 common exception words |

### Play modes
- **Solo:** Pip or Elodie alone; all 10 challenges are theirs.
- **Team:** one shared room. Each challenge has a 🦊/🦄 badge for whose word it is (e.g. 6 for Pip, 4 for Elodie, from their own lists). The crystal belongs to the team, so they have to help each other find challenges. Pip can be the "spotter" for Elodie's hidden ones.
- Crystals and progress are tracked per player *and* per team.

### 3D rooms
- Panoramic: you stand in the middle of an 8-sided room and look around (drag, arrow keys). There's no walking, so it stays simple and doesn't cause motion sickness.
- Challenges are themed props (a sun stone, an urn, a snake statue, a chest on the floor, a bat on the ceiling). Some are **faint** and you have to look carefully.
- Clue: 🔦 *Light the torches* (−20 s) briefly reveals the faint ones.
- The exit door shows a crystal slot and glows once everything's solved.

### Puzzle types inside a room (mixed per room)
1. **Fill the gaps** — `c o n _ _ i e n c e` (gaps placed on the *tricky bit*, not randomly — that's the learning).
2. **Empty word** — all blanks, hear it + sentence. This is the SATs format, so Pip's rooms lean toward this as mastery grows.
3. **Letter tiles** (Elodie default) — tap tiles from a bank into slots; bank has the right letters + 2–3 decoys.
4. **Spot the right one** (Elodie, early levels) — 3 spellings, pick the real one.

Difficulty adapts per word: a new word starts as *fill the gaps*, and moves to *empty word* once she's got it right twice.

### Help / "buy a clue" (costs time, very Crystal Maze)
| Clue | Cost |
|---|---|
| 🔊 Hear it again / slowly | free |
| 📜 Hear the sentence again | free |
| 🔍 Reveal a letter | −30 s |
| 🧩 Show the tricky bit (e.g. "*sc* makes the /sh/ sound") | −45 s |

Three wrong tries on a word → it's **locked** (shown with the correct spelling, then added to the practice pile). Move on; the room continues.

### The Crystal Dome (finale)
- Each crystal = **5 seconds** in the Dome (team crystals pool together).
- Correct and misspelt words fall through the Dome (common misspellings: *definate*, *becuase*, *neccessary*).
- **Click the correct spellings: +10. Click a misspelling: −5.** Letting a word fall costs nothing, which rewards thinking over panic-clicking.
- Words come from the players' own lists, with extra weight on recently missed words.
- End screen lists any misspellings they fell for (`definate → definite`) and feeds them back into the practice pile.
- Team best score is tracked. (Shared laptop: one mouse, so they agree before clicking. That's half the fun.)

### Win conditions
- **Pip:** crystal for 10/10; a "cracked crystal" (half value) for 8–9. Encourages accuracy, like the real test.
- **Elodie:** crystal for 7+/10; the clock is softer (15 min, but a "mazemaster's mercy" +2 min she can use once per room). Never feels like failing.

---

## 2. Learning engine (why this works, not just looks nice)

- **Leitner boxes per player per word** (box 1–5). Right → up a box, wrong → back to box 1. Rooms are built from: due words from boxes 1–2 first, then new words, then a couple of box 4–5 "keep it fresh" words.
- **Coverage map** on the parent screen: % of statutory list at box ≥ 4 ("secure"). For Pip, that's a direct SATs-readiness gauge.
- **SATs mode** (Pip, unlocks later): 20 words, sentence read twice, no clues, no partials — exactly mirrors Paper 2.

---

## 3. Tech recommendation

**SvelteKit + better-sqlite3 + Web Speech API**, run locally (`npm run dev` or a built Node server on the home machine/iPad over LAN).

Why SvelteKit:
- One project for UI *and* the tiny API (server routes read/write SQLite directly — no separate backend).
- Built-in transitions/animations — the maze needs lots of juice (crystal spin, locked-in shake, timer pulse) with minimal code.
- Small, readable code you can tweak yourself.

(Next.js would also work; it's just heavier for a local game. Plain React + Vite would need a separate Express server for SQLite.)

**Speech:** `speechSynthesis` with an `en-GB` voice (macOS/iOS "Daniel"/"Kate" are good). Slow mode = `rate: 0.7`. Option later: pre-generate MP3s so the voice is consistent across devices.

**3D:** CSS 3D transforms, not WebGL. A fixed-camera panoramic room and an aerial map are just transformed HTML, so text stays crisp, puzzles stay plain HTML, there are no 3D models to source, and it runs smoothly on any laptop. If we later want to *walk* between rooms or use real lighting and models, we'd switch to Three.js (via Threlte for Svelte). That's a bigger job and not needed yet.

**Laptop-first:** mouse drag + keyboard. Pip types into the gaps; Elodie gets letter tiles she can click (she can type too once she's ready).

### Data model (SQLite)

```sql
players      (id, name, year_group, avatar, created_at)
words        (id, word, list,            -- 'y56_statutory', 'y2_cew', ...
              pattern,                   -- 'silent-letter', '-cious', ...
              tricky_from, tricky_to,    -- char range of the tricky bit (for gap placement)
              tip)                       -- "sc makes /sh/"
sentences    (id, word_id, text)         -- several per word, rotated
zones        (id, name, theme)
rooms        (id, zone_id, name, audience, -- 'pip'|'elodie'|'team'
              word_rule,                 -- list/pattern filter
              layout)                    -- JSON: props + hotspot slots (wall/floor/ceiling, x, y, faint)
teams        (id, name)                  -- "Pip & Elodie"
team_members (team_id, player_id)
word_progress(player_id, word_id, box, correct, wrong, last_seen, PRIMARY KEY(player_id, word_id))
attempts     (id, player_id, room_run_id, word_id, typed, correct, clues_used, ms_taken, at)
room_runs    (id, player_id NULL, team_id NULL, room_id, started_at, ended_at, solved, outcome) -- 'crystal'|'cracked'|'locked_in'
crystals     (player_id NULL, team_id NULL, room_run_id, kind, spent_in_dome_run NULL)
misspellings (word_id, wrong)            -- decoys for the Dome
dome_runs    (id, team_id, seconds, score, at)
dome_picks   (dome_run_id, word_id, shown, was_correct, clicked)
```

### Seed word lists
- Y5/6 statutory list (100 words: *accommodate … yacht*) and Y3/4 list (~100) for Pip.
- Y1 + Y2 common exception words for Elodie.
- Each seeded with 2–3 child-friendly sentences and a tricky-bit marker. (I'll generate these and you can review/edit in a simple admin page.)

---

## 4. Screens (mockups in `/mockups`, open `index.html`)

1. **Choose your adventurer:** Pip / Elodie, crystals so far. *(needs a Team card)*
2. **The Maze (3D):** aerial view like the show, four themed zones round the glass Dome. Drag to spin. *(2b = old flat version)*
3. **Pip's room (flat):** gap-fill puzzle, clock, clues. Now used as the puzzle overlay inside 3D rooms.
4. **Elodie's room (flat):** letter tiles, sand timer. Same, as an overlay.
5. **Room result:** crystal won / locked in, words to practise.
6. **3D room, team mode:** the Sun Temple. Look around, find the 10 challenges, solve them, open the exit.
7. **The Crystal Dome:** falling words, click the correct ones.

Not yet mocked: parent/progress dashboard, SATs mode, word admin, the other three zones' 3D rooms, host character.

---

## 5. Decisions so far

| # | Question | Decision |
|---|---|---|
| 1 | Host character | Parked, come back to it later |
| 2 | Device | Laptop (mouse + keyboard) |
| 3 | Competitive or separate? | Team play *or* solo. The Dome is a team finale with falling words: click correct spellings +10, misspellings −5 |
| 4 | Real-world rewards | Not yet |
| 5 | Voice | Browser TTS for now |
| 6 | 3D? | Yes. Panoramic 3D rooms where you look around to find challenges, plus a 3D aerial map |

## 6. Open questions

1. **Team split:** fixed (e.g. 6 Pip / 4 Elodie), or adapt to how each is doing?
2. **Elodie's clock in team rooms:** same 15:00 shared clock, or does each of her challenges get a bit of extra time?
3. **Dome difficulty:** should the speed ramp up during the 30 s, or stay steady?
