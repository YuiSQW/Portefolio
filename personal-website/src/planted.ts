/**
 * Click-to-plant trees.
 * Clicking empty space plants a small fractal tree at that spot, anchored to
 * the page so it scrolls with the content. Only the few most recent trees
 * live at once — planting another makes the oldest wither away.
 */

import { renderTree, fitCanvas, type TreeOptions } from "./fractal";

const MAX_TREES = 4;
const GROW_DURATION = 1800; // ms
const WITHER_DURATION = 800; // ms
const SWAY_AMPLITUDE = 0.045;
const SWAY_SPEED = 0.0006;

interface PlantedTree {
  /** Root position in document coordinates */
  x: number;
  y: number;
  /** Side of the square virtual box the tree is drawn in */
  size: number;
  opts: TreeOptions;
  bornAt: number;
  swayPhase: number;
  witherAt: number | null;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function randomTreeOptions(): TreeOptions {
  return {
    maxDepth: Math.round(randomBetween(6, 8)),
    baseLength: 0.3,
    lengthRatio: randomBetween(0.62, 0.75),
    baseAngle: randomBetween(Math.PI / 10, Math.PI / 5),
  };
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/** Clicks on anything interactive (or on the tree canvases) don't plant. */
function isPlantableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest("a, button, input, select, textarea, label, canvas, nav")) {
    return false;
  }
  const selection = window.getSelection();
  if (selection && !selection.isCollapsed) return false;
  return true;
}

export function startPlantedTrees(): void {
  const canvas = document.createElement("canvas");
  canvas.className = "planted-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let [width, height] = fitCanvas(canvas, ctx);
  window.addEventListener("resize", () => {
    [width, height] = fitCanvas(canvas, ctx);
  });

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const trees: PlantedTree[] = [];
  let running = false;

  function frame(now: number): void {
    ctx!.clearRect(0, 0, width, height);

    for (let i = trees.length - 1; i >= 0; i--) {
      const tree = trees[i];

      let growth = prefersReducedMotion
        ? 1
        : easeOutCubic(Math.min(1, (now - tree.bornAt) / GROW_DURATION));
      let alpha = 1;

      if (tree.witherAt !== null) {
        const w = Math.min(1, (now - tree.witherAt) / WITHER_DURATION);
        if (w >= 1) {
          trees.splice(i, 1);
          continue;
        }
        growth *= 1 - w; // branches retract from the twigs inward
        alpha = 1 - w;
      }

      const sway = prefersReducedMotion
        ? 0
        : Math.sin(now * SWAY_SPEED + tree.swayPhase) * SWAY_AMPLITUDE;

      // Position the tree's virtual box so its bottom-center sits at the
      // planting point, in current viewport coordinates.
      ctx!.save();
      ctx!.globalAlpha = alpha;
      ctx!.translate(
        tree.x - window.scrollX - tree.size / 2,
        tree.y - window.scrollY - tree.size
      );
      renderTree(ctx!, tree.size, tree.size, tree.opts, growth, sway, false);
      ctx!.restore();
    }

    if (trees.length > 0) {
      requestAnimationFrame(frame);
    } else {
      running = false;
    }
  }

  function ensureRunning(): void {
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  }

  document.addEventListener("click", (e) => {
    if (!isPlantableTarget(e.target)) return;

    const living = trees.filter((t) => t.witherAt === null);
    if (living.length >= MAX_TREES) {
      const oldest = living[0];
      if (prefersReducedMotion) {
        trees.splice(trees.indexOf(oldest), 1);
      } else {
        oldest.witherAt = performance.now();
      }
    }

    trees.push({
      x: e.clientX + window.scrollX,
      y: e.clientY + window.scrollY,
      size: randomBetween(90, 140),
      opts: randomTreeOptions(),
      bornAt: performance.now(),
      swayPhase: Math.random() * Math.PI * 2,
      witherAt: null,
    });

    ensureRunning();
  });
}
