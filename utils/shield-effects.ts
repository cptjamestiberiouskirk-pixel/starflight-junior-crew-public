import {orbitShipAttitude} from './system-flight';

/**
 * Unified Class 1–5 procedural conformal shield geometry, state transitions,
 * directional weapon impact ripples, recharge sweeps, collapse bursts, and
 * 2D / 3D orbital & bay-threshold rendering helpers.
 *
 * Pure visual presentation: shield capacities, hit multipliers, fuel burn,
 * nebula suppression rules, and save compatibility remain unchanged.
 */

export type ShieldTier = 0 | 1 | 2 | 3 | 4 | 5;
export type ShieldStabilityBand = 'depleted' | 'critical' | 'stressed' | 'coherent';

export interface ShieldTierProfile {
  tier: ShieldTier;
  name: string;
  architecture: string;
  primaryColor: string;
  secondaryColor: string;
  coreColor: string;
  fillAlpha: number;
  shellCount: number;
  emitterNodes: number;
  hexLattice: boolean;
  tachyonArcs: boolean;
  quantumCrown: boolean;
  pulseHz: number;
  rippleHalfSpanRad: number;
  collapseShards: number;
}

const PROFILES: readonly ShieldTierProfile[] = [
  {
    tier: 0,
    name: 'No Shielding',
    architecture: 'Unshielded hull',
    primaryColor: '#64748b',
    secondaryColor: '#94a3b8',
    coreColor: '#cbd5e1',
    fillAlpha: 0,
    shellCount: 0,
    emitterNodes: 0,
    hexLattice: false,
    tachyonArcs: false,
    quantumCrown: false,
    pulseHz: 0,
    rippleHalfSpanRad: 0,
    collapseShards: 0,
  },
  {
    tier: 1,
    name: 'Deflector Screen',
    architecture: 'Single-membrane electrostatic particle screen',
    primaryColor: '#38bdf8',
    secondaryColor: '#7dd3fc',
    coreColor: '#e0f2fe',
    fillAlpha: 0.06,
    shellCount: 1,
    emitterNodes: 2,
    hexLattice: false,
    tachyonArcs: false,
    quantumCrown: false,
    pulseHz: 1.2,
    rippleHalfSpanRad: 0.74,
    collapseShards: 8,
  },
  {
    tier: 2,
    name: 'Harmonic Barrier',
    architecture: 'Dual-shell standing-wave interference barrier',
    primaryColor: '#00f0ff',
    secondaryColor: '#2dd4bf',
    coreColor: '#ccfbf1',
    fillAlpha: 0.085,
    shellCount: 2,
    emitterNodes: 4,
    hexLattice: false,
    tachyonArcs: false,
    quantumCrown: false,
    pulseHz: 1.8,
    rippleHalfSpanRad: 0.96,
    collapseShards: 10,
  },
  {
    tier: 3,
    name: 'Phase Shield',
    architecture: 'Phase-shifted geodesic hex lattice envelope',
    primaryColor: '#818cf8',
    secondaryColor: '#c084fc',
    coreColor: '#f3e8ff',
    fillAlpha: 0.105,
    shellCount: 2,
    emitterNodes: 4,
    hexLattice: true,
    tachyonArcs: false,
    quantumCrown: false,
    pulseHz: 2.3,
    rippleHalfSpanRad: 1.08,
    collapseShards: 12,
  },
  {
    tier: 4,
    name: 'Tachyon Aegis',
    architecture: 'Twin Cherenkov bow-wake & tachyon filament aegis',
    primaryColor: '#e879f9',
    secondaryColor: '#38bdf8',
    coreColor: '#fae8ff',
    fillAlpha: 0.12,
    shellCount: 3,
    emitterNodes: 4,
    hexLattice: false,
    tachyonArcs: true,
    quantumCrown: false,
    pulseHz: 3.2,
    rippleHalfSpanRad: 1.24,
    collapseShards: 14,
  },
  {
    tier: 5,
    name: 'Quantum Ward',
    architecture: 'Multi-layered auric-prismatic quantum ward lattice',
    primaryColor: '#facc15',
    secondaryColor: '#22d3ee',
    coreColor: '#fef9c3',
    fillAlpha: 0.14,
    shellCount: 3,
    emitterNodes: 6,
    hexLattice: true,
    tachyonArcs: true,
    quantumCrown: true,
    pulseHz: 2.7,
    rippleHalfSpanRad: 1.42,
    collapseShards: 16,
  },
];

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);
const finiteOr = (v: number | undefined, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

export function clampShieldTier(value: number | undefined): ShieldTier {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(5, Math.floor(value))) as ShieldTier;
}

export function shieldAppearance(shieldClass: number | undefined): ShieldTierProfile {
  return PROFILES[clampShieldTier(shieldClass)];
}

export interface ConformalShieldEnvelope {
  rx: number;
  ry: number;
  foreOffset: number;
  saucerBulge: number;
  constrainedToBerth: boolean;
}

