import "./style.css";
import { startFractalTree } from "./fractal";
import { startPlayground } from "./playground";
import { startPlantedTrees } from "./planted";
import { getSeason, SEASON_THEMES, applySeasonColors } from "./seasons";

applySeasonColors(SEASON_THEMES[getSeason()]);
updateSeasonalFavicon();


const canvas = document.getElementById("fractal-canvas");
if (canvas instanceof HTMLCanvasElement) {
  startFractalTree(canvas);
}

const playground = document.getElementById("playground");
if (playground) {
  startPlayground(playground);
}

startPlantedTrees();

// Reveal sections as they scroll into view
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.12 }
);


export function updateSeasonalFavicon(): void {
  const season = getSeason();
  let link = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null;

  if (link) {
    link.href = `/favicon-${season}.svg`;
  } else {
    link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    link.href = `/favicon-${season}.svg`;
    document.head.appendChild(link);
  }
}


document.querySelectorAll<HTMLElement>(".section").forEach((section) => {
  observer.observe(section);
});
