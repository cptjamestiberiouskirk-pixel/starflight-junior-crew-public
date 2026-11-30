import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { drawConformalShield, shieldAppearance } from './utils/shield-effects';
import { drawUnifiedPlayerShip } from './utils/helper';
import { drawOrbitShip } from './utils/orbit-ship-renderer';
import { configuredOrbitModel, drawBayDeparture, initOrbitModelFromScenes } from './utils/bay-renderer';
import { drawCockpitWindow } from './utils/cockpit-bay';
import { armorAppearance } from './utils/armor-style';

class RecordedPath2D {
  readonly d: string;
  constructor(d = '') {
    this.d = d;
  }
}

interface RecordedCall {
  method: string;
  args: any[];
  strokeStyle: any;
  fillStyle: any;
  globalAlpha: number;
  clipD: string | null;
}

function createRecordingContext(width = 1440, height = 900) {
  const calls: RecordedCall[] = [];
  const dataset: Record<string, string> = {};
  const clipStack: (string | null)[] = [null];
  const ctx: any = {
    canvas: {
      width,
      height,
      clientWidth: width,
      clientHeight: height,
      dataset,
      getBoundingClientRect: () => ({ width, height }),
    },
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
    globalAlpha: 1,
    strokeStyle: '#000000',
    fillStyle: '#000000',
    shadowColor: '',
    shadowBlur: 0,
    lineWidth: 1,
    lineCap: 'butt',
    lineDashOffset: 0,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    record(method: string, args: any[]) {
      calls.push({
        method,
        args,
        strokeStyle: this.strokeStyle,
        fillStyle: this.fillStyle,
        globalAlpha: this.globalAlpha,
        clipD: clipStack[clipStack.length - 1] ?? null,
      });
    },
    save() {
      clipStack.push(clipStack[clipStack.length - 1] ?? null);
      this.record('save', []);
    },
    restore() {
      if (clipStack.length > 1) clipStack.pop();
      this.record('restore', []);
    },
    clearRect(...args: any[]) {
      this.record('clearRect', args);
    },
    fillRect(...args: any[]) {
      this.record('fillRect', args);
    },
    strokeRect(...args: any[]) {
      this.record('strokeRect', args);
    },
    rect(...args: any[]) {
      this.record('rect', args);
    },
    roundRect(...args: any[]) {
      this.record('roundRect', args);
    },
    translate(...args: any[]) {
      this.record('translate', args);
    },
    rotate(...args: any[]) {
      this.record('rotate', args);
    },
    scale(...args: any[]) {
      this.record('scale', args);
    },
    setTransform(...args: any[]) {
      this.record('setTransform', args);
    },
    setLineDash(...args: any[]) {
      this.record('setLineDash', args);
    },
    beginPath() {
      this.record('beginPath', []);
    },
    closePath() {
      this.record('closePath', []);
    },
    moveTo(...args: any[]) {
      this.record('moveTo', args);
    },
    lineTo(...args: any[]) {
      this.record('lineTo', args);
    },
    quadraticCurveTo(...args: any[]) {
      this.record('quadraticCurveTo', args);
    },
    arc(...args: any[]) {
      this.record('arc', args);
    },
    ellipse(...args: any[]) {
      this.record('ellipse', args);
    },
    clip(path?: any) {
      if (path && typeof path.d === 'string') {
        clipStack[clipStack.length - 1] = path.d;
      } else {
        clipStack[clipStack.length - 1] = 'current-path';
      }
      this.record('clip', path ? [path] : []);
    },
    fill(...args: any[]) {
      this.record('fill', args);
    },
    stroke(...args: any[]) {
      this.record('stroke', args);
    },
    fillText(...args: any[]) {
      this.record('fillText', args);
    },
    drawImage(...args: any[]) {
      this.record('drawImage', args);
    },
    createLinearGradient(...args: any[]) {
      const stops: [number, string][] = [];
      return {
        args,
        stops,
        addColorStop(offset: number, color: string) {
          stops.push([offset, color]);
        },
      };
    },
    createRadialGradient(...args: any[]) {
      const stops: [number, string][] = [];
      return {
        args,
        stops,
        addColorStop(offset: number, color: string) {
          stops.push([offset, color]);
        },
      };
    },
    createImageData(w: number, h: number) {
      return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
    },
    putImageData(...args: any[]) {
      this.record('putImageData', args);
    },
  };
  return { ctx: ctx as CanvasRenderingContext2D, calls, dataset };
}

