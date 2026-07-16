// /**
//  * Falling-particle system for the hero tree: leaves (or petals, or snow,
//  * depending on season) detach from twig tips and drift down the hero canvas.
//  */
//
// import type { SeasonTheme } from "./seasons";
//
// const MAX_PARTICLES = 25;
// const MAX_AGE = 9000; // ms
// const FADE_IN = 400; // ms
//
// interface Particle {
//   x: number;
//   y: number;
//   /** Fall speed, px per ms */
//   vy: number;
//   swayPhase: number;
//   swayAmp: number;
//   rot: number;
//   rotSpeed: number;
//   age: number;
//   size: number;
//   color: string;
// }
//
// export interface LeafSystem {
//   /** Refresh the twig-tip positions particles can spawn from */
//   setTips(tips: Array<{ x: number; y: number }>): void;
//   /** Spawn, advance, and draw particles. Call once per frame after the tree. */
//   update(
//     ctx: CanvasRenderingContext2D,
//     height: number,
//     deltaMs: number
//   ): void;
// }
//
// export function createLeafSystem(theme: SeasonTheme): LeafSystem {
//   const particles: Particle[] = [];
//   let tips: Array<{ x: number; y: number }> = [];
//   const snow = theme.particleStyle === "snow";
//
//   function spawn(): void {
//     const tip = tips[Math.floor(Math.random() * tips.length)];
//     particles.push({
//       x: tip.x,
//       y: tip.y,
//       vy: snow ? 0.012 + Math.random() * 0.014 : 0.02 + Math.random() * 0.025,
//       swayPhase: Math.random() * Math.PI * 2,
//       swayAmp: snow ? 0.12 : 0.45,
//       rot: Math.random() * Math.PI * 2,
//       rotSpeed: (Math.random() - 0.5) * 0.004,
//       age: 0,
//       size: snow ? 1.2 + Math.random() * 1.2 : 2 + Math.random() * 1.8,
//       color:
//         theme.particleColors[
//           Math.floor(Math.random() * theme.particleColors.length)
//         ],
//     });
//   }
//
//   return {
//     setTips(next) {
//       tips = next;
//     },
//
//     update(ctx, height, deltaMs) {
//       if (
//         tips.length > 0 &&
//         particles.length < MAX_PARTICLES &&
//         Math.random() < theme.particleRate
//       ) {
//         spawn();
//       }
//
//       for (let i = particles.length - 1; i >= 0; i--) {
//         const p = particles[i];
//         p.age += deltaMs;
//         p.y += p.vy * deltaMs;
//         p.x += Math.sin(p.age * 0.002 + p.swayPhase) * p.swayAmp * (deltaMs / 16);
//         p.rot += p.rotSpeed * deltaMs;
//
//         if (p.age > MAX_AGE || p.y > height + 5) {
//           particles.splice(i, 1);
//           continue;
//         }
//
//         // Fade in briefly on release, fade out near the ground / end of life
//         const fadeIn = Math.min(1, p.age / FADE_IN);
//         const fadeOut = Math.min(1, (1 - p.y / height) * 4, (MAX_AGE - p.age) / 1500);
//         const alpha = fadeIn * Math.max(0, fadeOut);
//
//         ctx.save();
//         ctx.globalAlpha = alpha;
//         ctx.fillStyle = p.color;
//         ctx.translate(p.x, p.y);
//         ctx.beginPath();
//         if (snow) {
//           ctx.arc(0, 0, p.size, 0, Math.PI * 2);
//         } else {
//           ctx.rotate(p.rot);
//           ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
//         }
//         ctx.fill();
//         ctx.restore();
//       }
//     },
//   };
// }


/**
 * Falling-particle system for the hero tree: leaves (or petals, or snow,
 * depending on season) detach from twig tips and drift down the hero canvas.
 */

import type { SeasonTheme } from "./seasons";

const MAX_PARTICLES = 25;
const MAX_AGE = 9000; // ms
const FADE_IN = 400; // ms

interface Particle {
  x: number;
  y: number;
  /** Fall speed, px per ms */
  vy: number;
  swayPhase: number;
  swayAmp: number;
  rot: number;
  rotSpeed: number;
  age: number;
  size: number;
  color: string;
}

export interface LeafSystem {
  /** Refresh the twig-tip positions particles can spawn from */
  setTips(tips: Array<{ x: number; y: number }>): void;
  /** Spawn, advance, and draw particles. Call once per frame after the tree. */
  update(
    ctx: CanvasRenderingContext2D,
    height: number,
    deltaMs: number,
    shakeMultiplier?: number
  ): void;
}

export function createLeafSystem(theme: SeasonTheme): LeafSystem {
  const particles: Particle[] = [];
  let tips: Array<{ x: number; y: number }> = [];
  const snow = theme.particleStyle === "snow";

  function spawn(): void {
    const tip = tips[Math.floor(Math.random() * tips.length)];
    particles.push({
      x: tip.x,
      y: tip.y,
      vy: snow ? 0.012 + Math.random() * 0.014 : 0.02 + Math.random() * 0.025,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: snow ? 0.12 : 0.45,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.004,
      age: 0,
      size: snow ? 1.2 + Math.random() * 1.2 : 2 + Math.random() * 1.8,
      color:
        theme.particleColors[
          Math.floor(Math.random() * theme.particleColors.length)
        ],
    });
  }

  return {
    setTips(next) {
      tips = next;
    },

    update(ctx, height, deltaMs, shakeMultiplier = 1) {
      // Temporarily expand the particle cap if the user is shaking the tree
      const currentMaxParticles = MAX_PARTICLES * Math.max(1, shakeMultiplier * 0.5);
      let spawnChance = theme.particleRate * shakeMultiplier;

      if (tips.length > 0) {
        // Use a loop to allow multiple particle spawns per frame on violent shakes
        while (spawnChance > 0 && particles.length < currentMaxParticles) {
          if (spawnChance >= 1 || Math.random() < spawnChance) {
            spawn();
          }
          spawnChance--;
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += deltaMs;
        p.y += p.vy * deltaMs;
        p.x += Math.sin(p.age * 0.002 + p.swayPhase) * p.swayAmp * (deltaMs / 16);
        p.rot += p.rotSpeed * deltaMs;

        if (p.age > MAX_AGE || p.y > height + 5) {
          particles.splice(i, 1);
          continue;
        }

        // Fade in briefly on release, fade out near the ground / end of life
        const fadeIn = Math.min(1, p.age / FADE_IN);
        const fadeOut = Math.min(1, (1 - p.y / height) * 4, (MAX_AGE - p.age) / 1500);
        const alpha = fadeIn * Math.max(0, fadeOut);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.beginPath();
        if (snow) {
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        } else {
          ctx.rotate(p.rot);
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }
    },
  };
}