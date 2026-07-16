import { fitCanvas, renderTree, type TreeOptions } from "./fractal";

/**
 * Interactive fractal lab: three sliders drive a live redraw of the tree.
 */
export function startPlayground(root: HTMLElement): void {
  const canvas = root.querySelector<HTMLCanvasElement>("#playground-canvas");
  const angleInput = root.querySelector<HTMLInputElement>("#pg-angle");
  const depthInput = root.querySelector<HTMLInputElement>("#pg-depth");
  const ratioInput = root.querySelector<HTMLInputElement>("#pg-ratio");
  if (!canvas || !angleInput || !depthInput || !ratioInput) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let [width, height] = fitCanvas(canvas, ctx);

  function options(): TreeOptions {
    return {
      baseAngle: (Number(angleInput!.value) * Math.PI) / 180,
      maxDepth: Number(depthInput!.value),
      lengthRatio: Number(ratioInput!.value),
      baseLength: 0.26,
    };
  }

  function updateReadouts(): void {
    root.querySelector("#pg-angle-value")!.textContent = `${angleInput!.value}°`;
    root.querySelector("#pg-depth-value")!.textContent = depthInput!.value;
    root.querySelector("#pg-ratio-value")!.textContent =
      Number(ratioInput!.value).toFixed(2);
  }

  function draw(): void {
    updateReadouts();
    renderTree(ctx!, width, height, options());
  }

  for (const input of [angleInput, depthInput, ratioInput]) {
    input.addEventListener("input", draw);
  }

  window.addEventListener("resize", () => {
    [width, height] = fitCanvas(canvas, ctx);
    draw();
  });

  draw();
}
