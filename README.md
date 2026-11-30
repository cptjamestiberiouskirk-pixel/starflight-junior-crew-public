<div align="center">

<img src="assets/branding/starflight-junior-crew-github-icon-512.png" width="140" alt="Starflight: Junior Crew icon" />

# Starflight: Junior Crew

**Explore strange worlds, keep your crew alive, and bring something valuable home in a single-player space exploration RPG inspired by the 1986 *Starflight*.**

[![Status: Source-Available Preview](https://img.shields.io/badge/Status-Source--Available_Preview-0284c7)](docs/RELEASE_READINESS.md)
[![License: Custom](https://img.shields.io/badge/License-Custom-d97706)](LICENSE.md)
[![Platform: Windows x64 / Web](https://img.shields.io/badge/Platform-Windows_x64_%2F_Web-475569)](WINDOWS_TESTING.md)
[![Node.js: 24 (Dev)](https://img.shields.io/badge/Node.js-24_(Dev)-339933?logo=nodedotjs&logoColor=white)](docs/DEVELOPMENT.md)
[![Deploy game to GitHub Pages](https://github.com/cptjamestiberiouskirk-pixel/starflight-junior-crew-public/actions/workflows/pages.yml/badge.svg)](.github/workflows/pages.yml)

[Screenshot Gallery](#screenshot-gallery) · [What You Can Do](#what-you-can-do) · [Windows Setup](#install-and-run-on-windows) · [First Voyage](#your-first-voyage) · [Controls](#controls-overview) · [Saves & Accessibility](#saves-and-accessibility-options) · [Build from Source](#build-from-source) · [Credits & License](#feedback-credits-and-release-information)

</div>

<p align="center">
  <img src="docs/screenshots/title.jpg" alt="Starflight Junior Crew title screen" width="880" />
</p>

**Explore strange worlds. Keep your crew alive. Bring something valuable home.**

*Starflight: Junior Crew* is a single-player space exploration RPG inspired by the 1986 *Starflight*. Captain a configurable ship from Starport Arth, recruit a crew, investigate alien signals, survey planets and drive a rover across their surfaces. Mineral sales fund equipment and training; discoveries and conversations lead into a larger mystery threatening the stars.

Painted cartoon scenery, expressive portraits, voiced conversations and workplace comedy give the expedition a lighter personality. Fuel, cargo space, dangerous environments and uncertain intelligence still demand careful decisions. The remake preserves many original rules while adding modern presentation and usability improvements; it is not an exact emulation of the original.

> [!NOTE]
> **Status: source-available preview.** Public source is at [starflight-junior-crew-public](https://github.com/cptjamestiberiouskirk-pixel/starflight-junior-crew-public). Personal play and study are allowed under [LICENSE.md](LICENSE.md); redistribution and commercial reuse require permission. The Windows tester ZIP is supplied privately by the maintainer; no public binary download or hosted game is included. See [release readiness](docs/RELEASE_READINESS.md) for remaining package, device and independent-machine checks.

<details>
<summary>📋 Recent Tester Build Notes (Oct 29 – Nov 2)</summary>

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

## Screenshot Gallery

| **Configure Your Expedition** | **Survey a World** |
| :---: | :---: |
| ![Example configured ship](docs/screenshots/ship-configuration.jpg) | ![Planetary survey and legend](docs/screenshots/planetary-survey.jpg) |
| *Fit engines, cargo pods, shields, armor, lasers, and missile launchers with side-by-side stat previews.* | *Analyze planetary maps, mineral contacts, and surface conditions before choosing a landing site.* |
| **Read the Science** | **Explore the Surface** |
| ![Illustrated sensor readings](docs/screenshots/science-readings.jpg) | ![Rover and landed ship](docs/screenshots/surface-rover.jpg) |
| *Inspect illustrated sensor instruments shaped by planetary materials and crew Science skill.* | *Drive the terrain vehicle across alien terrain to mine deposits, record lifeforms, and inspect ruins.* |

*Screenshots show a fictional documentation mission, including trained officers and an example upgraded loadout. They do not represent starting equipment. See the [full screenshot inventory](docs/screenshots/README.md) for additional system-flight and landing-map captures.*

## What You Can Do

| Expedition Pillar | Gameplay Highlights |
| --- | --- |
| **Build a crew** | Recruit five species, assign six distinct bridge posts, train several skills together, and use a lore-aware name generator ([guide](docs/CREW_NAMES.md)). Animated portraits distinguish recruits. |
| **Outfit your ship** | Fit engines, cargo pods, shields, tactical armor, lasers, and missile launchers. Installed equipment changes both 2D/3D ship appearance and mission capabilities across 3,672 hull configurations. |
| **Explore and investigate** | Fly through star systems and hyperspace, meet alien vessels, negotiate, fight when necessary, and follow clues recorded in the searchable ship's log. |
| **Survey before landing** | Scan and analyze planetary conditions from orbit. Science skill and sensor condition affect certainty and the detail of mapped findings. |
| **Work on the surface** | Mine deposits with pulsing industrial lasers, record moving lifeforms with tracking assist, investigate ruins and installations, and recover discoveries. |
| **Return and improve** | Sell cargo, replenish Endurium fuel, repair hull/system damage, collect eligible survey rewards, and prepare for a more ambitious voyage. |

## Install and Run on Windows

1. Obtain the private **Windows x64 tester ZIP** from the maintainer.
2. Right-click it and choose **Extract All**; wait for extraction to finish.
3. Open the extracted **Starflight Junior Crew** folder.
4. Double-click **Launch Starflight Junior Crew.exe**.
5. Choose **START NEW MISSION**, or import an existing `.sfsave` backup.

| Detail | Windows Tester Specification |
| --- | --- |
| **Target System** | Windows 10/11 on 64-bit Intel/AMD PCs with Microsoft Edge or Google Chrome |
| **Prerequisites** | None — players need no Python, Node.js, Git, administrator access, or terminal commands (keep `game` and `runtime` beside the launcher) |
| **Disk Space** | Allow about **4 GB free** to retain the ZIP and extracted files (detailed CPU/GPU/RAM minimums have not been certified) |
| **Local Address** | `http://127.0.0.1:4188/starflight-junior-crew/` (loopback on your own PC; use the Windows notification tray icon to reopen or exit the server) |
| **Launcher Signing** | Unsigned local executable (may trigger an unfamiliar-app notice; it does not change Windows security, browser, or firewall settings) |
| **Assets & Audio** | Artwork, fonts, music, and sound effects are local. Recorded voices need internet; conversations remain readable as text when offline. Click inside the game once to allow browser audio. |

**Full guide:** [Windows installation, updating and troubleshooting](WINDOWS_TESTING.md)

## Your First Voyage

1. Start a mission and read the commissioning briefing.
2. Recruit at least six living officers in **Personnel**; assign a different officer to each post in **Crew Assignment**. An officer can hold only one role. Vacate their current role before moving them. **Pause > Crew Assignments** also allows reassignment during a mission. After a casualty, only an unassigned living officer can inherit the lost role; otherwise it remains vacant until reassigned. All six distinct roles must be staffed before launch from Starport.
3. Name the ship and review equipment in **Ship Configuration**.
4. Check **Operations**, fuel and the **Docking Bay** departure checklist.
5. Launch, approach a nearby planet, orbit, scan and analyze before landing.
6. Deploy the rover, gather a manageable load, board and return home.
7. Sell minerals, review new information, save and export a backup.

Older missions remain loadable. If a save contains duplicate duties, loading pauses for crew review: the officer retains their first role and repeated duties appear vacant. The checkpoint stays unchanged until **Confirm crew assignments and save**; you can also cancel the review without saving. In-flight vacancies are allowed, so a short-handed mission can continue home to recruit. No mission, equipment, position, or progress reset is required.

The first goal is a safe, profitable round trip. You do not need every upgrade or the solution to the campaign before leaving the station.

**Read next:** [Spoiler-free Player Guide](PLAYER_GUIDE.md) · [Choosing Bridge Officers](docs/CREW_ASSIGNMENTS.md) · [Complete Controls](docs/CONTROLS.md) · [FAQ](docs/FAQ.md)

## Controls Overview

Controls adapt to the active station or flight view. Click back into the game after typing in a text field; visible buttons and disabled-state explanations take precedence over keyboard shortcuts.

| Context | Input | Action |
| --- | --- | --- |
| **Normal play** | `P` / `Escape` | Toggle pause (focused dialogs handle `Escape` first) |
| **Starport concourse** | `WASD` / Arrows, Click, `Enter` / `Space` | Walk, move toward a door, or enter a nearby station |
| **System & hyperspace flight** | `Navigation → Maneuver` (`WASD` / Arrows), `+` / `-` | Directional thrust and main viewport zoom (small screens provide a steering pad) |
| **Orbit & landing** | `Science` (`Scan planet` / `Analyze`), Landing Map | Measure world conditions, select coordinates, and `INITIATE DESCENT BURN` |
| **Surface rover** | `WASD` / Arrows, `M`, `V`, `Q`, `L`, `C`, `G` | Drive, toggle map (`M`), drive mode (`V`), scan (`Q`), look (`L`), collect cargo (`C`), or mine (`G`) |
| **Surface combat & return** | `R`, `F` / `Space`, `B` / `Enter` | Toggle weapon choices (`R`), fire weapon (`F` / `Space`), or board starship in range (`B` / `Enter`) |
| **Alien encounters** | `Tab` / `T`, `WASD` / Arrows / `1–9` (except `5`) | Cycle target and maneuver tactically (`1`/`3`/`7`/`9` move diagonally) |
| **Cinematics** | `Enter` / `Space` | Skip supported docking/launch sequence |

See the [complete controls reference](docs/CONTROLS.md) for mining console flow, waypoint clicking, hold inventory, optional crew guidance, Navigation focus pointers, and the HUD **Expedition clock**.

## Saves and Accessibility Options

| Feature | Behavior & Notes |
| --- | --- |
| **Mission Slots** | Five slots (**A–E**). Save via **Pause → Mission**; supported existing saves remain compatible across updates. |
| **Portable Backups** | Use **Export Save / Import Save** for `.sfsave` files (decoded save JSON is capped at 4 MiB; invalid/oversized files are rejected without overwriting a slot). |
| **Storage Origin** | Saves belong to the browser profile and exact origin/port (`5173` dev, `4173` preview, and `4188` tester keep separate storage). Export a backup before updating, changing port/browser, or clearing site data. |
| **Visual & Audio Settings** | Adjust graphics quality, CRT overlay, screen shake, exploration music, sound effects, recorded voices, and crew banter. |
| **Input & Accessibility** | Full mouse and keyboard controls, plus contextual touch controls on smaller viewports. Physical touch-device certification and screen-reader coverage remain limited. |

## Build from Source

Source setup is optional for players using the private Windows ZIP. Developers with **Node.js 22.12+** (**Node.js 24 LTS** recommended, `engines.node >= 22.12.0`) and Git can clone and run locally:

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173/** in Edge or Chrome. Do not disable npm lifecycle scripts during `npm ci`, as `postinstall` verifies and applies the local `picomatch` security guard.

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start local Vite dev server on `http://127.0.0.1:5173/` |
| `npm run typecheck` | Run TypeScript static verification (`tsc --noEmit`) |
| `npm run check:security` | Run `picomatch` guard, source-size ceiling (<900 KB), and local server/port regression tests |
| `npm test` | Run full unit, simulation, save-safety, and mock-audio test suites (`scripts/test.mjs`) |
| `npm run build` | Build production static bundle into `dist/` |
| `npm run check:build` | Verify bundle relative URLs, SHA-256 asset integrity, 3,672 ship masters, 50 crew atlases, and licenses |
| `npm run preview` | Preview `dist/` locally on `http://127.0.0.1:4173/` |
| `npm run build:optimized` | Build optional lossless WebP ship cache (requires Python 3 + Pillow) and run production build |
| `npm run check:ship-runtime` | Verify ship configuration runtime manifest and cache checksums |

See [development instructions](docs/DEVELOPMENT.md) and [local security mitigations](docs/SECURITY_MITIGATIONS.md) for validation scope, optimized ship caching, embedded Playground host rules, Windows packaging, and manual-only Pages workflow details.

## Feedback, Credits, and Release Information

Use the public repository's Issues page for nonsensitive bug reports with your build ID, Windows/browser version, reproduction steps and a relevant screenshot. Send private details to the maintainer through an agreed private channel. Share a backup only deliberately: the game does not upload bug reports or saves automatically. See the [reporting template](docs/FAQ.md#how-do-i-report-a-problem) and [contributing guidelines](CONTRIBUTING.md).

- [Credits and asset provenance](CREDITS.md)
- [Project licensing status (`Source-Available Personal-Use License`)](LICENSE.md) and [third-party notices](THIRD_PARTY_NOTICES.md)
- [Build/test status](SOURCE_SYNC.md) and [release-readiness checklist](docs/RELEASE_READINESS.md)
- [Contributing and issue guidelines](CONTRIBUTING.md)

This is an independent fan project. References to *Starflight*, *Star Trek*, *Star Wars* and *The Expanse* do not imply sponsorship or endorsement. A credit or reference is not a grant of rights to third-party material.