/**
 * Computes a hull-conformal ovoid envelope around the 1087x602 (~1.8056:1) vessel.
 * When `overrideRx`/`overrideRy` are supplied (Starport gantry berth pad), the outer
 * perimeter stays strictly bounded by `(overrideRx, overrideRy)` to preserve the
 * 14px berth-ring clearance across every installed equipment configuration.
 */
export function conformalShieldEnvelope(
  shipWidth: number,
  shipHeight?: number,
  overrideRx?: number,
  overrideRy?: number,
): ConformalShieldEnvelope {
  if (
    typeof overrideRx === 'number' &&
    typeof overrideRy === 'number' &&
    Number.isFinite(overrideRx) &&
    Number.isFinite(overrideRy) &&
    overrideRx > 0 &&
    overrideRy > 0
  ) {
    return {
      rx: overrideRx,
      ry: overrideRy,
      foreOffset: 0,
      saucerBulge: 0,
      constrainedToBerth: true,
    };
  }
  const w = Math.max(1, finiteOr(shipWidth, 64));
  const h = Math.max(1, finiteOr(shipHeight, w * (602 / 1087)));
  return {
    rx: w * 0.72,
    ry: h * 0.9,
    foreOffset: w * 0.005,
    saucerBulge: -0.08,
    constrainedToBerth: false,
  };
}

/** Evaluates a point and outward unit normal on the conformal shield contour. */
export function conformalShieldPoint(
  envelope: ConformalShieldEnvelope,
  angleRad: number,
  scale = 1,
): { x: number; y: number; nx: number; ny: number } {
  const a = finiteOr(angleRad, 0);
  const s = Math.max(0, finiteOr(scale, 1));
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const bulge = 1 + envelope.saucerBulge * ca;
  const x = (envelope.foreOffset + envelope.rx * ca) * s;
  const y = envelope.ry * sa * bulge * s;
  // Tangent derivatives dx/da, dy/da -> outward normal (+dy/da, -dx/da)
  const dxDa = -envelope.rx * sa;
  const dyDa = envelope.ry * (ca * bulge - sa * envelope.saucerBulge * sa);
  const nLen = Math.hypot(dyDa, -dxDa) || 1;
  return { x, y, nx: dyDa / nLen, ny: -dxDa / nLen };
}

export interface ShieldStability {
  chargeRatio: number;
  band: ShieldStabilityBand;
  flickerAlpha: number;
  phaseGapRad: number;
  stressMix: number;
}

/** Deterministic stability & flicker curve so tests and replays are reproducible. */
export function shieldStabilityState(chargeRatio: number, nowSec = 0): ShieldStability {
  const r = clamp01(chargeRatio);
  const t = finiteOr(nowSec, 0);
  if (r <= 0) {
    return { chargeRatio: 0, band: 'depleted', flickerAlpha: 0, phaseGapRad: Math.PI, stressMix: 1 };
  }
  if (r >= 0.6) {
    return { chargeRatio: r, band: 'coherent', flickerAlpha: 1, phaseGapRad: 0, stressMix: 0 };
  }
  if (r >= 0.25) {
    const u = (0.6 - r) / 0.35; // 0..1 across stressed range
    const wave = 0.5 + 0.5 * Math.sin(t * 9.5) * Math.cos(t * 4.2);
    return {
      chargeRatio: r,
      band: 'stressed',
      flickerAlpha: 1 - u * 0.22 * wave,
      phaseGapRad: u * 0.18,
      stressMix: u * 0.45,
    };
  }
  const u = (0.25 - r) / 0.25; // 0..1 across critical range
  const sputter = Math.abs(Math.sin(t * 19.3 + Math.sin(t * 7.1) * 1.4));
  return {
    chargeRatio: r,
    band: 'critical',
    flickerAlpha: Math.max(0.28, 0.85 - 0.52 * sputter * (0.45 + 0.55 * u)),
    phaseGapRad: 0.22 + u * 0.34,
    stressMix: 0.55 + u * 0.45,
  };
}

export interface ShieldTransitionState {
  /** 0 = fully lowered, 1 = fully raised iris envelope. */
  irisProgress: number;
  /** 0 = normal space, 1 = fully suppressed by nebula ionization. */
  nebulaDissolve: number;
}

