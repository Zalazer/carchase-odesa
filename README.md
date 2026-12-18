# City Chase 3D — Odesa

A 3D car-chase game that plays on a real city map and ships as a single HTML file.
You drive through Odesa, collect checkpoints, dodge traffic and outrun the police.

Built on three.js r128 and nothing else: no bundler, no framework, no network calls at
runtime. The whole world — street network, buildings, elevation, trees, vehicles — is
baked into the page as data, so it opens from a local file or from any static host, on a
laptop or a phone.

## What the game does

- **A real city.** Around 66,000 road segments and 176,000 buildings from OpenStreetMap
  and Overture, with elevation, roof shapes, courtyards and arch driveways.
- **Living streets.** Traffic that follows lanes and junctions, parked cars, trams on
  rails, trains at the station and the port.
- **A chase.** Wanted stars, police cars that patrol and pursue, a helicopter and patrol
  boats, damage and escape.
- **A loop.** Checkpoints with street addresses, districts, progression, 12 achievements,
  a garage with bonus codes, save slots.
- **Comfort.** 11 interface languages (including right-to-left Arabic), four graphics
  quality modes, procedural audio, touch controls on phones, keyboard on desktop.

## Stack

| Part | What it is |
| --- | --- |
| Renderer | three.js r128, inlined into the page (no CDN at runtime) |
| Language | plain JavaScript, one async IIFE, no modules at runtime |
| Audio | WebAudio, synthesised engine, sirens and interface sounds |
| World data | OSM / Overture extracts pre-processed offline into baked JSON |
| Interface | HTML/CSS overlay, canvas minimap, 11 locales |

## Layout

```
template.html   page shell with markers where the scripts go
head/           three.js, boot UI, early audio hook
src/            game code: main script and small libraries
data/           world data: map, elevation, models, vehicles, translations
build.js        assembles template + sources + data into one index.html
project.json    order of files for the build
```

## Build

```
node build.js            # -> dist/index.html
node build.js --verify   # rebuild and compare against the recorded hash
```

The build is byte-exact: assembling the sources reproduces the shipped file.

Audio (music tracks and effects) is not part of this repository; the demo runs without
sound and skips tracks that are not present.

The world data is large (tens of megabytes of geometry), so it is committed at a few
milestones — v32, v152 and v323 — instead of on every commit. The last commit holds the
complete set; intermediate commits carry the data of the previous milestone.

## History

The history covers 12 September to 20 October 2026: twenty milestones from the first
playable city block to version 323. Commit dates are the timestamps of the shipped files.

The project kept growing after v323; the steps that follow are recorded below.

## Later history

The project continued after v323. The code moved on in small steps — seventeen verified
transitions from v323 to c931, 1,020 localized code changes, about 2 MB of patches — while
most of the growth was in the map. Those transitions are kept in `history/`: one folder per
step with the code patch, plus the changelog, the table of steps and the script that
applies a step. Full builds and the data deltas are published as a release, not in the
repository.

## Authors

- **Zalazer** — project owner; the game, its design and its world.
- **Codesa** — developer, working on the game from version 323 onward.
- The version history in this repository, from v2 to v323, was reconstructed from the project's own archives.

## Rights

All rights reserved. The source is published so the work can be reviewed and played; it
is not released under an open licence. See `LICENSE`.

## Playable build

`index.html` in the repository root is the demo build: the same game with the world cut
down to the city centre, so it loads fast and runs on a phone. Open it in a browser, no
server needed.

The current demo is built from build c999 (v591) on the approved map zone, whose southern edge runs along Pirohovska Street; the source tree in this repository is still the v323 tree and will be replaced with Codesa's tree.

The hackathon entry text lives in `docs/hackathon-entry.md`.

Questions and bug reports: open an issue in this repository.
