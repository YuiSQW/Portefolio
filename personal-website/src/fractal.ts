/**
 * Fractal tree renderer.
 * A few clear rules, applied recursively: each branch spawns two smaller
 * branches at an angle. The hero tree grows in on load, sways gently, and
 * leans toward the cursor like wind; the playground redraws with live options.
 */

import { getSeason, SEASON_THEMES } from "./seasons";
import { createLeafSystem } from "./leaves";

const THEME = SEASON_THEMES[getSeason()];

export interface TreeOptions {
  maxDepth: number;
  lengthRatio: number;
  baseAngle: number;
  /** Trunk length as a fraction of canvas height */
  baseLength: number;
}

export const HERO_TREE: TreeOptions = {
  maxDepth: 10,
  baseLength: 0.22,
  lengthRatio: 0.72,
  baseAngle: Math.PI / 7,
};

const SWAY_AMPLITUDE = 0.035;
const SWAY_SPEED = 0.0004;
const MAX_LEAN = 0.08; // radians, cursor-driven wind

function branchColor(depth: number, maxDepth: number, alpha: number): string {
  const t = depth / maxDepth;
  const hue = THEME.hueStart + t * (THEME.hueEnd - THEME.hueStart);
  const lightness = THEME.lightStart + t * (THEME.lightEnd - THEME.lightStart);
  const saturation = THEME.satStart + t * (THEME.satEnd - THEME.satStart);
  return `hsla(${hue}, ${saturation}%, ${lightness}%, ${alpha})`;
}

/**
 * Draw a full tree rooted at bottom-center.
 * growth: 0..1 reveals depth levels progressively; sway: wind angle offset.
 */
export function renderTree(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: TreeOptions,
  growth = 1,
  sway = 0,
  clear = true,
  onTip?: (x: number, y: number) => void
): void {
  if (clear) ctx.clearRect(0, 0, width, height);

  // Winter trees are barer: the seasonal theme can trim recursion depth.
  const maxDepth = Math.max(3, opts.maxDepth + THEME.depthDelta);

  function drawBranch(
    x: number,
    y: number,
    length: number,
    angle: number,
    depth: number
  ): void {
    if (depth > maxDepth || length < 1.5) return;

    // Each depth level only appears once growth passes its threshold,
    // so the tree visibly "grows" from trunk to twigs.
    const depthStart = depth / (maxDepth + 1);
    if (growth < depthStart) return;
    const local = Math.min(1, (growth - depthStart) * (maxDepth + 1));

    const drawnLength = length * local;
    const x2 = x + Math.cos(angle) * drawnLength;
    const y2 = y + Math.sin(angle) * drawnLength;

    ctx.strokeStyle = branchColor(
      depth,
      maxDepth,
      0.32 + 0.5 * (depth / maxDepth)
    );
    ctx.lineWidth = Math.max(0.6, (maxDepth - depth) * 0.9);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    if (local < 1) return;

    // Tiny glowing tip on the outermost twigs
    if (depth === maxDepth) {
      ctx.fillStyle = THEME.tipColor;
      ctx.beginPath();
      ctx.arc(x2, y2, 1.1, 0, Math.PI * 2);
      ctx.fill();
      onTip?.(x2, y2);
      return;
    }

    const swayOffset = sway * (depth + 1) * 0.35;
    const nextLength = length * opts.lengthRatio;
    drawBranch(x2, y2, nextLength, angle - opts.baseAngle + swayOffset, depth + 1);
    drawBranch(x2, y2, nextLength, angle + opts.baseAngle * 0.85 + swayOffset, depth + 1);
  }

  drawBranch(
    width / 2,
    height,
    height * opts.baseLength,
    -Math.PI / 2 + sway * 0.4,
    0
  );
}

/** Fit a canvas's backing store to its CSS size; returns [width, height]. */
export function fitCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D
): [number, number] {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [width, height];
}

