## Summary

<!-- Briefly describe what this change fixes or improves and link any related Issue. -->

## Verification

- [ ] `npm run typecheck` passes
- [ ] `npm run check:security` passes
- [ ] `npm test` passes
- [ ] `npm run build` and `npm run check:build` pass

## Project Guidelines Checklist

- [ ] Existing `.sfsave` backups and browser save slots (A to E) remain compatible
- [ ] Canonical dialogue IDs and FNV-1a crew voice hashes are preserved (or intentionally not touched)
- [ ] Individual source files stay well below the 900 KB limit (`tools/security/source-size.test.mjs`)
- [ ] No `.env` files, credentials, `artifacts/` outputs, personal saves, or private Windows tester ZIPs are included
- [ ] Changes respect [LICENSE.md](../LICENSE.md) (`Source-Available Personal-Use License`), [CREDITS.md](../CREDITS.md), and [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)
