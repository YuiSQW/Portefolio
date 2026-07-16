/**
 * Seasonal themes for the fractal trees.
 * The palette follows the real calendar (meteorological seasons), so the
 * site looks different in April than in October. Add ?season=autumn to the
 * URL to preview any season regardless of the date.
 */

export type Season = "spring" | "summer" | "autumn" | "winter";

export interface SeasonTheme {
  /** Branch hue/sat/light ramps, interpolated trunk (start) -> twigs (end) */
  hueStart: number;
  hueEnd: number;
  satStart: number;
  satEnd: number;
  lightStart: number;
  lightEnd: number;
  /** Glow dot on the outermost twigs */
  tipColor: string;
  /** Falling-particle look: leaves flutter and spin, snow drifts straight */
  particleStyle: "leaf" | "snow";
  particleColors: string[];
  /** Spawn probability per frame once the hero tree is fully grown */
  particleRate: number;
  /** Added to a tree's maxDepth (winter trees are barer) */
  depthDelta: number;
  /** Site-wide accent color (nav hover, buttons, glows, tags, …) */
  accent: string;
  /** Same accent as "r, g, b" for the CSS rgba(var(--accent-rgb), a) glows */
  accentRgb: string;
  /** Text color on accent-filled buttons */
  accentContrast: string;
}

export const SEASON_THEMES: Record<Season, SeasonTheme> = {
  spring: {
    hueStart: 30,
    hueEnd: 110,
    satStart: 25,
    satEnd: 70,
    lightStart: 30,
    lightEnd: 70,
    tipColor: "hsla(340, 90%, 80%, 0.6)",
    particleStyle: "leaf",
    particleColors: [
      "hsla(340, 85%, 80%, 0.85)",
      "hsla(325, 80%, 75%, 0.85)",
      "hsla(350, 90%, 86%, 0.85)",
    ],
    particleRate: 0.035,
    depthDelta: 0,
    accent: "#f9a8d4",
    accentRgb: "249, 168, 212",
    accentContrast: "#3b0a24",
  },
  // Summer reproduces the site's original palette exactly.
summer: {
  hueStart: 30,
  satStart: 25,
  lightStart: 25,
  hueEnd: 130,
  satEnd: 55,
  lightEnd: 65,
  tipColor: "hsla(130, 55%, 70%, 0.6)",
  particleStyle: "leaf",
  particleColors: ["hsla(130, 50%, 65%, 0.8)"],
  particleRate: 0.008,
  depthDelta: 0,
  accent: "#86c196",
  accentRgb: "134, 193, 150",
  accentContrast: "#14331e",
},
  autumn: {
    hueStart: 20,
    hueEnd: 42,
    satStart: 35,
    satEnd: 88,
    lightStart: 26,
    lightEnd: 60,
    tipColor: "hsla(35, 95%, 65%, 0.6)",
    particleStyle: "leaf",
    particleColors: [
      "hsla(35, 90%, 60%, 0.9)",
      "hsla(20, 85%, 55%, 0.9)",
      "hsla(48, 90%, 62%, 0.9)",
      "hsla(8, 75%, 52%, 0.9)",
    ],
    particleRate: 0.1,
    depthDelta: 0,
    accent: "#fbbf24",
    accentRgb: "251, 191, 36",
    accentContrast: "#2c1a03",
  },
  winter: {
    hueStart: 212,
    hueEnd: 195,
    satStart: 14,
    satEnd: 38,
    lightStart: 32,
    lightEnd: 72,
    tipColor: "hsla(200, 60%, 88%, 0.5)",
    particleStyle: "snow",
    particleColors: ["hsla(200, 35%, 93%, 0.85)", "hsla(0, 0%, 100%, 0.7)"],
    particleRate: 0.05,
    depthDelta: -2,
    accent: "#a5d8ff",
    accentRgb: "165, 216, 255",
    accentContrast: "#0a2033",
  },
};

const SEASONS: Season[] = ["spring", "summer", "autumn", "winter"];

/** Point the site-wide CSS accent variables at the season's palette. */
export function applySeasonColors(theme: SeasonTheme): void {
  const root = document.documentElement.style;
  root.setProperty("--accent", theme.accent);
  root.setProperty("--accent-rgb", theme.accentRgb);
  root.setProperty("--accent-dim", `rgba(${theme.accentRgb}, 0.12)`);
  root.setProperty("--accent-contrast", theme.accentContrast);
}

export function getSeason(): Season {
  const override = new URLSearchParams(window.location.search).get("season");
  if (override && (SEASONS as string[]).includes(override)) {
    return override as Season;
  }
  const month = new Date().getMonth();
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  if (month >= 8 && month <= 10) return "autumn";
  return "winter";
}