export function startFractalTree(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let [width, height] = fitCanvas(canvas, ctx);
  window.addEventListener("resize", () => {
    [width, height] = fitCanvas(canvas, ctx);
  });

  const startTime = performance.now();
  const growthDuration = 3500; // ms until fully grown

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // Cursor-driven wind and shake tracking
  let targetLean = 0;
  let lean = 0;
  let cursorSpeed = 0; // Tracks erratic cursor movement

  if (!prefersReducedMotion) {
    window.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const rel = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      targetLean = Math.max(-1, Math.min(1, rel)) * MAX_LEAN;

      // Add mouse movement distance to cursorSpeed, capping it so it doesn't go infinite
      const movement = Math.abs(e.movementX) + Math.abs(e.movementY);
      cursorSpeed = Math.min(200, cursorSpeed + movement);
    });
  }

  // Seasonal falling leaves
  const leaves = createLeafSystem(THEME);
  const TIP_SAMPLE_INTERVAL = 2000;
  let lastTipSample = -Infinity;
  let lastFrame = startTime;

  function frame(now: number): void {
    const elapsed = now - startTime;
    const deltaMs = Math.min(50, now - lastFrame);
    lastFrame = now;

    const growth = prefersReducedMotion
      ? 1
      : Math.min(1, elapsed / growthDuration);
    const sway = prefersReducedMotion
      ? 0
      : Math.sin(now * SWAY_SPEED) * SWAY_AMPLITUDE;

    lean += (targetLean - lean) * 0.04;

    // Decay the cursor speed every frame so it settles back to 0 when you stop moving
    cursorSpeed *= 0.92;

    // Convert cursor speed into a spawn multiplier (1x when still, up to 15x when shaking)
    const shakeMultiplier = 1 + (cursorSpeed / 15);

    let onTip: ((x: number, y: number) => void) | undefined;
    let sampledTips: Array<{ x: number; y: number }> | undefined;
    if (!prefersReducedMotion && growth >= 1 && now - lastTipSample > TIP_SAMPLE_INTERVAL) {
      lastTipSample = now;
      sampledTips = [];
      const tips = sampledTips;
      onTip = (x, y) => tips.push({ x, y });
    }

    renderTree(ctx!, width, height, HERO_TREE, growth, sway + lean, true, onTip);
    if (sampledTips) leaves.setTips(sampledTips);

    if (!prefersReducedMotion && growth >= 1) {
      // Pass the new shakeMultiplier to the leaf system
      leaves.update(ctx!, height, deltaMs, shakeMultiplier);
    }

    if (!(prefersReducedMotion && growth >= 1)) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(frame);
}

// export function startFractalTree(canvas: HTMLCanvasElement): void {
//   const ctx = canvas.getContext("2d");
//   if (!ctx) return;
//
//   let [width, height] = fitCanvas(canvas, ctx);
//   window.addEventListener("resize", () => {
//     [width, height] = fitCanvas(canvas, ctx);
//   });
//
//   const startTime = performance.now();
//   const growthDuration = 3500; // ms until fully grown
//
//   const prefersReducedMotion = window.matchMedia(
//     "(prefers-reduced-motion: reduce)"
//   ).matches;
//
//   // Cursor-driven wind: cursor left of center pushes branches left, etc.
//   let targetLean = 0;
//   let lean = 0;
//   if (!prefersReducedMotion) {
//     window.addEventListener("pointermove", (e) => {
//       const rect = canvas.getBoundingClientRect();
//       const rel = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
//       targetLean = Math.max(-1, Math.min(1, rel)) * MAX_LEAN;
//     });
//   }
//
//   // Seasonal falling leaves: once the tree is grown, particles detach from
//   // twig tips (re-sampled every couple of seconds to track the sway).
//   const leaves = createLeafSystem(THEME);
//   const TIP_SAMPLE_INTERVAL = 2000;
//   let lastTipSample = -Infinity;
//   let lastFrame = startTime;
//
//   function frame(now: number): void {
//     const elapsed = now - startTime;
//     const deltaMs = Math.min(50, now - lastFrame);
//     lastFrame = now;
//
//     const growth = prefersReducedMotion
//       ? 1
//       : Math.min(1, elapsed / growthDuration);
//     const sway = prefersReducedMotion
//       ? 0
//       : Math.sin(now * SWAY_SPEED) * SWAY_AMPLITUDE;
//
//     lean += (targetLean - lean) * 0.04;
//
//     let onTip: ((x: number, y: number) => void) | undefined;
//     let sampledTips: Array<{ x: number; y: number }> | undefined;
//     if (!prefersReducedMotion && growth >= 1 && now - lastTipSample > TIP_SAMPLE_INTERVAL) {
//       lastTipSample = now;
//       sampledTips = [];
//       const tips = sampledTips;
//       onTip = (x, y) => tips.push({ x, y });
//     }
//
//     renderTree(ctx!, width, height, HERO_TREE, growth, sway + lean, true, onTip);
//     if (sampledTips) leaves.setTips(sampledTips);
//
//     if (!prefersReducedMotion && growth >= 1) {
//       leaves.update(ctx!, height, deltaMs);
//     }
//
//     // Once grown and reduced motion is requested, stop animating.
//     if (!(prefersReducedMotion && growth >= 1)) {
//       requestAnimationFrame(frame);
//     }
//   }
//
//   requestAnimationFrame(frame);
// }
