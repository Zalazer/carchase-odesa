# CarChase Odesa

Browser game: an open world built around the districts of Odesa, with car chases, police and a night-time city.

**Status: work in progress.** The game is not finished and has not been published anywhere.

This repository is the entry for the [Starfield Labs Ultimate AI Game Hackathon](https://starfieldlabs.ai/ai-hackathons/ultimate-ai-game-hackathon) (Nov 30, 2026 - Jan 31, 2027).

## The game

- Open world split into the districts of Odesa: Пересипський, Хаджибейський, Приморський, Київський.
- Car chases with the police.
- Night city.
- Entry through the OPEN WORLD button.

## Stack

The engine and tooling of the build submitted to the hackathon: _TODO_.

Baseline carried over from the work done before the hackathon: three.js r128 with pako 2.1.0, no bundler and no build step, one self-contained HTML file with the game data inlined.

## What existed before the hackathon and what was built inside it

The hackathon rules ask for a game built for this event and for reused tools to be named. This section keeps the split explicit.

### Before the hackathon

An earlier build of the game, made before the event and not committed to this repository. It is described here because its engine, libraries and map pipeline are reused.

- Engine and libraries: three.js r128 (MIT) and pako 2.1.0, both inlined into the page. No bundler, no build step, no package manager.
- Architecture: one self-contained HTML file. Models, textures and map data are inlined; the map is OpenStreetMap data packed as gzip and base64 and unpacked in the browser with pako.
- Map: 176,918 buildings, 66,617 road polylines, the four districts of Odesa, tram and rail lines, a terrain height grid and trees.
- Rules of the game: collect checkpoints around the city and learn the city street by street; transport unlocks from 10 km/h on foot to 410 km/h in a plane; police appear at wanted stars; a driving-theory exam restores a lost level.
- Interface in 11 languages: uk, ru, en, fr, de, es, it, zh, ja, ar, hi.

### Built inside the hackathon window

_TODO: the reduced build for the Prymorskyi district and everything added to it._

## AI tools and models

_TODO: list every tool and model used, and what each one did._

| Tool or model | What it was used for |
| --- | --- |
| _TODO_ | _TODO_ |

## Run locally

_TODO: how to start the game on a clean machine, with the exact commands._

## Repository layout

\`\`\`
src/ game code
assets/ art, audio and other static files
docs/ notes, design and build log
\`\`\`

## License

No license is granted. All rights reserved by the author.

