import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  shieldAppearance,
  advanceShieldTransition,
  advanceShieldImpactRipples,
  advanceShieldRechargePulse,
  advanceShieldCollapseBursts,
  armorImpactVisual,
  drawShieldImpactRipple,
  drawShieldCollapseBurst,
} from './utils/shield-effects';
import { armorAppearance } from './utils/armor-style';
import * as AppModule from './App';

function createMockGantryCanvas(width = 460, height = 280) {
  const calls: { method: string; args: any[]; strokeStyle?: any; fillStyle?: any }[] = [];
  const dataset: Record<string, string> = {};
  let savedDepth = 0;
  const gradient = { addColorStop: () => {} };
  const ctx: any = {
    canvas: null as any,
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
    globalAlpha: 1,
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    lineCap: 'butt',
    lineDashOffset: 0,
    shadowColor: '',
    shadowBlur: 0,
    save() {
      savedDepth++;
      calls.push({ method: 'save', args: [] });
    },
    restore() {
      savedDepth--;
      calls.push({ method: 'restore', args: [] });
    },
    clearRect(...args: any[]) {
      calls.push({ method: 'clearRect', args });
    },
    setTransform(...args: any[]) {
      calls.push({ method: 'setTransform', args });
    },
    setLineDash(...args: any[]) {
      calls.push({ method: 'setLineDash', args });
    },
    roundRect(...args: any[]) {
      calls.push({ method: 'roundRect', args });
    },
    rect(...args: any[]) {
      calls.push({ method: 'rect', args });
    },
    strokeRect(...args: any[]) {
      calls.push({ method: 'strokeRect', args });
    },
    fillRect(...args: any[]) {
      calls.push({ method: 'fillRect', args, fillStyle: this.fillStyle });
    },
    translate(...args: any[]) {
      calls.push({ method: 'translate', args });
    },
    rotate(...args: any[]) {
      calls.push({ method: 'rotate', args });
    },
    scale(...args: any[]) {
      calls.push({ method: 'scale', args });
    },
    beginPath() {
      calls.push({ method: 'beginPath', args: [] });
    },
    clip() {
      calls.push({ method: 'clip', args: [] });
    },
    closePath() {
      calls.push({ method: 'closePath', args: [] });
    },
    moveTo(...args: any[]) {
      calls.push({ method: 'moveTo', args });
    },
    lineTo(...args: any[]) {
      calls.push({ method: 'lineTo', args });
    },
    quadraticCurveTo(...args: any[]) {
      calls.push({ method: 'quadraticCurveTo', args });
    },
    arc(...args: any[]) {
      calls.push({ method: 'arc', args });
    },
    ellipse(...args: any[]) {
      calls.push({ method: 'ellipse', args, strokeStyle: this.strokeStyle });
    },
    fill() {
      calls.push({ method: 'fill', args: [], fillStyle: this.fillStyle });
    },
    stroke() {
      calls.push({ method: 'stroke', args: [], strokeStyle: this.strokeStyle });
    },
    fillText(...args: any[]) {
      calls.push({ method: 'fillText', args });
    },
    createLinearGradient() {
      return gradient;
    },
    createRadialGradient() {
      return gradient;
    },
    drawImage(...args: any[]) {
      calls.push({ method: 'drawImage', args });
    },
  };
  const canvas: any = {
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    dataset,
    getBoundingClientRect: () => ({ width, height }),
    getContext: () => ctx,
  };
  ctx.canvas = canvas;
  return { canvas, ctx, calls, dataset, getSavedDepth: () => savedDepth };
}

