<div align="center">

<img src="assets/branding/starflight-junior-crew-github-icon-512.png" width="140" alt="Starflight: Junior Crew icon" />

# Starflight: Junior Crew

**A single-player space exploration RPG inspired by the 1986 *Starflight*. You survey alien worlds from a configurable ship and try to bring the crew home with something worth selling.**

[![Status: Source-Available Preview](https://img.shields.io/badge/Status-Source--Available_Preview-0284c7)](docs/RELEASE_READINESS.md)
[![License: Custom](https://img.shields.io/badge/License-Custom-d97706)](LICENSE.md)
[![Platform: Windows x64 / Web](https://img.shields.io/badge/Platform-Windows_x64_%2F_Web-475569)](WINDOWS_TESTING.md)
[![Node.js: 24 (Dev)](https://img.shields.io/badge/Node.js-24_(Dev)-339933?logo=nodedotjs&logoColor=white)](docs/DEVELOPMENT.md)
[![Deploy game to GitHub Pages](https://github.com/cptjamestiberiouskirk-pixel/starflight-junior-crew-public/actions/workflows/pages.yml/badge.svg)](.github/workflows/pages.yml)

[Features](#features) | [How a voyage fits together](#how-a-voyage-fits-together) | [Gameplay systems](#gameplay-systems) | [Windows setup](#install-and-run-on-windows) | [First voyage](#your-first-voyage) | [Controls](#controls) | [Saves and security](#saves-and-security) | [Build from source](#build-from-source) | [Documentation](#documentation)

</div>

<p align="center"><img src="docs/hero-showcase.webp" alt="Animated preview of Starflight: Junior Crew showing five species crew portraits animating across ready, blink and alert cells beside the Gantry drydock ship refit, Keplerian star-system orbits with a live comm waveform, and orbital survey through surface rover deployment" width="880" /></p>

You command an Interstel exploration vessel based at Starport Arth. You recruit officers from five species and give each of them one of six bridge posts. The ship is outfitted from a catalog of engines, cargo pods, shields, armor, lasers and missile launchers. From there the work is flying out through star systems and hyperspace, talking (or fighting) with alien ships, scanning planets from orbit, landing, and driving a terrain vehicle across the surface to mine minerals, record lifeforms and look into ruins. Mineral sales and survey rewards pay for fuel, training and repairs, and the clues you collect lead into a larger mystery.

Painted cartoon scenery, animated crew portraits, recorded voices and a running workplace comedy keep the tone light. Fuel, cargo space, hazardous planets and uncertain sensor readings still decide whether a voyage pays off. The remake keeps many of the original game's rules and adds modern presentation and usability work; it does not try to be an exact emulation.

> [!NOTE]
> **Status: source-available preview.** Public source is at [starflight-junior-crew-public](https://github.com/cptjamestiberiouskirk-pixel/starflight-junior-crew-public). Personal play and study are allowed under the [Source-Available Personal-Use License](LICENSE.md); redistribution and commercial reuse require written permission from the maintainer. The Windows tester ZIP is supplied privately by the maintainer. There is no public binary download and no hosted game. [Release readiness](docs/RELEASE_READINESS.md) lists the package, device and independent-machine checks that are still open.

<details>
<summary>Recent tester build notes (October 29 to November 2)</summary>

The November 2 update adds crew identity and recommendation corrections,
navigation and save-lifecycle repairs, and persistent recovery guidance when
browser storage cannot preserve a checkpoint. See the
[deep feature results](docs/VERIFICATION_2026-11-02-DEEP-FEATURES.md) and
[latest private tester verification](docs/VERIFICATION_2026-11-02-PACKAGE.md).
The dated records below describe earlier builds.

The October 31 tester includes clearer contextual buttons, Elowan portrait and
communications fixes, stationary Maneuver entry/exit, home-course guidance,
thin planetary atmosphere rims and Kepler-based orbital speeds. It retains
the Science illustrations, large-save editor fix and Expedition clock. See the
[verification summary](docs/VERIFICATION_2026-10-31-PACKAGE.md)
for its build identity, checks and remaining security/release limits. The ZIP
remains a private, locally supplied artifact; it is not hosted in this repository.

The subsequent local deep-testing build fixes legacy projectile-color rendering
and rejects unsafe camera/projectile numbers before a save slot is replaced.
Its [campaign and feature verification](docs/VERIFICATION_2026-10-31-DEEP-FEATURES.md)
records fresh earned victory, final-build continuation and regression coverage.
The [November 1 private tester update](docs/VERIFICATION_2026-11-01-PACKAGE.md)
includes these fixes and the subsequent unique crew-role change.

The [November 1 second pass](docs/VERIFICATION_2026-11-01-SECOND-PASS.md) adds
independent adversarial feedback, stronger save arithmetic and checkpoint
protection, correctly paused launch preparation, transporter reset and recovery
from failed hangar asset loads. Reviewed source and regression tests are included
in the repository update; the Windows tester ZIP stays private.

The [unique crew-role update](docs/VERIFICATION_2026-11-01-CREW-ASSIGNMENTS.md)
requires a different living officer for each of the six launch posts. Crew
assignments are available from Pause throughout a mission, and older saves with
duplicate duties receive a paused review before any checkpoint is replaced.
Assignment dropdowns show every officer's relevant skill and mark a recommended
available officer. See [choosing bridge officers](docs/CREW_ASSIGNMENTS.md) for
the role values and recommendation rules.

The latest source adds clearer navigation, optional crew guidance, surface contact
contrast, equipment comparisons, recorded-speaker subtitles and a smaller lossless
ship-image build. The labeled **Expedition clock** stays visible in the main HUD,
including compact Science and live transmissions. Science Analysis and Ship
status now use distinct contextual instruments, with scrolling cards on short
screens. Large save codes retain their full content without expensive wrapping
or spelling assistance. See the
[October 29 verification](docs/VERIFICATION_2026-10-29.md) and
[presentation improvements](docs/GAMEPLAY_POLISH.md). The rebuilt private tester
includes these updates. See the [button audit](docs/VERIFICATION_2026-10-30-BUTTONS.md),
[communications/navigation checks](docs/VERIFICATION_2026-10-30-CONTROLS.md),
[player journey](docs/VERIFICATION_2026-10-30-PLAYTEST.md) and
[orbital model](docs/VERIFICATION_2026-10-31-PLANET-ORBITS.md) for the latest scope.

</details>

---

## Features

The screenshots below come from a mid-game test save with trained officers and upgraded equipment, rather than the starting loadout (see [docs/screenshots/](docs/screenshots/README.md)).

### 1. Starport Arth: crew, bridge posts and ship outfitting

<div align="center">
  <img src="docs/screen-1-starport-crew-and-ship.png" alt="Title screen and ship configuration screenshots beside portraits of all five crew species, the six bridge posts with the skill each one shows, and three of the 3,672 approved ship images" width="880">
  <p><em>Each of the six posts takes a different officer. The ship picture changes with every cargo pod, armor class, laser and missile launcher you fit.</em></p>
</div>

- **Personnel:** Humans, Velox, Thrynn, Elowan and Androids have different starting skills, limits and learning rates. Each species has 15 animated portrait atlases (75 in all, plus the 5 original portraits), and each atlas holds ready, blink, alert and injured frames. The name generator draws on *Starflight 1*, *Starflight 2* and other lore categories ([name and portrait guide](docs/CREW_NAMES.md)). Training costs 300 M.U. per category per session, and Androids cannot be trained.
- **Six bridge posts:** Captain, Science Officer, Navigator, Engineer, Communications and Doctor each need a different living officer. Assignment dropdowns show every officer's relevant skill and mark a `(Recommended)` officer for one post at a time. **Auto-Assign Recommended** fills vacant posts specialist-first without unseating anyone ([choosing bridge officers](docs/CREW_ASSIGNMENTS.md)).
- **3,672 approved ship images:** The 2D ship picture is one of 3,672 pre-rendered masters (17 cargo-pod counts from 0 to 16, times 6 armor classes, 6 laser classes and 6 missile classes). The 3D docking bay fits the same equipment from GLB kits, armor classes 1 to 5 cover 20% to 100% of the armor-eligible hull, and Class 1 to 5 shields draw their own conformal profiles, ripples and collapse effects.

### 2. System flight, alien contact and streamed voice comms

<div align="center">
  <img src="docs/screen-2-flight-orbits-and-comms.png" alt="System flight screenshot with planets on orbit rings, the compact phone layout with the Expedition clock, the Kepler orbit formula, encounter controls, and how recorded voices load from the voice repository" width="880">
  <p><em>Planet speeds follow Kepler's third law. Recorded voices stream in only when a line is spoken, and the text stays on screen if they cannot load.</em></p>
</div>

- **Orbits:** Planets follow circular, coplanar two-body orbits with `omega = 0.05 * (60 / r)^1.5` rad/s (`utils/planet-orbits.ts`). Only the relative periods are physical: a planet at four times the radius takes eight times as long. Older saves get the same rates on load, with no new save fields.
- **Hyperspace and encounters:** Crossing a system boundary drops the ship into hyperspace, and reaching a star enters its system. The Starmap shows spectral classes, nebulae, known flux lines and approximate alien territories. Alien ships answer from the original 556-line comm table, with posture and subject rules recovered into `src/commRules.json`. In combat you raise shields, arm weapons and move on a tactical grid while range, condition and cooldowns gate each shot.
- **Voices:** `voice.ts` streams alien, captain and crew recordings from [starflight-dispatch-voices](https://github.com/cptjamestiberiouskirk-pixel/starflight-dispatch-voices): 552 comm lines by ID and 972 crew lines by the FNV-1a hash of their text. Each species gets its own Web Audio filter preset, and weak links add static. When a recording cannot load, the line stays on screen as text.
- **Expedition clock:** The labeled clock stays in the main HUD, including the compact Science view and live transmissions.

### 3. Orbital survey, science instruments and the surface rover

<div align="center">
  <img src="docs/screen-3-survey-science-and-rover.png" alt="Four screenshots from orbit to surface: the analyzed survey map with its contact legend, illustrated composition readings, the landing map with target coordinates, and the terrain vehicle beside the landed ship" width="880">
  <p><em>One fictional planet from first scan to touchdown. The Science officer's skill and the sensors' condition decide how much the map can show.</em></p>
</div>

- **Scan, then analyze:** **Scan planet** takes the measurement and **Analyze reading** interprets it. Science skill sets certainty, coverage and precision, and poor or inoperative sensors can stop a scan. The tabs split into a survey map, readings (mass, biological and mineral density, constituents), analysis (surface, gravity, atmosphere, temperature, weather) and ship status.
- **Map legend and uncertainty:** The legend separates minerals, life signs, ancient ruins, installations and discovered artifacts. A dashed halo is an approximate search area, unmarked ground is unexplored rather than safe, and wildlife can move after it was seen.
- **Landing:** Pick coordinates on the flat projection with the mouse or 5 degree steps, read the descent fuel burn, then press **INITIATE DESCENT BURN**.
- **Rover work:** Mine deposits with the laser from within 6 km, record moving lifeforms with tracking assist, look into ruins and installations, and recover artifacts. The rover hold carries 50 m³; a full hold means it is time to offload, not that the deposit is empty.

### 4. Save safety, the Windows tester and build checks

<div align="center">
  <img src="docs/screen-4-saves-tester-and-security.png" alt="Save slot and backup limits, the loopback-only Windows tester, and real output from npm run check:security and npm run check:build" width="880">
  <p><em>Imports are size-budgeted and validated before they can replace a slot. The build check hashes every approved ship image and crew portrait.</em></p>
</div>

- **Saves:** Five slots (A to E) plus portable `.sfsave` backups. Decoded save JSON is capped at 4 MiB, and invalid or oversized files are rejected before they touch a slot.
- **Windows tester:** A private Windows x64 ZIP bundles the game, an unmodified Node runtime and a native tray launcher, then serves the game on `http://127.0.0.1:4188/starflight-junior-crew/`.
- **Build guards:** `npm run check:security` keeps the `picomatch` guard and the per-file source-size limit in place, and `npm run check:build` compares SHA-256 hashes for 3,672 ship masters and 75 crew atlases between source and build.

## How a voyage fits together

```mermaid
flowchart TD
    Arth["Starport Arth: Personnel, Crew Assignment, Trade Depot, Operations"]
    Crew["Six bridge posts, one living officer each (Captain, Science, Navigator, Engineer, Communications, Doctor)"]
    Ship["Ship Configuration: engines, cargo pods, shields, armor, lasers, missiles (3,672 approved ship images)"]
    Bay{"Docking Bay checklist: name, engine, fuel, 6/6 posts, evaluations acknowledged"}
    Flight["System flight on Kepler orbits and hyperspace travel"]
    Contact["Alien contact: comm table, tactical combat, streamed voices"]
    Voices[("starflight-dispatch-voices: aliens/ID.mp3 and crew/HASH.mp3")]
    Orbit["Orbit: Scan planet, Analyze reading, survey map"]
    Land["Landing map: pick coordinates, descent burn"]
    Rover["Terrain vehicle: mine, record lifeforms, ruins and artifacts"]
    Home["Return to Arth: sell cargo, refuel, train, repair, collect survey rewards"]
    Save[("Slots A to E and .sfsave backups, 4 MiB cap, validated before replace")]
    Guards["Developer checks: typecheck, check:security, npm test, check:build SHA-256"]

    Arth --> Crew --> Ship --> Bay
    Bay -->|"refused: fix the named station"| Arth
    Bay -->|"cleared"| Flight
    Flight --> Contact
    Contact -.->|"fetch on demand, text if offline"| Voices
    Flight --> Orbit --> Land --> Rover
    Rover -->|"board, ascend, leave orbit"| Flight
    Flight --> Home --> Arth
    Home -.->|"Pause, Mission, Save"| Save
    Save -.->|"load or import"| Arth
    Guards -.->|"before every build"| Arth
```

**At Starport Arth.** A new mission starts with 12,000 M.U., Class 1 engines and 20 m³ of Endurium, but no crew and no ship name. You recruit and train in **Personnel**, staff the six posts in **Crew Assignment**, and name and outfit the ship in **Ship Configuration**. The **Docking Bay** refuses launch until the ship has a name, an installed engine, fuel, six different living officers on post and no unacknowledged evaluation, and it tells you which station to visit.

**In space.** Flight uses directional thrust from **Navigation, Maneuver**. Installed engine class, condition, fuel and ship mass all affect it. Planets move on Kepler-rate orbits, so their positions change while you travel. Alien contacts talk through the comm table; their lines and your captain's replies play from the voice repository when a recording exists and stay as text when it does not.

**At a planet.** You orbit, scan, analyze and choose a landing site. On the surface the rover mines, records life and investigates, then boards the ship to transfer its hold. Back at Arth you sell cargo, buy fuel, train officers, repair and read new Operations notices before the next trip.

**Underneath.** Saves go to five browser-storage slots that belong to the exact browser profile, address and port. Every load and import passes size and structure limits before it can replace anything. On the development side, the security, test and build scripts verify source limits, runtime behavior and approved art by SHA-256.

## Gameplay systems

| System | What you do | Details |
| --- | --- | --- |
| **Crew** | Recruit, name, train and assign officers | Five species with different skills and limits; 75 animated portrait atlases; training at 300 M.U. per category per session; Androids cannot train ([guide](docs/CREW_NAMES.md)) |
| **Bridge posts** | Staff Captain, Science Officer, Navigator, Engineer, Communications and Doctor | One living officer per post; reassign from **Pause, Crew Assignments**; after a casualty only an unassigned living officer can take the empty post ([rules](docs/CREW_ASSIGNMENTS.md)) |
| **Ship** | Buy, sell, repair and name equipment | Engines, cargo pods (50 m³ each on a 50 m³ base hold), shields, armor, lasers and missile launchers; next-class previews show capacity, damage, mass and price |
| **Navigation** | Fly systems and hyperspace, read the Starmap | Kepler-rate orbits, Navigation focus with edge pointers, a red route when fuel will not cover it, zoom with `+` and `-` |
| **Encounters** | Hail, negotiate, threaten, flee or fight | Original comm table and posture rules; repeated hails and ignored questions have consequences; **Communications, Distress** offers an expensive tow when eligible |
| **Science** | Scan and analyze from orbit | Skill and sensor condition shape accuracy; illustrated composition readings; "Not certain" is a real result |
| **Surface** | Land, drive, mine, record and investigate | 50 m³ rover hold; mining within 6 km; tracking assist for moving lifeforms; ruins, installations and artifacts |
| **Economy** | Sell, refuel, repair and collect rewards | Minerals normally resell below purchase price; Endurium follows its market value; new lifeform data earns survey rewards on return |
| **Story** | Follow Operations bulletins and alien clues | Searchable, filterable ship's log; **Command, Log Planet** records telemetry or recommends a world for colonization |

## Install and run on Windows

1. Get the private **Windows x64 tester ZIP** from the maintainer.
2. Right-click it, choose **Extract All** and wait for extraction to finish.
3. Open the extracted **Starflight Junior Crew** folder.
4. Double-click **Launch Starflight Junior Crew.exe**.
5. Choose **START NEW MISSION**, **CONTINUE MISSION** or **IMPORT SAVE** for an existing `.sfsave` backup.

| Detail | Windows tester |
| --- | --- |
| **Target system** | Windows 10/11 on 64-bit Intel/AMD PCs with Microsoft Edge or Google Chrome |
| **Prerequisites** | None. Players need no Python, Node.js, Git, administrator access or terminal commands. Keep the `game` and `runtime` folders beside the launcher. |
| **Disk space** | About **4 GB free** to keep the ZIP and the extracted files. CPU, GPU and RAM minimums have not been certified. |
| **Local address** | `http://127.0.0.1:4188/starflight-junior-crew/`, served on IPv4 loopback on your own PC only |
| **Stopping** | The tray icon in the Windows notification area reopens the game, or right-click it and choose **Exit tester server**. Closing the browser tab alone does not stop the server. |
| **Launcher signing** | The locally built launcher is unsigned and may trigger an unfamiliar-app notice. It does not change Windows security, browser or firewall settings. |
| **Assets and audio** | Artwork, fonts, music and sound effects are local. Recorded voices need internet; conversations stay readable as text offline. Click inside the game once to allow browser audio. |

Do not run the EXE from inside the ZIP or open the game's `index.html` directly. Before updating, save, export a backup, close the old tab and exit the old tray server, then extract the new ZIP into a separate folder. **Full guide:** [Windows installation, updating and troubleshooting](WINDOWS_TESTING.md).

## Your first voyage

1. Start a mission and read the commissioning briefing. Check **Operations** for notices; a pending evaluation must be acknowledged before the next departure.
2. Recruit at least six officers in **Personnel** and train a few skills, leaving money for fuel and repairs.
3. In **Crew Assignment**, put a different living officer on each post. An officer holds one role at a time, so vacate their current post before moving them. All six posts must be staffed to leave Starport.
4. Name the ship and review its equipment in **Ship Configuration**. The Class 1 starter engines are enough for a first trip if they are installed and working.
5. Check fuel in the **Trade Depot** and the departure checklist in the **Docking Bay**, then launch.
6. Approach a nearby planet until **Orbit** is available, then scan and analyze before landing.
7. Pick a landing site, deploy the rover, gather a manageable load, board and fly home.
8. Sell minerals, read the new notices, save and export a backup.

Older missions still load. If a save has duplicate duties, loading pauses for a crew review: each officer keeps their first role and the repeated duties show as vacant. The stored checkpoint stays unchanged until you choose **Confirm crew assignments and save**, and you can cancel the review without saving. A short-handed mission can continue home to recruit, and no mission, equipment, position or progress reset is needed.

The first goal is a safe, profitable round trip. You do not need every upgrade, or the answer to the campaign, before leaving the station.

**Read next:** [Spoiler-free Player Guide](PLAYER_GUIDE.md) | [Choosing bridge officers](docs/CREW_ASSIGNMENTS.md) | [Complete controls](docs/CONTROLS.md) | [FAQ](docs/FAQ.md)

## Controls

Controls depend on the active station or view. Click back into the game after typing in a text field. Visible buttons and their disabled-state explanations take precedence over keyboard shortcuts.

| Context | Input | Action |
| --- | --- | --- |
| **Normal play** | `P` / `Escape` | Toggle pause (a focused dialog handles `Escape` first) |
| **Starport concourse** | `WASD` / arrows, click, `Enter` / `Space` | Walk, walk toward a door, or enter a nearby station |
| **System and hyperspace flight** | **Navigation, Maneuver** then `WASD` / arrows; `+` / `-` | Directional thrust and main view zoom (small screens show a steering pad) |
| **Near a planet or Arth** | `Space` | Enter orbit, or dock at Starport Arth, within approach range |
| **Orbit and landing** | **Science** (**Scan planet**, **Analyze reading**), landing map | Measure the world, pick coordinates and **INITIATE DESCENT BURN** |
| **Surface rover** | `WASD` / arrows, `M`, `V`, `Q`, `L`, `C`, `G` | Drive, map (`M`), drive mode (`V`), scan (`Q`), look (`L`), collect cargo (`C`), mine (`G`) |
| **Surface combat and return** | `R`, `F` / `Space`, `B` / `Enter` | Weapon choices (`R`), fire (`F` / `Space`), board the ship in range (`B` / `Enter`) |
| **Alien encounters** | `Tab` / `T`; `WASD` / arrows / digits `1` to `9` except `5` | Cycle target and move on the tactical grid (`1`, `3`, `7`, `9` are diagonals) |
| **Cinematics** | `Enter` / `Space` | Skip a supported docking or launch sequence |

The [complete controls reference](docs/CONTROLS.md) covers the mining console, waypoint clicks, hold inventory, optional crew guidance, Navigation focus pointers and the HUD **Expedition clock**.

## Saves and security

| Area | Behavior |
| --- | --- |
| **Mission slots** | Five slots (**A to E**), saved from **Pause, Mission**. Each slot is validated on its own, and supported older saves stay compatible across updates. |
| **Portable backups** | **Export Save** and **Import Save** use `.sfsave` files holding `SFSAVE1_` plus base64 save JSON. |
| **Size and shape limits** | Decoded save JSON is capped at 4 MiB, checked before decoding. Saves are also limited to 250,000 nodes, nesting depth 32, 65,536-character strings and 20,000 items per collection (`utils/save-validation.ts`). |
| **Failed imports** | Invalid or oversized files are rejected without overwriting a slot. Keep the old backup if a restore fails. |
| **Storage origin** | Saves belong to the browser profile and the exact origin and port: `5173` (dev), `4173` (preview) and `4188` (tester) keep separate storage. Export a backup before updating, changing port or browser, or clearing site data. |
| **Storage failure** | If the browser cannot keep a checkpoint, the game marks it session-only and keeps an export warning visible until a save succeeds. |
| **Tester server** | Binds only to `127.0.0.1` with strict Host checking and read-only routes. It caps sockets, active responses, request rate and idle sockets, and answers overload with 429 or 503 plus `Retry-After`. It is not meant for network hosting. |
| **Dependencies** | `postinstall` runs `scripts/guard-picomatch.mjs`, which checks the exact parser SHA-256 and fails closed on unknown versions. Snyk has since revoked the advisory it was written for; the guard stays as defense in depth ([details](docs/SECURITY_MITIGATIONS.md)). |
| **Source size** | `check:security` fails before any source module reaches 900,000 bytes, so code scanners never skip an oversized file. |
| **Settings** | Graphics quality, CRT overlay, screen shake, exploration music, sound effects, recorded voices, voice effects and crew banter. |
| **Input and accessibility** | Full mouse and keyboard controls, plus touch controls on smaller viewports. Physical touch-device certification and screen-reader coverage are still limited. |

## Build from source

Source setup is optional for players using the private Windows ZIP. Developers need **Node.js 22.12+** (**Node.js 24 LTS** recommended; `engines.node >= 22.12.0`) and Git:

```sh
git clone https://github.com/cptjamestiberiouskirk-pixel/starflight-junior-crew-public.git
cd starflight-junior-crew-public
npm ci
npm run dev
```

Open **http://127.0.0.1:5173/** in Edge or Chrome. Leave npm lifecycle scripts enabled during `npm ci`: `postinstall` checks and applies the local `picomatch` guard. If scripts were disabled, run `node scripts/guard-picomatch.mjs` before any build tool.

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server on `http://127.0.0.1:5173/` |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run check:security` | `picomatch` guard and its 68 assertions, the 900,000-byte source-size limit, tester server limits and audit-server port checks |
| `npm test` | Unit, simulation, save-safety and mock-audio suites (`scripts/test.mjs`; 49 suites, 65,572 assertions) |
| `npm run build` | Production static bundle in `dist/` |
| `npm run check:build` | Relative URLs, SHA-256 of source images, 3,672 ship masters, 75 crew atlases, models, audio and bundled licenses |
| `npm run preview` | Preview `dist/` on `http://127.0.0.1:4173/` |
| `npm run build:optimized` | Optional lossless WebP ship cache (Python 3 with Pillow), then a production build |
| `npm run check:ship-runtime` | Ship runtime manifest and cache checksums |

<details>
<summary><strong>Source layout</strong></summary>

| Path | Role |
| --- | --- |
| `App.tsx` | State hooks, simulation and save ownership |
| `GameInterface.tsx` | Typed render markup, kept separate so each file stays under scanner size limits |
| `galaxy.ts`, `src/galaxyData.ts` | Authored galaxy and worlds |
| `surface.ts` | Surface content and generation |
| `alien.ts`, `src/commData.ts`, `banter.ts` | Encounters, the comm table and crew banter |
| `voice.ts` | Voice streaming, FNV-1a hashing, comm queue and caches |
| `components/` | Science, mining, training, diagnostics and shared UI |
| `utils/` | Rules, saves, flight, orbits, rendering, maps, audio and other helpers |
| `assets/` | Approved images, models, the ship library, crew atlases, music and effects |
| `tools/windows-tester/` | Launcher, server, packager and browser regressions |
| `tools/security/` | Dependency guard and source-size tests |
| `docs/` | Player help, development notes, verification records and screenshots |

</details>

Source pushes do not deploy the game. The Pages workflow is manual-only and needs explicit publication approval plus the [release checks](docs/RELEASE_READINESS.md). See [development instructions](docs/DEVELOPMENT.md) for the optimized ship cache, the large-save browser regression, the embedded Playground host rules and Windows packaging.

## Documentation

| Document | Contents |
| --- | --- |
| [PLAYER_GUIDE.md](PLAYER_GUIDE.md) | Spoiler-free guide to the first expedition and every main system |
| [WINDOWS_TESTING.md](WINDOWS_TESTING.md) | Installing, updating, saves and troubleshooting for the Windows tester |
| [docs/CONTROLS.md](docs/CONTROLS.md) | Every control by context |
| [docs/FAQ.md](docs/FAQ.md) | Downloads, saves, audio, launch refusals, scans, mining and bug reports |
| [docs/CREW_ASSIGNMENTS.md](docs/CREW_ASSIGNMENTS.md) | The value each post shows and how recommendations are chosen |
| [docs/CREW_NAMES.md](docs/CREW_NAMES.md) | Name categories, the generator and portrait matching |
| [docs/GAMEPLAY_POLISH.md](docs/GAMEPLAY_POLISH.md) | Presentation improvements |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Source setup, validation, packaging, voices and diagnostics |
| [docs/SECURITY_MITIGATIONS.md](docs/SECURITY_MITIGATIONS.md) | The `picomatch` guard, tester server limits and source-size coverage |
| [docs/RELEASE_READINESS.md](docs/RELEASE_READINESS.md) | What is verified and what is still open before a public release |
| `docs/VERIFICATION_*.md` | Dated verification records, from the [October 26 review](docs/VERIFICATION_2026-10-26.md) to the [November 11 source check](docs/VERIFICATION_2026-11-11-SOURCE.md) |
| [docs/screenshots/README.md](docs/screenshots/README.md) | How the screenshots were captured |
| [SOURCE_SYNC.md](SOURCE_SYNC.md) | Accepted build scope and Windows packaging tools |
| [CREDITS.md](CREDITS.md), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | Asset provenance and third-party licenses |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Issue reports and contribution terms |

## Feedback, credits and license

Use the public repository's Issues page for bug reports that contain nothing sensitive. Include the build ID, Windows and browser versions, steps to reproduce and a relevant screenshot. Send private details to the maintainer through an agreed private channel. The game does not upload bug reports or saves, so share a backup only on purpose. See the [reporting template](docs/FAQ.md#how-do-i-report-a-problem) and the [contributing guidelines](CONTRIBUTING.md).

This project uses the **Source-Available Personal-Use License** in [LICENSE.md](LICENSE.md). You may download it, build and run it for personal, noncommercial play, study its source and content, and keep private modifications and backups. Redistributing, republishing, selling or commercially reusing the game or its project-owned code, data, dialogue, art, models, music, sound or recordings requires the maintainer's written permission. It is not an open-source license. Third-party software, fonts and other separately licensed material keep their own licenses ([third-party notices](THIRD_PARTY_NOTICES.md), [credits and provenance](CREDITS.md)).

This is an independent fan project. References to *Starflight*, *Star Trek*, *Star Wars* and *The Expanse* do not imply sponsorship or endorsement. A credit or reference is not a grant of rights to third-party material.