/** Smoothly advances raise/lower iris sweep (default 0.45s) and nebula suppression. */
export function advanceShieldTransition(
  prev: ShieldTransitionState,
  shieldsRaised: boolean,
  shieldClass: number,
  shieldPoints: number,
  inNebula: boolean,
  dtSec: number,
  durationSec = 0.45,
): ShieldTransitionState {
  const dt = Math.max(0, Math.min(0.25, finiteOr(dtSec, 0)));
  const rate = dt / Math.max(0.05, finiteOr(durationSec, 0.45));
  const activeTarget = clampShieldTier(shieldClass) > 0 && shieldsRaised && shieldPoints > 0 && !inNebula ? 1 : 0;
  const curIris = clamp01(prev?.irisProgress ?? activeTarget);
  const nextIris =
    activeTarget > curIris
      ? Math.min(activeTarget, curIris + rate)
      : activeTarget < curIris
        ? Math.max(activeTarget, curIris - rate * 1.15)
        : activeTarget;

  const nebTarget = inNebula && clampShieldTier(shieldClass) > 0 ? 1 : 0;
  const curNeb = clamp01(prev?.nebulaDissolve ?? nebTarget);
  const nextNeb =
    nebTarget > curNeb
      ? Math.min(nebTarget, curNeb + rate * 0.9)
      : nebTarget < curNeb
        ? Math.max(nebTarget, curNeb - rate)
        : nebTarget;

  return { irisProgress: nextIris, nebulaDissolve: nextNeb };
}

export interface ShieldImpactRipple {
  x: number;
  y: number;
  /** World-space bearing from vessel center toward impact point. */
  angle: number;
  /** Vessel heading at impact (for local-frame conformal projection). */
  shipHeading: number;
  shieldClass: ShieldTier;
  life: number;
  maxLife: number;
  /** Normalized hit severity (0.25..1). */
  intensity: number;
  color?: string;
}

export function createShieldImpactRipple(input: {
  x: number;
  y: number;
  angle: number;
  shipHeading?: number;
  shieldClass?: number;
  damage?: number;
  maxCapacity?: number;
  maxLife?: number;
  color?: string;
}): ShieldImpactRipple {
  const tier = clampShieldTier(input.shieldClass ?? 1) || 1;
  const profile = shieldAppearance(tier);
  const cap = Math.max(100, finiteOr(input.maxCapacity, tier * 500));
  const dmg = Math.max(1, finiteOr(input.damage, 80));
  const intensity = Math.max(0.3, Math.min(1, 0.3 + (dmg / cap) * 1.4));
  return {
    x: finiteOr(input.x, 0),
    y: finiteOr(input.y, 0),
    angle: finiteOr(input.angle, 0),
    shipHeading: finiteOr(input.shipHeading, 0),
    shieldClass: tier as ShieldTier,
    life: 0,
    maxLife: Math.max(0.18, finiteOr(input.maxLife, 0.48)),
    intensity,
    color: input.color || profile.primaryColor,
  };
}

export function advanceShieldImpactRipples(ripples: readonly ShieldImpactRipple[], dtSec: number): ShieldImpactRipple[] {
  const dt = Math.max(0, finiteOr(dtSec, 0));
  const out: ShieldImpactRipple[] = [];
  for (const rp of ripples) {
    const life = rp.life + dt;
    if (life < rp.maxLife) out.push({ ...rp, life });
  }
  return out;
}

export interface ShieldRechargePulse {
  life: number;
  maxLife: number;
  shieldClass: ShieldTier;
}

export function createShieldRechargePulse(shieldClass: number, maxLife = 0.55): ShieldRechargePulse {
  return {
    life: 0,
    maxLife: Math.max(0.15, finiteOr(maxLife, 0.55)),
    shieldClass: (clampShieldTier(shieldClass) || 1) as ShieldTier,
  };
}

export function advanceShieldRechargePulse(
  pulse: ShieldRechargePulse | null,
  dtSec: number,
): ShieldRechargePulse | null {
  if (!pulse) return null;
  const next = pulse.life + Math.max(0, finiteOr(dtSec, 0));
  return next < pulse.maxLife ? { ...pulse, life: next } : null;
}

export interface ShieldCollapseShard {
  angle: number;
  radialSpeed: number;
  spin: number;
  sizeFactor: number;
}

export interface ShieldCollapseBurst {
  x: number;
  y: number;
  shipHeading: number;
  shieldClass: ShieldTier;
  life: number;
  maxLife: number;
  shards: ShieldCollapseShard[];
}

/** Deterministic collapse shatter burst when shields drop from >0 to 0. */
export function createShieldCollapseBurst(input: {
  x: number;
  y: number;
  shipHeading?: number;
  shieldClass: number;
  maxLife?: number;
}): ShieldCollapseBurst {
  const tier = (clampShieldTier(input.shieldClass) || 1) as ShieldTier;
  const count = shieldAppearance(tier).collapseShards;
  const shards: ShieldCollapseShard[] = [];
  for (let i = 0; i < count; i++) {
    const jitter = Math.sin(i * 12.9898 + tier * 7.13) * 0.18;
    shards.push({
      angle: (i / count) * Math.PI * 2 + jitter,
      radialSpeed: 0.65 + ((i * 5 + tier) % 4) * 0.16,
      spin: (i % 2 === 0 ? 1 : -1) * (2.4 + (i % 3) * 0.9),
      sizeFactor: 0.75 + ((i + tier) % 3) * 0.22,
    });
  }
  return {
    x: finiteOr(input.x, 0),
    y: finiteOr(input.y, 0),
    shipHeading: finiteOr(input.shipHeading, 0),
    shieldClass: tier,
    life: 0,
    maxLife: Math.max(0.25, finiteOr(input.maxLife, 0.75)),
    shards,
  };
}

