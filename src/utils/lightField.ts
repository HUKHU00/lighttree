import type { DynamicLightPoint } from '../types/tree';

const LIGHT_PALETTE = [
  '#ffd56a',
  '#ffe8a3',
  '#fde047',
  '#fff5d6',
  '#7dd3fc',
  '#fdba74',
  '#ff8a70',
];

function fract(val: number): number {
  return val - Math.floor(val);
}

/**
 * Generates 10,000+ deterministic twinkling lights mapped inside the
 * layered evergreen conifer silhouette (560x660 viewBox) and the VIP Sky Zone arch.
 */
export function generateDynamicLightField(count = 10400): DynamicLightPoint[] {
  const safeCount = Math.max(10000, count);
  const points: DynamicLightPoint[] = new Array(safeCount);
  const centerX = 280;

  for (let i = 0; i < safeCount; i++) {
    const r1 = fract(Math.sin((i + 1) * 12.9898) * 43758.5453);
    const r2 = fract(Math.sin((i + 1) * 78.233) * 24634.6345);
    const r3 = fract(Math.sin((i + 1) * 39.425) * 18421.1234);
    const r4 = fract(Math.sin((i + 1) * 93.173) * 31942.7712);

    // 7% in VIP Sky Zone arch, 93% distributed across the evergreen conifer body
    if (r4 < 0.07) {
      const angle = Math.PI * (0.1 + 0.8 * r1);
      const radius = 102 + r2 * 62;
      const x = centerX - Math.cos(angle) * radius;
      const y = 134 - Math.sin(angle) * (radius * 0.62);
      points[i] = {
        x,
        y,
        radius: 0.7 + r3 * 1.15,
        color: r3 > 0.35 ? '#ffd56a' : '#fff5d6',
        phase: r1 * Math.PI * 2,
        speed: 0.9 + r2 * 1.6,
        zone: 'sky',
      };
      continue;
    }

    // Weight vertical distribution toward wider lower boughs so density feels even
    const vNorm = Math.pow(r1, 0.58); // 0 (top spire) -> 1 (base boughs)
    const y = 126 + vNorm * 444; // y: 126..570

    // Stepped bough profile matching the 5-tier evergreen SVG silhouette
    let halfWidth = 10 + vNorm * 176;
    if (y < 236) {
      halfWidth = 10 + ((y - 120) / 116) * 58;
    } else if (y < 332) {
      halfWidth = 28 + ((y - 210) / 122) * 86;
    } else if (y < 432) {
      halfWidth = 48 + ((y - 300) / 132) * 114;
    } else {
      halfWidth = 72 + ((y - 395) / 175) * 124;
    }

    const offset = (r2 * 2 - 1) * halfWidth * 0.93;
    const x = centerX + offset;

    let zone: DynamicLightPoint['zone'] = 'base';
    if (y < 220) zone = 'crown';
    else if (y < 340) zone = 'upper';
    else if (y < 450) zone = 'mid';

    const color = LIGHT_PALETTE[Math.floor(r3 * LIGHT_PALETTE.length)];

    points[i] = {
      x,
      y,
      radius: 0.55 + r4 * 1.05,
      color,
      phase: r2 * Math.PI * 2,
      speed: 0.8 + r3 * 2.1,
      zone,
    };
  }

  return points;
}
