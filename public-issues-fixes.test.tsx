import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import UpgradeComparison from './components/UpgradeComparison';
import NavigationDestination from './components/NavigationDestination';
import { UNIVERSE } from './galaxy';
import { planetSensorSummary } from './utils/planet-scans';
import { RACE_BANTER_LIBRARY, getAllBanterLines } from './banter';
import { isBanterLine } from './voice';

export function runPublicIssuesFixesTests() {
  let passed = 0;
  const results: string[] = [];
  const check = (cond: unknown, label: string) => {
    assert(cond, label);
    passed++;
    results.push(`PASS ${label}`);
  };

  // Issue #9.1: UpgradeComparison at Class 0 armor shows 250 -> 500 (not 0 -> 500)
  const armorC0Html = render(
    <UpgradeComparison
      kind="armor"
      level={0}
      current={undefined}
      next={{ name: 'Class 1 Armor', mass: 10, buy: 1500, armor: 500 }}
    />,
  );
  check(
    armorC0Html.includes('250 <span aria-label="becomes">→</span> <strong>500</strong>'),
    'Issue #9.1: Class 0 -> 1 armor comparison displays base 250 -> 500 capacity',
  );
  const shieldC0Html = render(
    <UpgradeComparison
      kind="shielding"
      level={0}
      current={undefined}
      next={{ name: 'Class 1 Shield', mass: 8, buy: 2000, shield: 500 }}
    />,
  );
  check(
    shieldC0Html.includes('0 <span aria-label="becomes">→</span> <strong>500</strong>'),
    'Issue #9.1: Class 0 -> 1 shielding comparison still starts from 0 capacity',
  );

  // Issue #9.2: Leaving-orbit banter lines match sublight zero-fuel orbit departure while keeping voice hashes registered
  const thrynnBreak = RACE_BANTER_LIBRARY.Thrynn?.break_orbit ?? [];
  const elowanBreak = RACE_BANTER_LIBRARY.Elowan?.break_orbit ?? [];
  const retiredFuelLine = 'Leaving orbit. Fuel cost of departure: 1.2 m³. Expected profit margin: satisfactory.';
  const retiredHyperspaceLine = 'Ascending into the deep quiet of hyperspace once more.';
  check(
    !thrynnBreak.includes(retiredFuelLine) && thrynnBreak.length >= 3,
    'Issue #9.2: Thrynn break_orbit excludes false 1.2 m3 fuel-cost line',
  );
  check(
    !elowanBreak.includes(retiredHyperspaceLine) && elowanBreak.length >= 3,
    'Issue #9.2: Elowan break_orbit excludes false hyperspace departure line',
  );
  check(
    getAllBanterLines().includes(retiredFuelLine) &&
      getAllBanterLines().includes(retiredHyperspaceLine) &&
      isBanterLine(retiredFuelLine) &&
      isBanterLine(retiredHyperspaceLine),
    'Issue #9.2: Retired break_orbit lines remain registered in voice hash table for backwards compatibility',
  );

  // Issue #4: Arth sensor summary preserves canonical stats and appends subterranean Starport Arth lore note
  const arth = UNIVERSE.stars.find((s) => s.x === 125 && s.y === 100)?.planets.find((p) => p.isHomeworld);
  assert(arth, 'Arth homeworld exists at [125, 100]');
  const arthSummary = planetSensorSummary(arth);
  check(
    arthSummary.includes('Bio density: 0%') &&
      arthSummary.includes('Methane, Hydrogen Cyanide') &&
      arthSummary.includes('Subterranean Starport Arth'),
    'Issue #4: Arth sensor reading preserves canonical stats and explains subterranean shelter complex',
  );
  const otherPlanet = UNIVERSE.stars.find((s) => s.x === 125 && s.y === 100)?.planets.find((p) => !p.isHomeworld);
  assert(otherPlanet, 'Non-homeworld planet exists in Arth system');
  check(
    !planetSensorSummary(otherPlanet).includes('Subterranean Starport Arth'),
    'Issue #4: Non-homeworld sensor summary has no Arth shelter note',
  );

  // Issue #8: NavigationDestination advertises Space shortcut when in approach range
  const navPlanets = [
    { name: 'Arth', orderIndex: 0, isHomeworld: true, currentX: 0, currentY: 0, renderSize: 15 },
    { name: 'Planet 2', orderIndex: 1, isHomeworld: false, currentX: 180, currentY: 0, renderSize: 10 },
  ];
  const arthNavHtml = render(
    <NavigationDestination
      planets={navPlanets}
      focus={0}
      onFocus={() => {}}
      x={0}
      y={20}
      dockAvailable
      busy={false}
      onDock={() => {}}
      onOrbit={() => {}}
      onManeuver={() => {}}
      canManeuver
    />,
  );
  const planet2NavHtml = render(
    <NavigationDestination
      planets={navPlanets}
      focus={1}
      onFocus={() => {}}
      x={180}
      y={15}
      dockAvailable
      busy={false}
      onDock={() => {}}
      onOrbit={() => {}}
      onManeuver={() => {}}
      canManeuver
    />,
  );
  check(
    arthNavHtml.includes('Dock at Starport Arth') && arthNavHtml.includes('(Space)'),
    'Issue #8: Homeworld in-range card advertises Space shortcut on Dock action',
  );
  check(
    planet2NavHtml.includes('Orbit Planet 2') && planet2NavHtml.includes('(Space)'),
    'Issue #8: Ordinary planet in-range card advertises Space shortcut on Orbit action',
  );

  // Issue #3.2: Node.js version alignment across package.json, README.md, SOURCE_SYNC.md, and docs/DEVELOPMENT.md
  const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
  const readme = fs.readFileSync(new URL('./README.md', import.meta.url), 'utf8');
  const sourceSync = fs.readFileSync(new URL('./SOURCE_SYNC.md', import.meta.url), 'utf8');
  const devDoc = fs.readFileSync(new URL('./docs/DEVELOPMENT.md', import.meta.url), 'utf8');
  check(
    pkg.engines?.node === '>=22.12.0' &&
      readme.includes('Node.js 22.12+') &&
      sourceSync.includes('Node.js 22.12+') &&
      devDoc.includes('Node.js 22.12+'),
    'Issue #3.2: README.md, SOURCE_SYNC.md, and docs/DEVELOPMENT.md align with package.json >=22.12.0',
  );

  // Issues #2, #5, #6, #7, #8, #9 source & structural invariants in App.tsx and GameInterface.tsx
  const appSrc = fs.readFileSync(new URL('./App.tsx', import.meta.url), 'utf8');
  const giSrc = fs.readFileSync(new URL('./GameInterface.tsx', import.meta.url), 'utf8');

  // Issue #5: Landed starship renders AFTER currentSurfaceState.minerals.forEach so crystals never draw over hull
  const mineralsLoopIdx = appSrc.indexOf('currentSurfaceState.minerals.forEach');
  const landedShipBlockIdx = appSrc.indexOf('// 3. LANDED STARSHIP (ship_hull_bare_topdown_1k.png INTEGRATION)');
  const sonarPulseIdx = appSrc.indexOf('// EXPANDING CYAN SONAR PULSE RING');
  check(
    mineralsLoopIdx > 0 && landedShipBlockIdx > mineralsLoopIdx && sonarPulseIdx > landedShipBlockIdx,
    'Issue #5: Landed starship draws above surface mineral deposits and below active sonar/rover FX',
  );

  // Issue #6: updateDirectionFromKeys zeroes activeDirectionVector when leaving steering views, and rover deploy/board clears direction
  const keyFnStart = appSrc.indexOf('const updateDirectionFromKeys = () => {');
  const keyFnSlice = appSrc.slice(keyFnStart, keyFnStart + 650);
  check(
    keyFnStart > 0 &&
      !keyFnSlice.includes('if (!isSpaceManeuver) return;') &&
      keyFnSlice.includes('if (!isSpaceManeuver)') &&
      keyFnSlice.includes('dx: 0, dy: 0'),
    'Issue #6: updateDirectionFromKeys clears activeDirectionVector when outside steering views',
  );
  const boardIdx = appSrc.indexOf('const handleBoardStarship = useCallback');
  const boardSlice = appSrc.slice(boardIdx, boardIdx + 500);
  check(
    boardIdx > 0 && boardSlice.includes('setActiveDirectionVector({ dx: 0, dy: 0 })'),
    'Issue #6: Boarding starship from rover clears activeDirectionVector',
  );

  // Issue #7: enterOrbit guards against active cinematics, and breakOrbit places ship within renderSize + 16 approach range
  const enterOrbitIdx = appSrc.indexOf('const enterOrbit = useCallback');
  const enterOrbitSlice = appSrc.slice(enterOrbitIdx, enterOrbitIdx + 320);
  check(
    enterOrbitIdx > 0 && enterOrbitSlice.includes("if (cinematicStateRef.current !== 'none') return;"),
    'Issue #7: enterOrbit ignores triggers while a docking/launch cinematic is active',
  );

  // Issue #8: Space goes through a ref, and the keyboard effect does not depend on per-frame planet positions.
  const kbStart = appSrc.indexOf('  // Keyboard and Input Handling');
  const kbBlurCleanup = appSrc.indexOf("window.removeEventListener('blur', clearHeldInput);", kbStart);
  const kbDepsEnd = appSrc.indexOf('  ]);', kbBlurCleanup);
  const kbDeps = appSrc.slice(appSrc.lastIndexOf('}, [', kbDepsEnd), kbDepsEnd);
  check(
    kbStart > 0 &&
      appSrc.includes('systemSpaceArrivalRef.current()') &&
      !/\bcurrentPlanets\b|\bnearbyPlanet\b|\benterOrbit\b|\bdockWithStarport\b/.test(kbDeps),
    'Issue #8: keyboard effect calls Space through systemSpaceArrivalRef and does not list per-frame planet values as dependencies',
  );
  const spaceStart = appSrc.indexOf('systemSpaceArrivalRef.current = () => {');
  const spaceBody = appSrc.slice(spaceStart, spaceStart + 900);
  check(
    spaceStart > 0 && /if \(focusIdx !== null\) \{[\s\S]*?\} else if \(nearbyPlanet\)/.test(spaceBody),
    'Issue #8: with a planet focused, Space never falls back to a different nearby planet',
  );
  const breakOrbitIdx = appSrc.indexOf('const breakOrbit = useCallback');
  const breakOrbitSlice = appSrc.slice(breakOrbitIdx, breakOrbitIdx + 1400);
  check(
    breakOrbitIdx > 0 &&
      !breakOrbitSlice.includes('p.renderSize + 14') &&
      breakOrbitSlice.includes('Math.SQRT1_2'),
    'Issue #7: breakOrbit places vessel within circular approach range (<= renderSize + 16)',
  );

  // Verify breakOrbit math across all planet renderSizes in UNIVERSE
  for (const star of UNIVERSE.stars) {
    for (const p of star.planets) {
      const step = Math.floor((p.renderSize + 11) * Math.SQRT1_2);
      const dist = Math.hypot(step, step);
      assert(
        dist > p.renderSize && dist <= p.renderSize + 16,
        `breakOrbit offset (${step}, ${step}) at renderSize=${p.renderSize} must lie in (${p.renderSize}, ${p.renderSize + 16}] (got ${dist})`,
      );
    }
  }
  passed++;
  results.push('PASS Issue #7: breakOrbit offset lies strictly outside planet disc and inside approach range for all universe planets');

  // Issue #2.1, #2.3, #2.4, #2.6 & #9.1 in GameInterface.tsx
  check(
    giSrc.includes('Vessel Name') && giSrc.includes('Unchristened'),
    'Issue #2.1: Docking Bay pre-flight checklist includes explicit Vessel Name status card',
  );
  check(
    giSrc.includes('disabled={!hasSavedMission}') && giSrc.includes('autoFocus={!hasSavedMission}'),
    'Issue #2.3: CONTINUE MISSION is disabled when no saves exist and autoFocus moves to START NEW MISSION',
  );
  check(
    appSrc.includes('Saved to Slot') && giSrc.includes('saveToastLabel'),
    'Issue #2.4: Manual save displays slot-specific confirmation instead of generic Autosaved',
  );
  check(
    giSrc.includes("scrollIntoView({ block: 'nearest' })"),
    'Issue #2.6: Personnel roster scrolls newly enlisted/selected officer into view',
  );
  check(
    giSrc.includes('Standard Hull (250 pts)'),
    'Issue #9.1: Ship Configuration labels Class 0 armor as Standard Hull (250 pts) instead of None Installed',
  );

  return { passed, failed: 0, results };
}