export function runPhaseBCombatScenesTests(): { passed: number; failed: number; results: string[] } {
  let passed = 0;
  let failed = 0;
  const results: string[] = [];

  const check = (ok: boolean, label: string) => {
    if (ok) {
      passed++;
      results.push(`PASS ${label}`);
    } else {
      failed++;
      results.push(`FAIL ${label}`);
    }
  };

  const prevWindow = (globalThis as any).window;
  if (typeof prevWindow === 'undefined') {
    (globalThis as any).window = { devicePixelRatio: 1 };
  }

  try {
    const appAny = AppModule as Record<string, any>;
    const appSource = fs.readFileSync(new URL('./App.tsx', import.meta.url), 'utf8');

    // 1. Dead getCachedArmorTileCanvas & Legacy TacticalShieldRipple Removal
    check(
      !('getCachedArmorTileCanvas' in appAny) && !appSource.includes('getCachedArmorTileCanvas'),
      'Dead getCachedArmorTileCanvas block is completely removed from App.tsx',
    );
    check(
      !appSource.includes('interface TacticalShieldRipple'),
      'Legacy circular TacticalShieldRipple interface is removed in favor of ShieldImpactRipple',
    );

    // 2. Gantry C0-C5 Conformal Shield Preview & 14px Berth Clearance Invariance
    const mockHullImg: any = { complete: true, naturalWidth: 1087, naturalHeight: 602 };
    const mockPodImg: any = { complete: true, naturalWidth: 496, naturalHeight: 824 };
    const mockAssets: any = {
      ship_hull_bare_topdown_1k: mockHullImg,
      ship_cargo_pod_sprite: mockPodImg,
    };

    let baselineHullW = 0;
    let baselineHullH = 0;

    for (let shieldClass = 0; shieldClass <= 5; shieldClass++) {
      const { canvas, calls, dataset, getSavedDepth } = createMockGantryCanvas(460, 280);
      AppModule.renderGantryShipCanvas(
        canvas,
        mockAssets,
        3, // engineClass
        12, // cargoPods
        4, // armorClass
        shieldClass,
        3, // missileClass
        3, // laserClass
      );

      check(getSavedDepth() === 0, `Gantry C${shieldClass} balances ctx.save() / ctx.restore()`);

      const hullDraw = calls.find((c) => c.method === 'drawImage' && c.args[0] === mockHullImg);
      check(!!hullDraw, `Gantry C${shieldClass} draws starship hull`);
      if (hullDraw) {
        if (shieldClass === 0) {
          baselineHullW = hullDraw.args[3];
          baselineHullH = hullDraw.args[4];
        } else {
          check(
            Math.abs(hullDraw.args[3] - baselineHullW) < 1e-4 &&
              Math.abs(hullDraw.args[4] - baselineHullH) < 1e-4,
            `Gantry C${shieldClass} hull dimensions stay invariant vs C0`,
          );
        }
      }

      const ellipses = calls.filter((c) => c.method === 'ellipse');
      if (shieldClass === 0) {
        check(
          ellipses.length === 2 && dataset.shieldTier === '0' && dataset.shieldBand === 'none',
          'Gantry C0 draws only berth pad + amber ring and stamps shieldTier=0',
        );
      } else {
        const berthRing = ellipses[1];
        const outerShield = ellipses[ellipses.length - 1];
        const berthRx = berthRing.args[2];
        const berthRy = berthRing.args[3];
        const bubbleRx = outerShield.args[2];
        const bubbleRy = outerShield.args[3];
        const expectedColor = shieldAppearance(shieldClass).primaryColor;
        check(
          Math.abs(berthRx - (bubbleRx + 14)) < 1e-4 &&
            Math.abs(berthRy - (bubbleRy + 14)) < 1e-4 &&
            berthRx <= 460 / 2 - 12 + 1e-4 &&
            berthRy <= 280 / 2 - 12 + 1e-4,
          `Gantry C${shieldClass} preserves exact 14px berth clearance and >=12px panel margin`,
        );
        check(
          dataset.shieldTier === String(shieldClass) &&
            dataset.shieldBand === 'preview' &&
            dataset.shieldColor === expectedColor,
          `Gantry C${shieldClass} renders distinct ${shieldAppearance(shieldClass).name} conformal field (${expectedColor})`,
        );
      }
    }

    // 3. Tactical Combat Player Hit Resolution: Ripple, Block Audio Flag, Collapse, and Armor Sparks
    const resolvePlayerHit = appAny.resolvePlayerCombatHitOutcome;
    const resolveAlienHit = appAny.resolveAlienCombatHitOutcome;
    const stepRegen = appAny.stepCombatShieldRegen;
    const createArmorFx = appAny.createArmorImpactFx;
    const advanceFlashes = appAny.advanceArmorImpactFlashes;
    const drawFlash = appAny.drawArmorImpactFlash;
    const drawBowShock = appAny.drawDescentBowShock;

    check(
      typeof resolvePlayerHit === 'function' &&
        typeof resolveAlienHit === 'function' &&
        typeof stepRegen === 'function' &&
        typeof createArmorFx === 'function' &&
        typeof advanceFlashes === 'function' &&
        typeof drawFlash === 'function' &&
        typeof drawBowShock === 'function',
      'App.tsx exports pure tactical combat & descent FX helpers wired into live scenes',
    );

    if (typeof resolvePlayerHit === 'function') {
      // 3a. Shielded player absorbs hit without bleedthrough -> ripple + shieldBlocked = true
      const absorbed = resolvePlayerHit({
        defense: {
          shields: 1200,
          armor: 750,
          hull: 250,
          shieldClass: 3,
          armorClass: 2,
          shieldsRaised: true,
          inNebula: false,
        },
        damage: 200,
        x: 2,
        y: -3,
        angle: Math.PI / 4,
        shipHeading: -Math.PI / 2,
      });
      check(
        absorbed.shieldBlocked === true &&
          absorbed.shieldCollapsed === false &&
          !!absorbed.ripple &&
          absorbed.ripple.shieldClass === 3 &&
          Math.abs(absorbed.ripple.angle - Math.PI / 4) < 1e-6 &&
          Math.abs(absorbed.ripple.shipHeading - -Math.PI / 2) < 1e-6 &&
          absorbed.collapseBurst === null &&
          absorbed.armorFx === null,
        'Shielded player hit absorbed cleanly sets shieldBlocked=true and spawns directional C3 ShieldImpactRipple',
      );

      // Step ripple & render on mock canvas
      const steppedRipples = advanceShieldImpactRipples([absorbed.ripple], 0.15);
      const { ctx: rpCtx, getSavedDepth: rpDepth } = createMockGantryCanvas(320, 240);
      drawShieldImpactRipple(rpCtx, 160, 120, 100, 55.4, steppedRipples[0], 2.0);
      check(steppedRipples.length === 1 && rpDepth() === 0, 'Player directional ShieldImpactRipple steps and renders cleanly');

      // 3b. Heavy hit collapses shields >0 -> 0 AND bleeds into armor -> collapse burst + armor sparks, shieldBlocked = false
      const bleed = resolvePlayerHit({
        defense: {
          shields: 50,
          armor: 1000,
          hull: 250,
          shieldClass: 4,
          armorClass: 3,
          shieldsRaised: true,
          inNebula: false,
        },
        damage: 450,
        x: 0,
        y: 0,
        angle: -Math.PI / 3,
        shipHeading: 0.5,
      });
      check(
        bleed.shieldBlocked === false &&
          bleed.shieldCollapsed === true &&
          !!bleed.ripple &&
          !!bleed.collapseBurst &&
          bleed.collapseBurst.shieldClass === 4 &&
          bleed.collapseBurst.shards.length === shieldAppearance(4).collapseShards &&
          !!bleed.armorFx &&
          bleed.armorFx.sparks.length === armorImpactVisual(3).sparkCount &&
          bleed.armorFx.flash.latticeDisperse === true,
        'Bleedthrough hit triggers C4 ShieldCollapseBurst, suppresses shieldBlock audio, and spawns C3 Crystalline Matrix sparks + lattice flash',
      );

      const { ctx: cbCtx, getSavedDepth: cbDepth } = createMockGantryCanvas(320, 240);
      drawShieldCollapseBurst(cbCtx, 160, 120, 100, 55.4, bleed.collapseBurst, 2.0);
      const expiredBursts = advanceShieldCollapseBursts([bleed.collapseBurst], 1.2);
      check(cbDepth() === 0 && expiredBursts.length === 0, 'ShieldCollapseBurst renders balanced paths and prunes past maxLife');
    }

    // 4. Armor Class 0-5 Unshielded Deflection Sparks & Contact Flash
    if (typeof createArmorFx === 'function' && typeof advanceFlashes === 'function' && typeof drawFlash === 'function') {
      for (let tier = 0; tier <= 5; tier++) {
        const expected = armorImpactVisual(tier);
        const fx = createArmorFx({ x: 1, y: 2, angle: 0.4, armorClass: tier });
        const sparkColors = new Set(fx.sparks.map((s: any) => s.color));
        check(
          fx.sparks.length === expected.sparkCount &&
            sparkColors.has(expected.primarySpark) &&
            sparkColors.has(expected.secondarySpark) &&
            fx.flash.flashColor === expected.flashColor &&
            fx.flash.latticeDisperse === (tier >= 3),
          `Armor Class ${tier} (${expected.materialName}) spawns ${expected.sparkCount} dual-tone sparks and ${tier >= 3 ? 'lattice dispersion' : 'metallic'} contact flash`,
        );

        const { ctx: flCtx, getSavedDepth: flDepth, calls: flCalls } = createMockGantryCanvas(320, 240);
        drawFlash(flCtx, 160, 120, { ...fx.flash, life: 0.08 }, 2.0);
        const strokes = flCalls.filter((c) => c.method === 'stroke').length;
        check(
          flDepth() === 0 && (tier >= 3 ? strokes >= 2 : strokes === 0),
          `Armor Class ${tier} contact flash renders balanced canvas ops${tier >= 3 ? ' with lattice flare rings' : ''}`,
        );

        const mid = advanceFlashes([fx.flash], 0.1);
        const done1 = advanceFlashes(mid, 1.0);
        const done2 = advanceFlashes(done1, 0.5);
        check(mid.length === 1 && done1.length === 0 && done2.length === 0, `Armor Class ${tier} flash stepper prunes cleanly past saturation`);
      }
    }

    // 5. Alien Combat Hit Resolution (Shield Ripple, 0-pt Collapse, and Unshielded Sparks)
    if (typeof resolveAlienHit === 'function') {
      const alienAbsorb = resolveAlienHit({
        prevShields: 800,
        maxShields: 1000,
        prevHull: 300,
        maxArmor: 300,
        damage: 250,
        inNebula: false,
        x: 4,
        y: 8,
        angle: -Math.PI / 2,
      });
      check(
        alienAbsorb.hitLocation === 'shields' &&
          alienAbsorb.nextShields === 550 &&
          !!alienAbsorb.ripple &&
          alienAbsorb.ripple.isAlien === true &&
          alienAbsorb.collapseBurst === null &&
          alienAbsorb.armorFx === null,
        'Player weapon hit on shielded alien spawns alien ShieldImpactRipple without collapse',
      );

      const alienCollapse = resolveAlienHit({
        prevShields: 200,
        maxShields: 1500,
        prevHull: 400,
        maxArmor: 400,
        damage: 350,
        inNebula: false,
        x: 4,
        y: 8,
        angle: -Math.PI / 2,
      });
      check(
        alienCollapse.hitLocation === 'shields' &&
          alienCollapse.nextShields === 0 &&
          !!alienCollapse.ripple &&
          !!alienCollapse.collapseBurst &&
          alienCollapse.collapseBurst.isAlien === true,
        'Depleting alien shields to 0 spawns alien ShieldCollapseBurst',
      );

      const alienUnshielded = resolveAlienHit({
        prevShields: 0,
        maxShields: 1000,
        prevHull: 600,
        maxArmor: 600,
        damage: 200,
        inNebula: false,
        x: 4,
        y: 8,
        angle: 0,
      });
      check(
        alienUnshielded.hitLocation === 'armor' &&
          alienUnshielded.nextHull === 400 &&
          alienUnshielded.ripple === null &&
          !!alienUnshielded.armorFx,
        'Player weapon hit on unshielded alien spawns armor deflection sparks & flash',
      );
    }

    // 6. +20 Pass Shield Regeneration & Recharge Sweep Stepper
    if (typeof stepRegen === 'function') {
      const regenActive = stepRegen({
        shieldPoints: 1400,
        shieldClass: 3,
        shieldsRaised: true,
        shieldSubsystemHealth: 100,
        inNebula: false,
      });
      check(
        regenActive.recharged === true &&
          regenActive.nextShieldPoints === 1420 &&
          !!regenActive.pulse &&
          regenActive.pulse.shieldClass === 3,
        '+20 combat pass regeneration restores shield points and triggers ShieldRechargePulse',
      );

      const midPulse = advanceShieldRechargePulse(regenActive.pulse, 0.22);
      const endPulse = advanceShieldRechargePulse(midPulse, 0.5);
      const extraTickPulse = advanceShieldRechargePulse(endPulse, 0.25);
      check(
        !!midPulse && midPulse.life > 0 && midPulse.life < midPulse.maxLife && endPulse === null && extraTickPulse === null,
        'ShieldRechargePulse advances rechargeProgress and stays null across extra ticks past saturation',
      );

      const regenFull = stepRegen({
        shieldPoints: 1500,
        shieldClass: 3,
        shieldsRaised: true,
        shieldSubsystemHealth: 100,
        inNebula: false,
      });
      const regenNebula = stepRegen({
        shieldPoints: 900,
        shieldClass: 3,
        shieldsRaised: true,
        shieldSubsystemHealth: 100,
        inNebula: true,
      });
      check(
        !regenFull.recharged && regenFull.pulse === null && !regenNebula.recharged && regenNebula.pulse === null,
        'Full shields or nebula suppression skip redundant recharge pulses',
      );
    }

    // 7. Atmospheric Descent Leading-Edge Plasma Bow-Shock & Scene Transition Bounds
    if (typeof drawBowShock === 'function') {
      const { ctx: shCtx, calls: shCalls, getSavedDepth: shDepth } = createMockGantryCanvas(640, 360);
      const drawnShielded = drawBowShock({
        ctx: shCtx,
        x: 320,
        y: 195,
        shipLength: 180,
        headingRad: -Math.PI / 2,
        progress: 0.42,
        shieldsActive: true,
        shieldClass: 4,
        irisProgress: 1,
        armorClass: 2,
        nowSec: 1.5,
      });
      const hasFullScreenWash = shCalls.some(
        (c) => c.method === 'fillRect' && c.args[2] >= 640 && c.args[3] >= 360,
      );
      const usedShieldColor = shCalls.some(
        (c) => c.method === 'stroke' && String(c.strokeStyle).toLowerCase() === shieldAppearance(4).primaryColor.toLowerCase(),
      );
      check(
        drawnShielded && shDepth() === 0 && !hasFullScreenWash && usedShieldColor,
        'Shielded atmospheric descent renders conformal standoff bow-shock with shieldAppearance(C4) rim interaction and no flat screen wash',
      );

      const { ctx: unCtx, calls: unCalls, getSavedDepth: unDepth } = createMockGantryCanvas(640, 360);
      const drawnUnshielded = drawBowShock({
        ctx: unCtx,
        x: 320,
        y: 195,
        shipLength: 180,
        headingRad: -Math.PI / 2,
        progress: 0.42,
        shieldsActive: false,
        shieldClass: 0,
        irisProgress: 0,
        armorClass: 5,
        nowSec: 1.5,
      });
      const usedArmorAccent = unCalls.some(
        (c) => c.method === 'stroke' && String(c.strokeStyle).toLowerCase() === armorAppearance(5).accent.toLowerCase(),
      );
      check(
        drawnUnshielded && unDepth() === 0 && usedArmorAccent,
        'Unshielded atmospheric descent renders tight leading-edge ablation shock along armorAppearance(C5).accent',
      );

      const { ctx: lateCtx } = createMockGantryCanvas(640, 360);
      check(
        !drawBowShock({
          ctx: lateCtx,
          x: 320,
          y: 210,
          shipLength: 180,
          headingRad: -Math.PI / 2,
          progress: 0.9,
          shieldsActive: true,
          shieldClass: 2,
          armorClass: 1,
        }),
        'Late landing flare (>0.82 progress) suppresses re-entry bow-shock cleanly',
      );
    }

    // 8. Transition Stepper Saturation Check (Extra Tick Past Target) & Scene Wiring Contracts
    let tState = { irisProgress: 0, nebulaDissolve: 0 };
    for (let i = 0; i < 10; i++) {
      tState = advanceShieldTransition(tState, true, 5, 2500, false, 0.1);
    }
    const extraRaise = advanceShieldTransition(tState, true, 5, 2500, false, 0.1);
    check(
      tState.irisProgress === 1 && extraRaise.irisProgress === 1 && extraRaise.nebulaDissolve === 0,
      'Shield iris transition clamps at 1 without oscillating on extra ticks past saturation',
    );

    check(
      appSource.includes('shieldTransitionRef') &&
        appSource.includes('playShieldBlock()') &&
        appSource.includes('drawOrbitShip(') &&
        appSource.includes('drawBayDeparture(') &&
        appSource.includes('nebulaDissolve') &&
        appSource.includes('rechargeProgress'),
      'App.tsx wires shieldTransitionRef, playShieldBlock, drawOrbitShip, drawBayDeparture, nebulaDissolve, and rechargeProgress',
    );
  } finally {
    if (prevWindow === undefined) delete (globalThis as any).window;
    else (globalThis as any).window = prevWindow;
  }

  return { passed, failed, results };
}