export async function runPhaseBFlightOrbitBayTests() {
  let passed = 0;
  let failed = 0;
  const results: string[] = [];
  const check = (ok: boolean, label: string) => {
    if (ok) passed++;
    else failed++;
    results.push(`${ok ? 'PASS' : 'FAIL'} ${label}`);
  };

  // 1. Starport Gantry Preview outer ellipse concentricity across Classes 1-5
  for (let tier = 1; tier <= 5; tier++) {
    const bubbleRx = 154;
    const bubbleRy = 96;
    const berthRx = bubbleRx + 14;
    const berthRy = bubbleRy + 14;
    const { ctx, calls } = createRecordingContext(460, 280);
    // Simulate berth pad + amber ring drawn first
    ctx.ellipse(0, 0, berthRx + 8, berthRy + 8, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 0, berthRx, berthRy, 0, 0, Math.PI * 2);

    const drawn = drawConformalShield({
      ctx,
      shieldClass: tier,
      shipWidth: 210,
      shipHeight: 116,
      overrideRx: bubbleRx,
      overrideRy: bubbleRy,
      chargeRatio: 0.2, // Even low charge on gantry preview must keep coherent outer perimeter
      rechargeProgress: 0.5, // Even with active recharge sweep, outer shell must be final ellipse
      nowSec: 1.37,
      gantryPreview: true,
      recordDataset: true,
    });
    const ellipses = calls.filter((c) => c.method === 'ellipse');
    const lastEllipse = ellipses[ellipses.length - 1];
    check(
      drawn &&
        Math.abs(berthRx - (lastEllipse.args[2] + 14)) < 1e-6 &&
        Math.abs(berthRy - (lastEllipse.args[3] + 14)) < 1e-6,
      `Gantry preview Class ${tier} preserves exact final-ellipse 14px berth clearance (${lastEllipse.args[2]}, ${lastEllipse.args[3]})`,
    );
  }

  // 2. drawUnifiedPlayerShip Class 0-5 conformal shields, iris sweep, nebula suppression, gantry bounds & <6px marker
  {
    // Class 0 draws no shield strokes
    const { ctx: c0, calls: calls0 } = createRecordingContext(300, 200);
    drawUnifiedPlayerShip({
      ctx: c0,
      x: 150,
      y: 100,
      headingRad: 0,
      lengthPx: 64,
      engineClass: 0,
      isMoving: false,
      cargoPodsCount: 0,
      shieldsActive: false,
      inNebula: false,
      shieldClass: 0,
      nowSec: 1.0,
    });
    // Only the fallback hull polygon stroke is drawn (1 stroke)
    check(calls0.filter((c) => c.method === 'stroke').length === 1, 'drawUnifiedPlayerShip Class 0 draws hull only without shield strokes');

    // Classes 1-5 each stroke with their canonical primary shield color and balance save/restore
    for (let tier = 1; tier <= 5; tier++) {
      const { ctx, calls } = createRecordingContext(300, 200);
      drawUnifiedPlayerShip({
        ctx,
        x: 150,
        y: 100,
        headingRad: 0.25,
        lengthPx: 64,
        engineClass: 1,
        isMoving: true,
        cargoPodsCount: 2,
        shieldsActive: true,
        inNebula: false,
        shieldClass: tier,
        shieldRatio: 0.9,
        irisProgress: 1,
        rechargeProgress: 0.35,
        nowSec: 2.0,
      });
      const expectedPrimary = shieldAppearance(tier).primaryColor;
      const hasPrimaryStroke = calls.some((c) => c.method === 'stroke' && c.strokeStyle === expectedPrimary);
      const saves = calls.filter((c) => c.method === 'save').length;
      const restores = calls.filter((c) => c.method === 'restore').length;
      check(hasPrimaryStroke && saves === restores, `drawUnifiedPlayerShip Class ${tier} renders conformal shield in ${expectedPrimary} with balanced save/restore`);
    }

    // Legacy call without shieldClass defaults to Class 1 (#38bdf8) when shieldsActive: true
    const { ctx: legacyCtx, calls: legacyCalls } = createRecordingContext(300, 200);
    drawUnifiedPlayerShip({
      ctx: legacyCtx,
      x: 100,
      y: 100,
      headingRad: 0,
      lengthPx: 64,
      engineClass: 1,
      isMoving: false,
      cargoPodsCount: 0,
      shieldsActive: true,
      inNebula: false,
      nowSec: 0.5,
    });
    check(
      legacyCalls.some((c) => c.method === 'stroke' && c.strokeStyle === shieldAppearance(1).primaryColor),
      'Legacy drawUnifiedPlayerShip call without shieldClass defaults to Class 1 conformal screen',
    );

    // Partial iris transition applies bow-to-stern clip rect
    const { ctx: irisCtx, calls: irisCalls } = createRecordingContext(300, 200);
    drawUnifiedPlayerShip({
      ctx: irisCtx,
      x: 100,
      y: 100,
      headingRad: 0,
      lengthPx: 64,
      engineClass: 1,
      isMoving: false,
      cargoPodsCount: 0,
      shieldsActive: true,
      inNebula: false,
      shieldClass: 2,
      irisProgress: 0.45,
      nowSec: 1.0,
    });
    check(
      irisCalls.some((c) => c.method === 'rect') && irisCalls.some((c) => c.method === 'clip'),
      'Partial irisProgress applies bow-to-stern reveal clip during raise/lower transition',
    );

    // Nebula keeps #5 magenta ellipse (0.72 * shipW, 0.90 * shipH surrounding entire hull & aft wings), suppresses default iris, and supports nebulaDissolve crackle
    const { ctx: nebCtx, calls: nebCalls } = createRecordingContext(300, 200);
    drawUnifiedPlayerShip({
      ctx: nebCtx,
      x: 100,
      y: 100,
      headingRad: 0,
      lengthPx: 64,
      engineClass: 1,
      isMoving: false,
      cargoPodsCount: 0,
      shieldsActive: true,
      inNebula: true,
      shieldClass: 4,
      nebulaDissolve: 0.75,
      nowSec: 1.2,
    });
    const nebEllipses = nebCalls.filter((c) => c.method === 'ellipse');
    check(
      nebEllipses.length === 1 && Math.abs(nebEllipses[0].args[2] - 64 * 0.72) < 1e-4,
      'Nebula outline ellipse (0.72 * shipW, 0.90 * shipH) surrounds entire hull and aft wings inside nebulae',
    );
    check(
      nebCalls.some((c) => c.method === 'stroke' && c.strokeStyle === '#e879f9'),
      'Nebula dissolve renders ionization suppression crackle when entering nebula',
    );

    // Gantry override via drawUnifiedPlayerShip preserves exact final ellipse
    const { ctx: gpCtx, calls: gpCalls } = createRecordingContext(460, 280);
    drawUnifiedPlayerShip({
      ctx: gpCtx,
      x: 230,
      y: 140,
      headingRad: 0,
      lengthPx: 180,
      engineClass: 2,
      isMoving: false,
      cargoPodsCount: 4,
      shieldsActive: true,
      inNebula: false,
      shieldClass: 5,
      gantryPreview: true,
      overrideShieldRx: 142,
      overrideShieldRy: 88,
      nowSec: 0.8,
    });
    const gpEllipses = gpCalls.filter((c) => c.method === 'ellipse');
    const gpLast = gpEllipses[gpEllipses.length - 1];
    check(gpLast.args[2] === 142 && gpLast.args[3] === 88, 'drawUnifiedPlayerShip forwards overrideShieldRx/Ry and gantryPreview accurately');

    // Zoomed-out < 6px marker uses tier primaryColor and suppresses when depleted/nebula/lowered
    for (const tier of [1, 3, 5]) {
      const { ctx: mCtx, calls: mCalls } = createRecordingContext(120, 120);
      drawUnifiedPlayerShip({
        ctx: mCtx,
        x: 60,
        y: 60,
        headingRad: 0,
        lengthPx: 3,
        engineClass: 1,
        isMoving: false,
        cargoPodsCount: 0,
        shieldsActive: true,
        inNebula: false,
        shieldClass: tier,
        shieldRatio: 0.8,
        irisProgress: 1,
      });
      const arcStrokes = mCalls.filter((c) => c.method === 'arc' && c.args[2] === 4.5);
      const primaryStrokes = mCalls.filter((c) => c.method === 'stroke' && c.strokeStyle === shieldAppearance(tier).primaryColor);
      check(arcStrokes.length === 1 && primaryStrokes.length === 1, `<6px marker strokes 4.5px shield ring in Class ${tier} primary color`);
    }
    const { ctx: mDepleted, calls: mDepCalls } = createRecordingContext(120, 120);
    drawUnifiedPlayerShip({
      ctx: mDepleted,
      x: 60,
      y: 60,
      headingRad: 0,
      lengthPx: 3,
      engineClass: 1,
      isMoving: false,
      cargoPodsCount: 0,
      shieldsActive: true,
      inNebula: false,
      shieldClass: 4,
      shieldRatio: 0,
      irisProgress: 1,
    });
    check(mDepCalls.filter((c) => c.method === 'arc').length === 0, '<6px marker omits shield ring when shieldRatio is 0');
  }

  // 3. 3D Orbit: configuredOrbitModel + drawOrbitShip with Tripo 3D armor crests & drawOrbitShieldShell
  {
    const prevDoc = (globalThis as any).document;
    (globalThis as any).document = {
      createElement: (tag: string) => {
        if (tag === 'canvas') {
          const { ctx } = createRecordingContext(256, 256);
          return {
            width: 256,
            height: 256,
            getContext: () => ctx,
          };
        }
        return {};
      },
    };
    try {
      const loader = new GLTFLoader();
      const [bayBytes, kitBytes, armorBytes] = await Promise.all([
        fs.readFile(new URL('./assets/models/docking-bay.glb', import.meta.url)),
        fs.readFile(new URL('./assets/models/ship-outfitting-kit.glb', import.meta.url)),
        fs.readFile(new URL('./assets/models/ship-armor-kit.glb', import.meta.url)),
      ]);
      const [bayGltf, kitGltf, armorGltf] = await Promise.all([
        loader.parseAsync(bayBytes.buffer.slice(bayBytes.byteOffset, bayBytes.byteOffset + bayBytes.byteLength), ''),
        loader.parseAsync(kitBytes.buffer.slice(kitBytes.byteOffset, kitBytes.byteOffset + kitBytes.byteLength), ''),
        loader.parseAsync(armorBytes.buffer.slice(armorBytes.byteOffset, armorBytes.byteOffset + armorBytes.byteLength), ''),
      ]);
      const tex = new THREE.Texture();
      const maps = new Map<number, THREE.Texture>([
        [1, tex],
        [2, tex],
        [3, tex],
        [4, tex],
        [5, tex],
      ]);
      const seeded = initOrbitModelFromScenes(bayGltf.scene, kitGltf.scene, armorGltf.scene, maps);
      check(seeded, 'initOrbitModelFromScenes wires docking-bay hull, outfitting kit, and Tripo 3D armor kit');

      for (let tier = 0; tier <= 5; tier++) {
        const cfg = { engineClass: 2, cargoPodsCount: tier * 2, armorClass: tier, laserClass: tier, missileClass: tier };
        const orbitModel = configuredOrbitModel(cfg);
        check(
          !!orbitModel && orbitModel.userData.armorCoverage.armorCrestsVisible === tier,
          `configuredOrbitModel exposes ${tier}/5 visible 3D Tripo armor crests for armorClass ${tier}`,
        );

        const { ctx, calls, dataset } = createRecordingContext(320, 240);
        const ok = drawOrbitShip(ctx, 160, 120, 48, 0.35 + tier * 0.1, cfg, {
          shieldsRaised: tier > 0,
          shieldClass: tier,
          shieldRatio: 0.85,
          nowSec: 1.5,
          irisProgress: tier > 0 ? 1 : 0,
        });
        const armorMeta = JSON.parse(dataset.orbitShipArmor || '{}');
        check(
          ok &&
            dataset.orbitShipMode === 'modeled-cpu' &&
            armorMeta.armorCrestsVisible === tier &&
            dataset.orbitShieldTier === String(tier) &&
            calls.some((c) => c.method === 'drawImage'),
          `drawOrbitShip renders 3D modeled vessel (armorClass ${tier}) and stamps orbitShieldTier=${tier}`,
        );
      }

      // Lowered or depleted shields stamp orbitShieldTier = '0'
      const { ctx: loweredCtx, dataset: loweredData } = createRecordingContext(320, 240);
      drawOrbitShip(
        loweredCtx,
        160,
        120,
        48,
        1.2,
        { engineClass: 3, cargoPodsCount: 4, armorClass: 3, laserClass: 2, missileClass: 1 },
        { shieldsRaised: false, shieldClass: 4, shieldRatio: 1, nowSec: 2.0 },
      );
      check(loweredData.orbitShieldTier === '0', 'drawOrbitShip sets orbitShieldTier=0 when shields are lowered');
    } finally {
      if (prevDoc === undefined) delete (globalThis as any).document;
      else (globalThis as any).document = prevDoc;
    }
  }

  // 4. 3D Docking Bay: drawCockpitWindow Class 0-5 nose-brow coaming & drawBayDeparture threshold shimmer
  {
    const prevPath2D = (globalThis as any).Path2D;
    (globalThis as any).Path2D = RecordedPath2D;
    try {
      const aperturePath = 'M133 96H1307L1355 208L1329 702L1159 770H281L111 702L85 208Z';
      const outerPath = 'M88 42H1352L1410 183L1383 750L1190 824H250L57 750L30 183Z';
      const facePath = 'M120 78H1320L1375 202L1349 718L1168 790H272L91 718L65 202Z';

      // Class 0: zero coaming geometry inside aperture clip
      const { ctx: c0, calls: calls0, dataset: data0 } = createRecordingContext(1440, 900);
      drawCockpitWindow(c0, 1440, 900, false, 1, 0);
      const apertureVerts0 = calls0.filter(
        (c) => c.clipD === aperturePath && (c.method === 'moveTo' || c.method === 'lineTo' || c.method === 'arc'),
      );
      check(
        data0.cockpitArmorTier === '0' && apertureVerts0.length === 0,
        'drawCockpitWindow Class 0 draws zero exterior nose-brow coaming vertices inside aperture',
      );

      // Classes 1-5: distinct styled coaming strictly bounded inside y = 736..770 and tapering toward x = 720
      for (let tier = 1; tier <= 5; tier++) {
        const { ctx, calls, dataset } = createRecordingContext(1440, 900);
        drawCockpitWindow(ctx, 1440, 900, tier % 2 === 0, 0.85, tier);
        const coamingPoints = calls.filter(
          (c) => c.clipD === aperturePath && (c.method === 'moveTo' || c.method === 'lineTo' || c.method === 'arc'),
        );
        const allWithinBand = coamingPoints.every((c) => {
          const y = c.args[1];
          const r = c.method === 'arc' ? c.args[2] : 0;
          return y - r >= 736 - 1e-6 && y + r <= 770 + 1e-6;
        });
        // Check centerline taper: points near x=720 sit lower (larger y) than outer cheek points near x=196
        const cheekLine = coamingPoints.find((c) => c.method === 'lineTo' && Math.abs(c.args[0] - 196) < 1);
        const centerLine = coamingPoints.find((c) => c.method === 'lineTo' && Math.abs(c.args[0] - 720) < 1);
        const tapersTowardCenter = !!cheekLine && !!centerLine && centerLine.args[1] > cheekLine.args[1];

        // Accent color stroke present inside aperture
        const expectedAccent = armorAppearance(tier).accent;
        const hasAccent = calls.some(
          (c) => c.clipD === aperturePath && c.method === 'stroke' && c.strokeStyle === expectedAccent,
        );

        // Continuous cockpit frame paths remain intact
        const strokedPaths = calls
          .filter((c) => c.method === 'stroke' && c.args[0] instanceof RecordedPath2D)
          .map((c) => (c.args[0] as RecordedPath2D).d);
        const frameIntact =
          strokedPaths.includes(outerPath) && strokedPaths.includes(facePath) && strokedPaths.includes(aperturePath);

        check(
          dataset.cockpitArmorTier === String(tier) &&
            coamingPoints.length > 20 &&
            allWithinBand &&
            tapersTowardCenter &&
            hasAccent &&
            frameIntact,
          `drawCockpitWindow Class ${tier} (${armorAppearance(tier).materialName}) stays strictly in y=736..770, tapers to x=720, and preserves cockpit frame`,
        );
      }

      // drawBayDeparture threshold shimmer + dataset telemetry
      // At progress = 0.82 during departure, doors are open (doorOpen = 1) and distance ~ 100m (near blast door plane)
      const { ctx: bayCtx, calls: bayCalls, dataset: bayDataset } = createRecordingContext(1280, 720);
      drawBayDeparture(
        bayCtx,
        1280,
        720,
        0.82,
        { engineClass: 3, cargoPodsCount: 6, armorClass: 4, shieldClass: 5, laserClass: 2, missileClass: 2 },
        'High',
        false,
      );
      const bayMeta = JSON.parse(bayDataset.bay || '{}');
      const shimmerStrokeIdx = bayCalls.findIndex(
        (c) => c.method === 'stroke' && c.strokeStyle === shieldAppearance(5).primaryColor,
      );
      const cockpitOuterIdx = bayCalls.findIndex(
        (c) => c.method === 'stroke' && c.args[0] instanceof RecordedPath2D && c.args[0].d === outerPath,
      );
      check(
        shimmerStrokeIdx >= 0 &&
          cockpitOuterIdx > shimmerStrokeIdx &&
          bayDataset.cockpitArmorTier === '4' &&
          bayMeta.armorClass === 4 &&
          bayMeta.shieldClass === 5,
        'drawBayDeparture renders threshold shield shimmer before drawCockpitWindow and records armorClass/shieldClass in dataset.bay',
      );

      // Class 0 shield in drawBayDeparture skips shimmer
      const { ctx: bayNoShieldCtx, calls: bayNoShieldCalls, dataset: bayNoShieldDataset } = createRecordingContext(1280, 720);
      drawBayDeparture(
        bayNoShieldCtx,
        1280,
        720,
        0.82,
        { engineClass: 1, cargoPodsCount: 0, armorClass: 0, shieldClass: 0 },
        'High',
        false,
      );
      const bayMeta0 = JSON.parse(bayNoShieldDataset.bay || '{}');
      const anyShieldRim = [1, 2, 3, 4, 5].some((t) =>
        bayNoShieldCalls.some((c) => c.method === 'stroke' && c.strokeStyle === shieldAppearance(t).primaryColor),
      );
      check(
        !anyShieldRim && bayMeta0.armorClass === 0 && bayMeta0.shieldClass === 0,
        'drawBayDeparture omits threshold shimmer when shieldClass is 0',
      );
    } finally {
      if (prevPath2D === undefined) delete (globalThis as any).Path2D;
      else (globalThis as any).Path2D = prevPath2D;
    }
  }

  return { passed, failed, results };
}
