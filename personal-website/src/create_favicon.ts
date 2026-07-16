import * as fs from 'fs';

interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  depth: number;
}

type Season = 'spring' | 'summer' | 'autumn' | 'winter';

interface SeasonTheme {
  hueStart: number;
  hueEnd: number;
  satStart: number;
  satEnd: number;
  lightStart: number;
  lightEnd: number;
  tipColor: string;
  depthDelta: number;
}

interface Hsla {
  h: number;
  s: number;
  l: number;
  a: number;
}

const src: string = fs.readFileSync('personal-website/public/favicon.svg', 'utf8');

// Parse every <line> element
const lineRe = /<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="hsl\(([\d.]+),([\d.]+)%,([\d.]+)%\)" stroke-width="([\d.]+)"/g;
let m: RegExpExecArray | null;

// Collect lines without depth first
const parsedLines: Omit<Line, 'depth'>[] = [];
while ((m = lineRe.exec(src)) !== null) {
  parsedLines.push({
    x1: +m[1],
    y1: +m[2],
    x2: +m[3],
    y2: +m[4],
    width: +m[8],
  });
}

const widths = [...new Set(parsedLines.map(l => l.width))].sort((a, b) => b - a);
const totalDepths: number = widths.length; // 8
const widthToDepth = new Map<number, number>(widths.map((w, i) => [w, i]));

const lines: Line[] = parsedLines.map(l => ({
  ...l,
  depth: widthToDepth.get(l.width) ?? 0,
}));

const SEASON_THEMES: Record<Season, SeasonTheme> = {
  spring: {
    hueStart: 30, hueEnd: 110, satStart: 25, satEnd: 70, lightStart: 30, lightEnd: 70,
    tipColor: "hsla(340, 90%, 80%, 0.6)", depthDelta: 0,
  },
  summer: {
    hueStart: 85, hueEnd: 115,
    satStart: 45, satEnd: 90,
    lightStart: 30, lightEnd: 60,
    tipColor: "hsla(110, 95%, 60%, 0.6)",
    depthDelta: 0,
  },


  autumn: {
    hueStart: 20, hueEnd: 42, satStart: 35, satEnd: 88, lightStart: 26, lightEnd: 60,
    tipColor: "hsla(35, 95%, 65%, 0.6)", depthDelta: 0,
  },
  winter: {
    hueStart: 212, hueEnd: 195, satStart: 14, satEnd: 38, lightStart: 32, lightEnd: 72,
    tipColor: "hsla(200, 60%, 88%, 0.5)", depthDelta: -2,
  },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function parseHsla(str: string): Hsla {
  const mm = /hsla\(([\d.]+),\s*([\d.]+)%,\s*([\d.]+)%,\s*([\d.]+)\)/.exec(str);
  if (!mm) {
    throw new Error(`Invalid HSLA string: ${str}`);
  }
  return { h: +mm[1], s: +mm[2], l: +mm[3], a: +mm[4] };
}

function buildSeasonSvg(season: Season): string {
  const theme = SEASON_THEMES[season];
  const keepDepths = totalDepths + theme.depthDelta; // e.g. winter -> 6
  const kept = lines.filter(l => l.depth < keepDepths);

  // Recolor: t is based on full original depth range (0..totalDepths-1) so the
  // ramp reflects the same trunk->twig progression regardless of truncation.
  const svgLines = kept.map(l => {
    const t = l.depth / (totalDepths - 1);
    const h = lerp(theme.hueStart, theme.hueEnd, t);
    const s = lerp(theme.satStart, theme.satEnd, t);
    const li = lerp(theme.lightStart, theme.lightEnd, t);
    return `<line x1="${l.x1.toFixed(2)}" y1="${l.y1.toFixed(2)}" x2="${l.x2.toFixed(2)}" y2="${l.y2.toFixed(2)}" stroke="hsl(${h.toFixed(0)},${s.toFixed(0)}%,${li.toFixed(0)}%)" stroke-width="${l.width.toFixed(2)}" stroke-linecap="round"/>`;
  });

  // Leaf points = endpoints (x2,y2) among kept lines that never serve as a
  // start point (x1,y1) of another kept line -> true terminal twig tips.
  const startKeys = new Set<string>(kept.map(l => `${l.x1.toFixed(2)},${l.y1.toFixed(2)}`));
  const leafPoints: { x: number; y: number }[] = [];
  const seen = new Set<string>();

  kept.forEach(l => {
    const key = `${l.x2.toFixed(2)},${l.y2.toFixed(2)}`;
    if (!startKeys.has(key) && !seen.has(key)) {
      seen.add(key);
      leafPoints.push({ x: l.x2, y: l.y2 });
    }
  });

  const tip = parseHsla(theme.tipColor);
  const svgCircles = leafPoints.map(p =>
    `<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="0.9" fill="hsl(${tip.h},${tip.s}%,${tip.l}%)" opacity="${tip.a}"/>`
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="12" fill="#0a0e17"/>
${svgLines.join('\n')}
${svgCircles.join('\n')}
</svg>
`;
}

const seasons: Season[] = ['spring', 'summer', 'autumn', 'winter'];

for (const season of seasons) {
  const svg = buildSeasonSvg(season);
  fs.writeFileSync(`favicon-${season}.svg`, svg);
  console.log(`wrote favicon-${season}.svg`);
}