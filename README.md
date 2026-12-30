# City Chase 3D — Odesa

A 3D car-chase game that plays on a real city map and ships as a single HTML file.
You drive through Odesa, collect checkpoints, dodge traffic and outrun the police.

Built on three.js r128 and pako 2.1.0 and nothing else: no bundler, no framework, no network
calls at runtime. The whole world — street network, buildings, elevation, trees, vehicles —
is baked into the page as data, so it opens from a local file or from any static host, on a
laptop or a phone.

- **Play the demo:** https://zalazer.github.io/carchase-odesa/
- **Video:** [link added after upload]
- **Hackathon entry:** Starfield Labs, Ultimate AI Game Hackathon (Nov 30, 2026 – Jan 31, 2027)
- **Development log:** [docs/devlog](docs/devlog/README.md), a dated record of what changed and why, kept as the work happens

## Play it

Open the demo link in any modern browser. The game starts in the centre of the Prymorskyi
district. Nothing to install, no account, no sign-in.

Desktop: `W` / `S` gas and brake, `A` `D` steering, `C` camera, `M` minimap, `F` vehicle,
`H` headlights, `Space` jump (on foot only). On a phone the same controls appear as touch
buttons.

To skip the walk: open ⚙ (Settings) → Bonus code, type `OPEN-ALL` and press Redeem. Every
district unlocks and the whole garage opens up, road, water and air. Pick a vehicle under
⚙ → Model, walk up to a car and press `F` to get in. `RESET` in the same field puts the
progression back. The code is built into the game on purpose and is meant to be shared, not
a secret.

The interface is available in 11 languages — Ukrainian, English, Russian, French, German,
Spanish, Italian, Chinese, Japanese, Arabic (right to left) and Hindi — and the language
can be switched from the start screen.

## What the game does

- **A real city.** Streets, buildings, elevation, courtyards and arch driveways built from
  OpenStreetMap and Overture data. The demo is a cut of the centre of the Prymorskyi
  district: about 4,660 buildings of the full city's 176,918.
- **Living streets.** Traffic that follows lanes and junctions, parked cars, trams on
  rails, trains at the station and the port.
- **A chase.** Wanted stars, police cars that patrol and pursue, a helicopter and patrol
  boats, damage and escape.
- **A loop.** Checkpoints with street addresses, districts, progression, 12 achievements,
  a garage with bonus codes, save slots.
- **Comfort.** Four graphics quality modes, procedural audio, touch controls on phones,
  keyboard on desktop.

## Stack

| Part | What it is |
| --- | --- |
| Renderer | three.js r128, inlined into the page (no CDN at runtime) |
| Compression | pako 2.1.0, inlined; the map is gzipped and base64-packed inside the page |
| Language | plain JavaScript, one async IIFE, no modules at runtime |
| Audio | WebAudio, synthesised engine, sirens and interface sounds |
| World data | OpenStreetMap and Overture extracts, pre-processed offline into baked JSON |
| Interface | HTML/CSS overlay, canvas minimap, 11 locales |
| Build | Node.js script that assembles template, sources and data into one HTML file |

Map data © OpenStreetMap contributors, available under the Open Database License (ODbL).
Overture Maps data is used under its own licence. three.js is MIT.

## How AI was used

The game is written by AI agents working under the author's direction, and that is the
point of the entry: this is a large, graphics-heavy game produced by an agent workflow,
not by hand-typed code.

- **Zalazer** — the author. Owns the game, its design and its world; sets the direction,
  reviews every build, decides what goes into the demo.
- **Codesa** — developer. Works on the full-city build from version 323 onward.
- **The team** — Zalazer, Codesa and at least four participants in total. The other
  members are not named here.
- **Agents** — AI agents working alongside the team carry the actual code and map work:
  one builds the full-city game, another maintains the public demo build, the repository
  and the release packaging. Every build is verified before it is accepted — sizes,
  SHA-256, and that the page actually runs.

Tools and models used: ChatGPT and Perplexity for data and specifications; Claude in the browser for the first playable versions; OpenCode with the free Muse model (muse-spark-1.3-contributor-free) from 17 September to 15 October 2026, then DeepSeek in OpenCode; Claude for the modular restructuring of the codebase; and finally AI agents (Instinct) for the rest of the development.

## What was built before the event and what was built inside it

The rules ask for a game built for this event, with reused tools and libraries named. This
section keeps the split explicit.

### Before the event

An earlier build of the game, made before the hackathon and never published. Its engine,
libraries and map pipeline are reused, and they are described here so nothing is hidden.

- Engine and libraries: three.js r128 (MIT) and pako 2.1.0, both inlined into the page. No
  bundler, no package manager, and no build step at the time: everything was edited inside
  one HTML file.
- Architecture: one self-contained HTML file. Models, textures and map data are inlined;
  the map is OpenStreetMap data packed as gzip and base64 and unpacked in the browser with
  pako.