export function advanceShieldCollapseBursts(
  bursts: readonly ShieldCollapseBurst[],
  dtSec: number,
): ShieldCollapseBurst[] {
  const dt = Math.max(0, finiteOr(dtSec, 0));
  const out: ShieldCollapseBurst[] = [];
  for (const b of bursts) {
    const life = b.life + dt;
    if (life < b.maxLife) out.push({ ...b, life });
  }
  return out;
}

export interface ArmorImpactVisual {
  tier: ShieldTier;
  materialName: string;
  primarySpark: string;
  secondarySpark: string;
  flashColor: string;
  sparkCount: number;
  latticeDisperse: boolean;
}

const ARMOR_IMPACTS: readonly ArmorImpactVisual[] = [
  { tier: 0, materialName: 'Bare Hull', primarySpark: '#ef4444', secondarySpark: '#f97316', flashColor: '#fca5a5', sparkCount: 12, latticeDisperse: false },
  { tier: 1, materialName: 'Titanium Hull', primarySpark: '#e2e8f0', secondarySpark: '#67e8f9', flashColor: '#f8fafc', sparkCount: 14, latticeDisperse: false },
  { tier: 2, materialName: 'Carbide Plate', primarySpark: '#fb923c', secondarySpark: '#60a5fa', flashColor: '#fed7aa', sparkCount: 16, latticeDisperse: false },
  { tier: 3, materialName: 'Crystalline Matrix', primarySpark: '#c4b5fd', secondarySpark: '#67e8f9', flashColor: '#f5d0fe', sparkCount: 18, latticeDisperse: true },
  { tier: 4, materialName: 'Neutronium Mesh', primarySpark: '#fb923c', secondarySpark: '#fde047', flashColor: '#ffedd5', sparkCount: 20, latticeDisperse: true },
  { tier: 5, materialName: 'Hyper-Alloy Plating', primarySpark: '#fde047', secondarySpark: '#38bdf8', flashColor: '#fef9c3', sparkCount: 22, latticeDisperse: true },
];

export function armorImpactVisual(armorClass: number | undefined): ArmorImpactVisual {
  return ARMOR_IMPACTS[clampShieldTier(armorClass)];
}

