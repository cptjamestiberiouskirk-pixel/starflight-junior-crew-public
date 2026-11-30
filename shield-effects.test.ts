import assert from 'node:assert/strict';
import {
  shieldAppearance,
  clampShieldTier,
  conformalShieldEnvelope,
  conformalShieldPoint,
  shieldStabilityState,
  advanceShieldTransition,
  createShieldImpactRipple,
  advanceShieldImpactRipples,
  createShieldRechargePulse,
  advanceShieldRechargePulse,
  createShieldCollapseBurst,
  advanceShieldCollapseBursts,
  armorImpactVisual,
  drawConformalShield,
  drawShieldImpactRipple,
  drawShieldCollapseBurst,
  drawOrbitShieldShell,
  drawBayThresholdShieldShimmer,
} from './utils/shield-effects';

function mockCanvasContext() {
  const ops: string[] = [];
  const dataset: Record<string, string> = {};
  const gradient = { addColorStop: () => {} };
  const ctx: any = {
    canvas: { dataset },
    globalAlpha: 1,
    strokeStyle: '',
    fillStyle: '',
    shadowColor: '',
    shadowBlur: 0,
    lineWidth: 1,
    lineCap: 'butt',
    lineDashOffset: 0,
    save: () => ops.push('save'),
    restore: () => ops.push('restore'),
    beginPath: () => ops.push('beginPath'),
    closePath: () => ops.push('closePath'),
    moveTo: (x: number, y: number) => {
      assert(Number.isFinite(x) && Number.isFinite(y), 'moveTo must be finite');
      ops.push('moveTo');
    },
    lineTo: (x: number, y: number) => {
      assert(Number.isFinite(x) && Number.isFinite(y), 'lineTo must be finite');
      ops.push('lineTo');
    },
    arc: (x: number, y: number, r: number) => {
      assert(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(r) && r >= 0, 'arc must be valid');
      ops.push('arc');
    },
    ellipse: (x: number, y: number, rx: number, ry: number) => {
      assert(Number.isFinite(x + y + rx + ry) && rx >= 0 && ry >= 0, 'ellipse must be valid');
      ops.push('ellipse');
    },
    rect: () => ops.push('rect'),
    clip: () => ops.push('clip'),
    fill: () => ops.push('fill'),
    stroke: () => ops.push('stroke'),
    fillRect: () => ops.push('fillRect'),
    setLineDash: () => ops.push('setLineDash'),
    translate: () => ops.push('translate'),
    rotate: () => ops.push('rotate'),
    scale: () => ops.push('scale'),
    createRadialGradient: () => gradient,
    createLinearGradient: () => gradient,
  };
  return { ctx: ctx as CanvasRenderingContext2D, ops, dataset };
}