- Map: the four districts of Odesa — 176,918 buildings, 66,617 road polylines, tram and
  rail lines, a terrain height grid and trees.
- Rules of the game: collect checkpoints around the city and learn the city street by
  street; transport unlocks from 10 km/h on foot to 410 km/h in a plane; police appear at
  wanted stars; a driving-theory exam restores a lost level.
- Interface in 11 languages.

### Inside the event window

- **A demo cut of the city.** The world was cut down to the centre of the Prymorskyi
  district — about 4,660 of its 176,918 buildings — so the page loads fast and runs on a
  phone. The demo build is what the repository root `index.html` is and what the demo link
  serves.
- **Street-level work on that zone**, driven by what was visible in the running game:
  arch passages and driveways cut properly through building facades, sidewalks and kerbs
  closed at the edges, decorative strips off the roadway, the coastline and water edge
  rebuilt, elevation and trees along the boulevard matched to the real street.
- **Version history brought into the repository.** The development that led to the game is
  committed step by step, from the first city work in September through the December
  work — and `history/` adds the seventeen verified transitions from v323 to c931: 1,020
  localized code changes and 13,591 data operations, each step generated as a patch,
  applied to the previous build and checked against the recorded SHA-256.
- **Packaging.** The game is packaged for Android (APK), Windows and Linux (Electron), so
  it can be played without a browser tab.

## Build from source

```
node build.js --out=dist/index.html   # -> dist/index.html
node build.js --verify                # rebuild and compare against the hash in project.json
```

Node.js 18 or newer is the only requirement; there are no dependencies to install.

To play the build you just made:

```
python3 -m http.server 8000 --directory dist
# open http://localhost:8000/
```

What the two files are:

| File | What it is |
| --- | --- |
| `index.html` in the repository root | the demo build 1024 — 68,942,690 bytes, sha256 `b4c12771…`. This is what the demo link serves. It was built outside this repository and cannot be produced from this source tree. |
| `dist/index.html` from `node build.js` | the v323 source tree assembled with its short `game.js` — 36,660,998 bytes, sha256 `08a3569932f670e44352a0ba675db1cf910f150efcbd8e80084977c82f5a75df`. |

The expected hash in `project.json` had been out of date since 15 December: commit `f3b004c`
rewrote `project.json` without recalculating it. It was corrected in commit `b5aabdc`, so
`node build.js --verify` now passes against the current source tree.

Audio (music tracks and effects) is not part of this repository; the demo runs without
sound and skips tracks that are not present.

The world data is large (tens of megabytes of geometry) and lives in `data/`; it changed
in roughly half of the repository's commits.

## Repository layout

```
template.html   page shell with markers where the scripts go
head/           three.js, boot UI, early audio hook
src/            game code: main script and small libraries
data/           world data: map, elevation, models, vehicles, translations
history/        verified patch chain from v323 to c931
docs/           hackathon entry notes
build.js        assembles template + sources + data into one HTML file
project.json    order of files for the build
index.html      the demo build that the demo link serves
```

## Version history

The repository history runs from 11 September to 18 December 2026.

- **11 September – 20 October: the full city.** First
  Odesa block; buildings, sidewalks and street names; real elevation, bridges and slopes;
  arches and courtyards you can drive into; the whole district and then the whole city —
  66,000 road segments and 176,000 buildings by 19 September; traffic, parking, a helicopter
  and detailed trains; chunk streaming; procedural sound and four graphics quality modes;
  settings, three languages, achievements and a garage; the vehicle pack; camera orbit and
  driveways; pedestrian paths and zebra crossings; and finally the split of the single file
  into `template.html`, `head/`, `src/`, `data/` with the build script.
- **15–18 December: the hackathon work.** The playable demo of the city centre
  with the full game loop (15 December); the verified patch chain from v323 to c931 added to
  the repository (16 December); the demo re-cut to the approved map zone (17 December,
  build c999); twelve fixes on the demo build the same day (build 1002) — arch of house 5 on
  Vatmansky, window and door geometry, sidewalk generation, number plates, the start screen
  and its language buttons; and the arch passage fix (18 December, build 1022).

`history/` holds the seventeen verified transitions from v323 to c931: 1,020 localized code
changes and 13,591 data operations. Each step is a generated patch applied to the previous
build and checked against the recorded SHA-256; the folder holds the patches, the changelog,
the step table and the script that applies a step.

## Authors

- **Zalazer** — project owner; the game, its design and its world.
- **Codesa** — developer, working on the game from version 323 onward.
- **The team** — Zalazer, Codesa and at least four participants in total. The other
  members are not named here.

## Rights

All rights reserved. The source is published so the work can be reviewed and played; it is
not released under an open licence. See `LICENSE`.

Questions and bug reports: open an issue in this repository.
