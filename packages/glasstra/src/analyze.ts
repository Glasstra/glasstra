import { luminance } from "./color";
import type { Environment } from "./types";

const PAGE_WHITE: Environment = {
  rgb: [255, 255, 255],
  dom: [255, 255, 255],
  y: 1,
  sat: 0,
  contrast: 0,
};

/**
 * Measures RGBA pixel data (as returned by getImageData) and returns the
 * average color, dominant color, perceived brightness, saturation and texture.
 */
export function measure(data: ArrayLike<number>): Environment {
  const n = Math.floor(data.length / 4);
  if (n === 0) return { ...PAGE_WHITE };

  const ys = new Float32Array(n);
  let r = 0,
    g = 0,
    b = 0,
    sat = 0,
    dr = 0,
    dg = 0,
    db = 0,
    weights = 0;

  for (let i = 0; i < n; i++) {
    const pr = data[i * 4],
      pg = data[i * 4 + 1],
      pb = data[i * 4 + 2];
    const max = Math.max(pr, pg, pb);
    const s = max ? (max - Math.min(pr, pg, pb)) / max : 0;
    const w = s * s + 0.01; // vivid pixels count more toward the dominant color
    r += pr;
    g += pg;
    b += pb;
    sat += s;
    dr += pr * w;
    dg += pg * w;
    db += pb * w;
    weights += w;
    ys[i] = Math.sqrt(luminance([pr, pg, pb]));
  }

  let y = 0;
  for (let i = 0; i < n; i++) y += ys[i];
  y /= n;
  let variance = 0;
  for (let i = 0; i < n; i++) variance += (ys[i] - y) ** 2;

  return {
    rgb: [r / n, g / n, b / n],
    dom: [dr / weights, dg / weights, db / weights],
    y,
    sat: sat / n,
    contrast: Math.sqrt(variance / n),
  };
}

export const pageWhite = (): Environment => ({ ...PAGE_WHITE });