export function runShieldEffectsTests() {
  let passed = 0;
  let failed = 0;
  const results: string[] = [];
  const check = (ok: boolean, label: string) => {
    if (ok) passed++;
    else failed++;
    results.push(`${ok ? 'PASS' : 'FAIL'} ${label}`);
  };

  // 1. Tier clamping & distinct Class 1–5 profiles
  for (const invalid of [NaN, Infinity, -Infinity, -3, 0]) {
    check(clampShieldTier(invalid) === 0, `Invalid/zero shield class ${String(invalid)} clamps to 0`);
  }
  check(clampShieldTier(3.9) === 3 && clampShieldTier(99) === 5, 'Fractional and over-max shield classes bound to 0..5');

  const tiers = [1, 2, 3, 4, 5].map((t) => shieldAppearance(t));
  check(new Set(tiers.map((t) => t.name)).size === 5, 'All five shield classes map to canonical Starflight shield names');
  check(new Set(tiers.map((t) => t.primaryColor)).size === 5, 'All five shield classes have distinct primary field colors');
  for (let i = 1; i < tiers.length; i++) {
    check(
      tiers[i].fillAlpha > tiers[i - 1].fillAlpha &&
        tiers[i].collapseShards > tiers[i - 1].collapseShards &&
        tiers[i].rippleHalfSpanRad > tiers[i - 1].rippleHalfSpanRad,
      `Class ${i + 1} increases visual field density, ripple span, and collapse shard count over Class ${i}`,
    );
  }
  check(!tiers[0].hexLattice && tiers[2].hexLattice && tiers[4].hexLattice, 'Phase Shield (C3) and Quantum Ward (C5) enable geodesic hex lattice');
  check(!tiers[1].tachyonArcs && tiers[3].tachyonArcs && tiers[4].tachyonArcs, 'Tachyon Aegis (C4) and Quantum Ward (C5) enable Cherenkov tachyon filaments');

  // 2. Hull-conformal envelope vs Starport berth constraint
  const freeEnv = conformalShieldEnvelope(108.7, 60.2);
  check(freeEnv.rx > freeEnv.ry * 1.4 && !freeEnv.constrainedToBerth, 'Free-flight envelope conforms to elongated 1087:602 hull silhouette');
  const nose = conformalShieldPoint(freeEnv, 0);
  const tail = conformalShieldPoint(freeEnv, Math.PI);
  check(nose.x > Math.abs(tail.x), 'Forward saucer bulge shifts nose boundary slightly ahead of stern');

  // Verify every extreme hull/wingtip-laser/pod/nozzle/landing-gear point stays strictly inside even the innermost C5 shell (s=2 -> scale 0.93)
  const hullAndGearExtremes: readonly [number, number][] = [
    [-0.50, 0.379], // aft pylon nozzle corner
    [-0.40, 0.500], // rear delta wing + Class 5 laser barrel
    [-0.15, 0.474], // forward delta wing root
    [0.45, 0.211],  // forward command saucer shoulder
    [0.50, 0.128],  // bow tip
    [-0.41, 0.610], // aft deployed landing gear footpad
    [0.37, 0.610],  // forward deployed landing gear footpad
  ];
  const innerScale = 1 - 2 * 0.035;
  const allInsideInnerShell = hullAndGearExtremes.every(([u, v]) => {
    const px = u * 108.7;
    const py = v * 60.2;
    const dx = (px - freeEnv.foreOffset * innerScale) / (freeEnv.rx * innerScale);
    if (Math.abs(dx) >= 1) return false;
    const sa = Math.sqrt(1 - dx * dx);
    const yBound = freeEnv.ry * (1 + freeEnv.saucerBulge * dx) * sa * innerScale;
    return Math.abs(py) < yBound;
  });
  check(allInsideInnerShell, 'Conformal shield outer and innermost harmonic shells clear 100% of hull, wingtip lasers, nozzles, and landing gear without clipping');

  const gantryEnv = conformalShieldEnvelope(200, 110, 148, 92);
  check(gantryEnv.constrainedToBerth && gantryEnv.rx === 148 && gantryEnv.ry === 92 && gantryEnv.foreOffset === 0, 'Gantry override strictly preserves exact berth bubbleRx/bubbleRy clearance');

  // 3. Stability bands & deterministic flicker
  check(shieldStabilityState(1.0, 2.5).band === 'coherent' && shieldStabilityState(0.6, 2.5).flickerAlpha === 1, '60–100% shield charge stays coherent');
  check(shieldStabilityState(0.42, 1.2).band === 'stressed', '25–59% shield charge enters stressed harmonic band');
  const crit = shieldStabilityState(0.1, 1.7);
  check(crit.band === 'critical' && crit.flickerAlpha >= 0.28 && crit.flickerAlpha < 1 && crit.phaseGapRad > 0.2, 'Sub-25% shield charge sputters with deterministic phase gap');
  check(shieldStabilityState(0, 1.0).band === 'depleted' && shieldStabilityState(0, 1.0).flickerAlpha === 0, 'Depleted shields report zero alpha');
  check(shieldStabilityState(0.15, 3.14159).flickerAlpha === shieldStabilityState(0.15, 3.14159).flickerAlpha, 'Flicker curve is pure and deterministic');

  // 4. Iris raise/lower sweep & nebula suppression
  let trans = { irisProgress: 0, nebulaDissolve: 0 };
  for (let step = 0; step < 7; step++) trans = advanceShieldTransition(trans, true, 3, 1500, false, 0.1, 0.45);
  check(trans.irisProgress === 1 && trans.nebulaDissolve === 0, 'Raising shields reaches and holds full iris envelope within 0.5s');
  for (let step = 0; step < 6; step++) trans = advanceShieldTransition(trans, true, 3, 1500, true, 0.1, 0.45);
  check(trans.irisProgress === 0 && trans.nebulaDissolve === 1, 'Entering nebula collapses active iris while activating ionization dissolve');

  // 5. Directional impact ripples, recharge pulses & 0-pt collapse bursts
  const ripple = createShieldImpactRipple({ x: 4, y: -2, angle: Math.PI / 3, shipHeading: 0.2, shieldClass: 4, damage: 350, maxCapacity: 2000 });
  check(ripple.shieldClass === 4 && ripple.intensity > 0.3 && ripple.life === 0, 'Impact ripple records bearing, class, and scaled severity');
  const midRipples = advanceShieldImpactRipples([ripple], 0.2);
  check(midRipples.length === 1 && midRipples[0].life === 0.2, 'Active ripple advances life');
  check(advanceShieldImpactRipples(midRipples, 0.5).length === 0, 'Expired ripple is pruned cleanly');

  const pulse = createShieldRechargePulse(2, 0.5);
  check(advanceShieldRechargePulse(pulse, 0.25)?.life === 0.25 && advanceShieldRechargePulse(pulse, 0.6) === null, 'Recharge sweep advances and terminates at maxLife');

  const burst = createShieldCollapseBurst({ x: 0, y: 0, shieldClass: 5 });
  check(burst.shards.length === 16 && advanceShieldCollapseBursts([burst], 0.3).length === 1 && advanceShieldCollapseBursts([burst], 0.9).length === 0, 'Class 5 collapse burst spawns 16 deterministic shards and expires cleanly');

  // 6. Distinct Class 1–5 unshielded armor impact specs
  const armorSpecs = [1, 2, 3, 4, 5].map((c) => armorImpactVisual(c));
  check(new Set(armorSpecs.map((a) => a.materialName)).size === 5 && armorSpecs[4].sparkCount > armorSpecs[0].sparkCount, 'All five armor classes expose distinct combat deflection spark profiles');

  // 7. Canvas & 3D orbital draw helpers execute cleanly without throwing or leaking save/restore
  for (let tier = 1; tier <= 5; tier++) {
    const { ctx, ops, dataset } = mockCanvasContext();
    const drawn = drawConformalShield({
      ctx,
      shieldClass: tier,
      shipWidth: 96,
      chargeRatio: 0.75,
      irisProgress: 0.85,
      rechargeProgress: 0.4,
      nowSec: 1.25,
      recordDataset: true,
    });
    const saves = ops.filter((o) => o === 'save').length;
    const restores = ops.filter((o) => o === 'restore').length;
    check(drawn && saves === restores && dataset.shieldTier === String(tier), `Class ${tier} drawConformalShield balances save/restore and stamps dataset`);

    drawShieldImpactRipple(ctx, 120, 80, 96, undefined, { ...ripple, shieldClass: tier as any, life: 0.12 }, 1.5);
    drawShieldCollapseBurst(ctx, 120, 80, 96, undefined, createShieldCollapseBurst({ x: 0, y: 0, shieldClass: tier }), 1.5);
    const orbitDrawn = drawOrbitShieldShell(ctx, 128, 128, 60, 0.8, tier, 0.9, 2.0, 1.0);
    check(orbitDrawn && dataset.orbitShieldTier === String(tier), `Class ${tier} drawOrbitShieldShell projects 3D orbital rings cleanly`);
  }

  // Path2D guard for Node SSR vs browser
  if (typeof globalThis.Path2D !== 'undefined') {
    const { ctx } = mockCanvasContext();
    check(drawBayThresholdShieldShimmer(ctx, 1280, 720, 3, 1.0, 102, 1.5), 'Bay threshold shimmer renders when crossing open blast doors');
  }
  const { ctx: zeroCtx } = mockCanvasContext();
  check(!drawConformalShield({ ctx: zeroCtx, shieldClass: 0, shipWidth: 96 }), 'Class 0 shield draws nothing');

  return { passed, failed, results };
}
