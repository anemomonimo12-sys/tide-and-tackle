# Tide & Tackle — Dusk at Lantern Cove

A complete, original fishing game that plays offline in a desktop browser from
its own static files. You are the angler on the pier at Lantern Cove, with Miso
the cat supervising. The water is shown in cross-section, so you watch every
fish inspect your bait — nibbles lie, the plunge is truth.

Fish three spots (Lantern Pier, Kelp Beds, Moon Reef) across a living day from
dawn to lantern-lit night. Spot, time of day, bait and lure depth together
decide which of the twelve cove species comes to look. Hook it on the plunge,
then fight it in a hold-and-give reel battle: surges are telegraphed, the line
tension meter is honest, and leaning against the run bleeds strain. Keep fish
in the creel to sell at Mabel's Tackle & Fish Stall, or release them for
goodwill coins. Earnings buy rods that cast farther and reel faster, lines that
hold more tension, better bait, and a lantern charm for after dark. Fill the
log book — from Lantern Sprat to the Old Captain himself.

## Run it

Serve `game/` with any static server, or from this repo:

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no dependencies. Sound is synthesized with
WebAudio; art is drawn in canvas code.

## Controls

- **Mouse** — aim the cast marker
- **W / S** (or ↑ / ↓) — raise / lower the lure depth
- **Hold & release SPACE** (or mouse) — charge and cast
- **SPACE / click** on the bobber's plunge — hook the fish
- **Hold SPACE / mouse** — reel; release through surges
- **A / D** — lean the rod against the fish's run
- **1 / 2 / 3** — fishing spot · **Q / E** — bait
- **L** — log book · **B** — shop · **Enter** — keep catch · **R** — release
- **M** — mute · **Esc** — close panels

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/*.js` split by job:
  species catalogue, state, fishing mechanics, fish art, scene render, UI,
  input, audio, screenshot stagings)
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the kit's `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game (`?shot=cover|bite|catch|shop`)
- `serve.ts` — local static server for play-testing

MIT licensed.