function traceConformalPath(
  ctx: CanvasRenderingContext2D,
  env: ConformalShieldEnvelope,
  scale = 1,
  steps = 56,
  gapRad = 0,
  phaseShift = 0,
) {
  ctx.beginPath();
  if (env.constrainedToBerth && gapRad <= 0.001) {
    ctx.ellipse(0, 0, env.rx * scale, env.ry * scale, 0, 0, Math.PI * 2);
    return;
  }
  const span = Math.max(0.2, Math.PI * 2 - gapRad);
  for (let i = 0; i <= steps; i++) {
    const a = phaseShift + gapRad * 0.5 + (i / steps) * span;
    const p = conformalShieldPoint(env, a, scale);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  if (gapRad <= 0.001) ctx.closePath();
}

export interface DrawConformalShieldOptions {
  ctx: CanvasRenderingContext2D;
  shieldClass: number;
  shipWidth: number;
  shipHeight?: number;
  overrideRx?: number;
  overrideRy?: number;
  chargeRatio?: number;
  irisProgress?: number;
  nebulaDissolve?: number;
  rechargeProgress?: number;
  nowSec?: number;
  /** True on Starport Ship Configuration / Docking Pad preview (standby field preview). */
  gantryPreview?: boolean;
  recordDataset?: boolean;
}

/**
 * Draws the Class 1–5 hull-conformal shield field in ship-local coordinates
 * (ship centered at 0,0 facing +X).
 */
export function drawConformalShield(opts: DrawConformalShieldOptions): boolean {
  const tier = clampShieldTier(opts.shieldClass);
  const iris = clamp01(opts.irisProgress ?? 1);
  const neb = clamp01(opts.nebulaDissolve ?? 0);
  if (tier === 0 || (iris <= 0.005 && neb <= 0.01)) {
    if (opts.recordDataset && opts.ctx.canvas?.dataset) {
      opts.ctx.canvas.dataset.shieldTier = '0';
      opts.ctx.canvas.dataset.shieldBand = 'none';
    }
    return false;
  }

  const { ctx } = opts;
  const profile = shieldAppearance(tier);
  const now = finiteOr(opts.nowSec, 0);
  const env = conformalShieldEnvelope(opts.shipWidth, opts.shipHeight, opts.overrideRx, opts.overrideRy);
  const stability = shieldStabilityState(opts.chargeRatio ?? 1, now);
  if (!opts.gantryPreview && stability.band === 'depleted' && neb <= 0.01) return false;

  const pulse = Math.sin(now * Math.PI * 2 * profile.pulseHz);
  const breathScale = opts.gantryPreview ? 1 - 0.008 * (0.5 - 0.5 * pulse) : 1 + 0.016 * pulse;
  const effectiveAlpha = (opts.gantryPreview ? 0.92 : stability.flickerAlpha) * Math.max(iris, neb * 0.45);
  const strokeBase = Math.max(0.8, Math.min(3.4, env.rx * 0.024 + tier * 0.22));

  ctx.save();

  // Bow-to-stern iris reveal clip during raise/lower transition
  if (iris < 0.999) {
    const spanX = (env.rx + Math.abs(env.foreOffset)) * 1.18;
    const minX = spanX - 2 * spanX * iris;
    ctx.beginPath();
    ctx.rect(minX, -env.ry * 1.3, spanX - minX + 4, env.ry * 2.6);
    ctx.clip();
  }

  // 1. Interior Fresnel gradient fill
  const outerScale = opts.gantryPreview ? 1 : breathScale;
  ctx.globalAlpha = effectiveAlpha;
  const grad = ctx.createRadialGradient(
    env.foreOffset * 0.5,
    0,
    Math.min(env.rx, env.ry) * 0.18,
    env.foreOffset * 0.3,
    0,
    Math.max(env.rx, env.ry) * 1.04,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(0.68, `${profile.secondaryColor}${Math.round(profile.fillAlpha * 140).toString(16).padStart(2, '0')}`);
  grad.addColorStop(1, `${profile.primaryColor}${Math.round(profile.fillAlpha * 255).toString(16).padStart(2, '0')}`);
  ctx.fillStyle = grad;
  traceConformalPath(ctx, env, outerScale);
  ctx.fill();

  // 2. Class 3 & Class 5 Geodesic Hex-Phase Lattice (clipped inside envelope)
  if (profile.hexLattice && env.rx >= 16) {
    ctx.save();
    traceConformalPath(ctx, env, outerScale * 0.985);
    ctx.clip();
    const cell = Math.max(7, Math.min(22, env.rx * 0.22));
    const rowH = cell * 0.866;
    const cols = Math.ceil((env.rx * 2.3) / (cell * 1.5)) + 2;
    const rows = Math.ceil((env.ry * 2.2) / rowH) + 2;
    ctx.lineWidth = Math.max(0.55, strokeBase * 0.42);
    for (let c = -cols; c <= cols; c++) {
      for (let r = -rows; r <= rows; r++) {
        const hx = c * cell * 1.5;
        const hy = r * rowH + (c & 1 ? rowH * 0.5 : 0);
        const phaseWave = Math.sin(now * 3.4 - hx * 0.045 + Math.abs(hy) * 0.02);
        if (phaseWave < 0.05) continue;
        ctx.globalAlpha = effectiveAlpha * (0.14 + 0.26 * phaseWave);
        ctx.strokeStyle = tier === 5 && (c + r) % 3 === 0 ? profile.primaryColor : profile.secondaryColor;
        ctx.beginPath();
        const rad = cell * 0.52;
        for (let k = 0; k < 6; k++) {
          const ka = (k * Math.PI) / 3;
          const vx = hx + Math.cos(ka) * rad;
          const vy = hy + Math.sin(ka) * rad;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 3. Recharge Harmonic Sweep (+20/pass regeneration, drawn inside outer shell)
  if (typeof opts.rechargeProgress === 'number' && opts.rechargeProgress > 0 && opts.rechargeProgress < 1) {
    const rp = clamp01(opts.rechargeProgress);
    const bandScale = breathScale * (0.35 + 0.65 * rp);
    ctx.save();
    ctx.globalAlpha = effectiveAlpha * (1 - rp) * 0.85;
    ctx.strokeStyle = profile.coreColor;
    ctx.shadowColor = profile.secondaryColor;
    ctx.shadowBlur = 8;
    ctx.lineWidth = Math.max(1.2, strokeBase * 1.1);
    traceConformalPath(ctx, env, bandScale, 44);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Concentric Harmonic Shells (1..3 by class), inner-to-outer so s === 0 is final ctx.ellipse
  for (let s = profile.shellCount - 1; s >= 0; s--) {
    const isOuter = s === 0;
    const shellScale = isOuter && opts.gantryPreview ? 1 : breathScale * (1 - s * 0.035);
    const color =
      stability.stressMix > 0.5 && isOuter
        ? '#fb923c'
        : s % 2 === 0
          ? profile.primaryColor
          : profile.secondaryColor;
    ctx.save();
    ctx.globalAlpha = effectiveAlpha * (isOuter ? 0.92 : 0.48 - s * 0.1);
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = isOuter ? Math.max(3, Math.min(16, env.rx * 0.16 + tier * 2)) : 0;
    ctx.lineWidth = isOuter ? strokeBase : Math.max(0.6, strokeBase * 0.58);
    if (!isOuter && tier >= 2) {
      const dash = Math.max(4, env.rx * 0.14);
      ctx.setLineDash([dash, dash * 0.55]);
      ctx.lineDashOffset = (s % 2 === 0 ? 1 : -1) * now * 26;
    }
    traceConformalPath(
      ctx,
      env,
      shellScale,
      56,
      isOuter ? (opts.gantryPreview ? 0 : stability.phaseGapRad) : 0,
      now * (isOuter ? 1.7 : -1.2),
    );
    ctx.stroke();
    ctx.restore();
  }

  // 5. Bow Intensification Crest (Class 1+) & Quantum Crown (Class 5)
  if (env.rx >= 10) {
    ctx.save();
    ctx.globalAlpha = effectiveAlpha * (0.55 + 0.18 * pulse);
    ctx.strokeStyle = profile.coreColor;
    ctx.lineWidth = Math.max(0.9, strokeBase * 0.85);
    ctx.beginPath();
    const bowSpan = tier >= 4 ? 0.82 : 0.58;
    for (let i = 0; i <= 20; i++) {
      const a = -bowSpan + (i / 20) * bowSpan * 2;
      const p = conformalShieldPoint(env, a, outerScale);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 6. Class 4 & 5 Tachyon Filaments sweeping fore-to-aft
  if (profile.tachyonArcs && env.rx >= 14) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let side of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const sweep = ((now * 1.65 + k * 0.5) % 1);
        const centerA = side * (0.25 + sweep * 2.35);
        ctx.globalAlpha = effectiveAlpha * Math.sin(sweep * Math.PI) * 0.72;
        ctx.strokeStyle = k === 0 ? profile.coreColor : profile.secondaryColor;
        ctx.lineWidth = Math.max(0.7, strokeBase * 0.65);
        ctx.beginPath();
        for (let step = 0; step <= 8; step++) {
          const a = centerA + side * ((step - 4) * 0.06);
          const p = conformalShieldPoint(env, a, breathScale * (0.96 - k * 0.04));
          if (step === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 7. Synchronized Emitter Anchor Nodes (2, 4, or 6)
  if (profile.emitterNodes > 0 && env.rx >= 12) {
    const nodeR = Math.max(1.1, Math.min(3.6, env.rx * 0.032));
    ctx.save();
    for (let i = 0; i < profile.emitterNodes; i++) {
      const a = (i / profile.emitterNodes) * Math.PI * 2;
      const p = conformalShieldPoint(env, a, outerScale * 0.99);
      const nodePulse = 0.7 + 0.3 * Math.sin(now * 6 + i * 1.3);
      ctx.globalAlpha = effectiveAlpha * nodePulse;
      ctx.fillStyle = profile.primaryColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, nodeR * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = profile.coreColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, nodeR * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 8. Nebula Ionization Suppression Crackle
  if (neb > 0.02) {
    ctx.save();
    ctx.globalAlpha = neb * 0.82;
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = Math.max(0.8, strokeBase * 0.75);
    ctx.setLineDash([3, 5]);
    ctx.lineDashOffset = -now * 34;
    traceConformalPath(ctx, env, breathScale * (1 + neb * 0.03), 40, neb * 0.6, now * 2.4);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  if (opts.recordDataset && ctx.canvas?.dataset) {
    ctx.canvas.dataset.shieldTier = String(tier);
    ctx.canvas.dataset.shieldBand = opts.gantryPreview ? 'preview' : stability.band;
    ctx.canvas.dataset.shieldColor = profile.primaryColor;
  }
  return true;
}

/**
 * Draws a directional boundary-hugging impact ripple on `(sx, sy)` at `ripple.angle`
 * (with optional shipHeading local frame), fading cleanly over `ripple.life / ripple.maxLife`.
 */
export function drawShieldImpactRipple(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  shipWidth: number,
  shipHeight: number | undefined,
  ripple: ShieldImpactRipple,
  scaleRatio = 1,
  circularEnvelopeRadius?: number,
): void {
  const progress = clamp01(ripple.life / Math.max(0.001, ripple.maxLife));
  if (progress >= 1) return;
  const profile = shieldAppearance(ripple.shieldClass);
  const fade = Math.pow(1 - progress, 1.55) * ripple.intensity;
  const localAngle = ripple.angle - ripple.shipHeading;
  const env =
    typeof circularEnvelopeRadius === 'number' && circularEnvelopeRadius > 0
      ? conformalShieldEnvelope(shipWidth, shipHeight, circularEnvelopeRadius, circularEnvelopeRadius)
      : conformalShieldEnvelope(shipWidth, shipHeight);

  const halfSpan = Math.max(0.18, profile.rippleHalfSpanRad * (0.22 + 0.88 * Math.sqrt(progress)));
  const primary = ripple.color || profile.primaryColor;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ripple.shipHeading);
  ctx.lineCap = 'round';

  // Propagating outer & inner crest arcs along the conformal shield boundary
  for (const [layerScale, widthMul, alphaMul, col] of [
    [1.02 + progress * 0.04, 2.4, 0.95, primary],
    [0.97 - progress * 0.05, 1.35, 0.65, profile.coreColor],
  ] as const) {
    ctx.save();
    ctx.globalAlpha = fade * alphaMul;
    ctx.strokeStyle = col;
    ctx.shadowColor = primary;
    ctx.shadowBlur = 10 * scaleRatio;
    ctx.lineWidth = Math.max(1, widthMul * scaleRatio);
    ctx.beginPath();
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const a = localAngle - halfSpan + (i / steps) * halfSpan * 2;
      const p = conformalShieldPoint(env, a, layerScale);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Hot white-core contact flare right on the shield perimeter
  const hitPt = conformalShieldPoint(env, localAngle, 1);
  if (progress < 0.55) {
    const coreFade = (1 - progress / 0.55) * ripple.intensity;
    const flareR = Math.max(2.5, env.rx * 0.16) * (0.6 + progress * 0.7);
    const g = ctx.createRadialGradient(hitPt.x, hitPt.y, 0, hitPt.x, hitPt.y, flareR);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, profile.coreColor);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = coreFade;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(hitPt.x, hitPt.y, flareR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Draws the 0-point shield overload & polygonal shard collapse burst. */
export function drawShieldCollapseBurst(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  shipWidth: number,
  shipHeight: number | undefined,
  burst: ShieldCollapseBurst,
  scaleRatio = 1,
): void {
  const progress = clamp01(burst.life / Math.max(0.001, burst.maxLife));
  if (progress >= 1) return;
  const profile = shieldAppearance(burst.shieldClass);
  const env = conformalShieldEnvelope(shipWidth, shipHeight);
  const fade = Math.pow(1 - progress, 1.45);

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(burst.shipHeading);

  // Initial white-magenta overload flash
  if (progress < 0.24) {
    ctx.save();
    ctx.globalAlpha = (1 - progress / 0.24) * 0.75;
    ctx.strokeStyle = '#ffffff';
    ctx.shadowColor = profile.primaryColor;
    ctx.shadowBlur = 16 * scaleRatio;
    ctx.lineWidth = 3.2 * scaleRatio;
    traceConformalPath(ctx, env, 1 + progress * 0.25, 40);
    ctx.stroke();
    ctx.restore();
  }

  // Outward-drifting polygonal field shards
  const shardBase = Math.max(2.2, env.rx * 0.09);
  for (const sh of burst.shards) {
    const base = conformalShieldPoint(env, sh.angle, 1 + progress * sh.radialSpeed * 0.55);
    const rot = sh.angle + progress * sh.spin;
    const r = shardBase * sh.sizeFactor * (1 - progress * 0.45);
    ctx.save();
    ctx.translate(base.x, base.y);
    ctx.rotate(rot);
    ctx.globalAlpha = fade * 0.88;
    ctx.fillStyle = profile.coreColor;
    ctx.strokeStyle = profile.primaryColor;
    ctx.lineWidth = Math.max(0.8, 1.1 * scaleRatio);
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(-r * 0.55, r * 0.65);
    ctx.lineTo(-r * 0.85, -r * 0.15);
    ctx.lineTo(-r * 0.3, -r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Projects a 3D perspective-matched conformal shield envelope around the
 * orbiting 3D starship in `In Orbit` (compatible with both WebGL & CPU rasterizer).
 */
export function drawOrbitShieldShell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shipLength: number,
  orbitPhase: number,
  shieldClass: number,
  chargeRatio = 1,
  nowSec = 0,
  irisProgress = 1,
): boolean {
  const tier = clampShieldTier(shieldClass);
  const iris = clamp01(irisProgress);
  if (tier === 0 || iris <= 0.01 || chargeRatio <= 0) return false;
  const pose = orbitShipAttitude(orbitPhase);
  const profile = shieldAppearance(tier);
  const stability = shieldStabilityState(chargeRatio, nowSec);
  const elev = pose.cameraElevation;
  const cosE = Math.cos(elev);
  const sinE = Math.sin(elev);
  const cosH = Math.cos(pose.heading);
  const sinH = Math.sin(pose.heading);
  const cosB = Math.cos(pose.bank);
  const sinB = Math.sin(pose.bank);

  // Ship semi-axes in orbital screen pixels surrounding the entire 3D hull, crests & wingtips
  const aFwd = shipLength * 0.66;
  const bWing = shipLength * 0.45;
  const cVert = shipLength * 0.27;

  // Project 3D ship-local point (u=wing X, v=forward Y, w=up Z) to 2D orbital camera screen
  const project = (u: number, v: number, w: number) => {
    // Bank around forward Y, then heading around Z
    const bx = u * cosB + w * sinB;
    const bz = -u * sinB + w * cosB;
    const wx = bx * cosH - v * sinH;
    const wy = bx * sinH + v * cosH;
    const wz = bz;
    // Camera at (0, -D*cosE, D*sinE) looking at origin with up=(0,0,1)
    const sx = wx;
    const sy = -(wy * sinE + wz * cosE);
    const depth = -wy * cosE + wz * sinE; // positive toward camera
    return { x: sx, y: sy, depth };
  };

  ctx.save();
  ctx.translate(x, y);
  const alpha = stability.flickerAlpha * iris;

  // Equator + meridian 3D field rings + outer projected hull-conformal silhouette
  const drawRing3D = (sampleFn: (t: number) => { u: number; v: number; w: number }, frontOnly: boolean, lineW: number, col: string, mulAlpha: number) => {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = lineW;
    ctx.globalAlpha = alpha * mulAlpha;
    ctx.beginPath();
    let penDown = false;
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const loc = sampleFn(t);
      const p = project(loc.u, loc.v, loc.w);
      if (frontOnly && p.depth < -cVert * 0.25) {
        penDown = false;
        continue;
      }
      if (!penDown) {
        ctx.moveTo(p.x, p.y);
        penDown = true;
      } else {
        ctx.lineTo(p.x, p.y);
      }
    }
    ctx.stroke();
    ctx.restore();
  };

  const pulse = 1 + 0.02 * Math.sin(nowSec * Math.PI * 2 * profile.pulseHz);
  // Subtle translucent dome halo
  const maxR = Math.max(aFwd, bWing) * pulse;
  const dome = ctx.createRadialGradient(0, 0, maxR * 0.15, 0, 0, maxR);
  dome.addColorStop(0, 'rgba(0,0,0,0)');
  dome.addColorStop(0.7, `${profile.secondaryColor}18`);
  dome.addColorStop(1, `${profile.primaryColor}38`);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.ellipse(0, 0, aFwd * 0.96, Math.max(bWing * 0.72, aFwd * sinE * 0.88), pose.heading + Math.PI / 2, 0, Math.PI * 2);
  ctx.fill();

  // Primary horizontal hull-plane shield belt
  ctx.shadowColor = profile.primaryColor;
  ctx.shadowBlur = 6 + tier * 1.5;
  drawRing3D(
    (t) => ({ u: bWing * Math.sin(t) * pulse, v: aFwd * Math.cos(t) * pulse, w: 0 }),
    false,
    1.2 + tier * 0.22,
    profile.primaryColor,
    0.9,
  );
  ctx.shadowBlur = 0;

  if (tier >= 2) {
    // Dorsal/ventral longitudinal harmonic arch
    drawRing3D(
      (t) => ({ u: 0, v: aFwd * Math.cos(t) * pulse, w: cVert * Math.sin(t) * pulse }),
      true,
      1.0,
      profile.secondaryColor,
      0.62,
    );
  }
  if (tier >= 3) {
    // Athwartships phase rib
    const spin = nowSec * (tier >= 4 ? 1.6 : 0.9);
    drawRing3D(
      (t) => ({
        u: bWing * Math.cos(t) * Math.cos(spin) * pulse,
        v: aFwd * 0.65 * Math.cos(t) * Math.sin(spin) * pulse,
        w: cVert * Math.sin(t) * pulse,
      }),
      true,
      0.95,
      tier === 5 ? profile.coreColor : profile.secondaryColor,
      0.58,
    );
  }

  ctx.restore();
  if (ctx.canvas?.dataset) {
    ctx.canvas.dataset.orbitShieldTier = String(tier);
  }
  return true;
}

/**
 * Subtle standby harmonic shimmer across the forward cockpit glazing in the
 * 3D Docking Bay arrival/departure sequence as the ship crosses the threshold.
 */
export function drawBayThresholdShieldShimmer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  shieldClass: number,
  doorOpen: number,
  distanceMeters: number,
  nowSec = 0,
): boolean {
  const tier = clampShieldTier(shieldClass);
  if (tier === 0) return false;
  // Peak shimmer near the hangar blast door plane (distance ~ 85..125m) while doors are open
  const thresholdProximity = Math.exp(-(((finiteOr(distanceMeters, 0) - 102) / 24) ** 2));
  const strength = clamp01(doorOpen) * (0.18 + 0.82 * thresholdProximity);
  if (strength <= 0.02) return false;

  const profile = shieldAppearance(tier);
  ctx.save();
  ctx.scale(width / 1440, height / 900);
  const aperture = new Path2D('M133 96H1307L1355 208L1329 702L1159 770H281L111 702L85 208Z');
  ctx.clip(aperture);

  const sweepX = 160 + (((finiteOr(nowSec, 0) * 0.45) % 1) * 1120);
  const grad = ctx.createLinearGradient(sweepX - 180, 96, sweepX + 180, 770);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(0.5, `${profile.primaryColor}33`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = strength;
  ctx.fillStyle = grad;
  ctx.fillRect(80, 90, 1280, 700);

  // Perimeter glazing rim glow
  ctx.strokeStyle = profile.primaryColor;
  ctx.lineWidth = 2.4 + tier * 0.4;
  ctx.globalAlpha = strength * 0.55;
  ctx.stroke(aperture);
  ctx.restore();
  return true;
}
