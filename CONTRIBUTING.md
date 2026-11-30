# Contributing to Starflight: Junior Crew

Thank you for your interest in *Starflight: Junior Crew*. Please read the licensing and project guardrails below before opening an issue or submitting changes.

## Licensing Notice (Source-Available Personal-Use)

*Starflight: Junior Crew* is **not** licensed under MIT, Apache, GPL, or another permissive/open-source license. It is published under the project's custom **[Source-Available Personal-Use License](LICENSE.md)**:

- **Permitted:** Downloading, building, and running the project for personal, noncommercial play; inspecting the source for personal study; and making private modifications for your own noncommercial experimentation while retaining all copyright and third-party notices.
- **Requires Written Permission:** Redistributing, republishing, sublicensing, selling, providing paid access to, or commercially reusing the game or its project-owned source code, game data, dialogue, artwork, models, animations, music, sound effects, or recordings — as well as distributing modified versions or extracting assets for other projects.
- **GitHub Platform Rights & Contributions:** Viewing and forking this public repository on GitHub are permitted under GitHub's Terms of Service as noted in [LICENSE.md](LICENSE.md). By submitting a pull request, patch, or issue contribution to this repository, you confirm that it is your original work (or that you have authority to submit it) and grant the maintainer (`cptjamestiberiouskirk-pixel`) permission to include, adapt, and distribute it as part of the project under [LICENSE.md](LICENSE.md) and any future authorized project distributions.
- **Third-Party Material:** Bundled open-source libraries and fonts retain their respective licenses as documented in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [CREDITS.md](CREDITS.md).

## Reporting Bugs

Use GitHub Issues for **nonsensitive** bug reports using the [Bug Report template](.github/ISSUE_TEMPLATE/bug_report.md) (also documented in [docs/FAQ.md](docs/FAQ.md#how-do-i-report-a-problem)).

- Include the `BUILD-INFO.json` build ID (if using a private Windows tester build) or Git commit SHA, Windows and browser version, screen resolution/zoom, clear reproduction steps, and expected vs. actual behavior.
- **Privacy & Saves:** The game never uploads logs, screenshots, or saves automatically. Crop out unrelated personal desktop details in screenshots, share `.sfsave` backups only deliberately when needed to reproduce a bug, and send sensitive or private tester details through an agreed private channel rather than a public Issue.

## Development Setup and Validation

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for complete build, preview, and testing instructions.

1. Install **Node.js 24** (`>=22.12.0` minimum engine requirement) and Git.
2. Install dependencies with lifecycle scripts enabled so `scripts/guard-picomatch.mjs` runs:
   ```sh
   npm ci
   ```
3. Run the verification suite before opening a pull request:
   ```sh
   npm run typecheck
   npm run check:security
   npm test
   npm run build
   npm run check:build
   ```

## Project Guardrails

- **Preserve Core Compatibility:** Keep the established ship hull geometry/scale, 1986-inspired gameplay and equipment rules, campaign progression, and `.sfsave` mission compatibility intact.
- **Preserve Voice Mapping:** Crew recordings use FNV-1a hashes over exact UTF-8 dialogue lines, and alien recordings map to `aliens/<id>.mp3` in `starflight-dispatch-voices`. Do not alter canonical line IDs, casting, or hashed text inadvertently.
- **Testing Hygiene:** Keep audio muted during automated browser checks, use disposable browser profiles and synthetic fixtures (`test-fixtures/`), and never bind owner ports (`4174` or `4188`) in audit tooling.
- **Source Size & Styling:** Keep individual source files below the 900,000-byte static-analysis ceiling enforced by `tools/security/source-size.test.mjs`. If extracting UI modules from `App.tsx` or `GameInterface.tsx`, register them in Tailwind's source configuration.
- **Assets, Secrets, and Deployment:** Never commit `.env` files, API keys, `artifacts/` outputs, personal saves, or private Windows tester ZIPs. Do not modify third-party license notices or enable automatic GitHub Pages deployment without explicit maintainer authorization.
