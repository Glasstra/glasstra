import { measure, pageWhite } from "./analyze";
import { clamp, mix, parseColor, WHITE } from "./color";
import type { Environment, GlassSource } from "./types";

export type Sampleable =
  | HTMLCanvasElement
  | HTMLImageElement
  | HTMLVideoElement;

const SAMPLE_SIZE = 16;
let probe: CanvasRenderingContext2D | null = null;

function getProbe(): CanvasRenderingContext2D | null {
  if (probe) return probe;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SAMPLE_SIZE;
  probe = canvas.getContext("2d", { willReadFrequently: true });
  return probe;
}

export const isSampleable = (n: Element | null): n is Sampleable =>
  !!n && /^(CANVAS|IMG|VIDEO)$/.test(n.tagName);

/**
 * Finds the element to sample. An explicit source (element or selector) wins;
 * otherwise the first canvas, img or video inside the nearest [data-glasstra-stage].
 */
export function findSource(
  el: HTMLElement,
  wanted: GlassSource | null,
): Sampleable | null {
  if (wanted) {
    try {
      const n =
        typeof wanted === "string" ? document.querySelector(wanted) : wanted;
      return isSampleable(n) ? n : null;
    } catch {
      return null; // invalid selector
    }
  }
  const stage = el.closest("[data-glasstra-stage]");
  if (!stage) return null;
  for (const n of Array.from(stage.querySelectorAll("canvas,img,video"))) {
    if (isSampleable(n) && !n.closest("[data-glass]")) return n;
  }
  return null;
}

function naturalSize(s: Sampleable): [number, number] {
  if (s.tagName === "VIDEO")
    return [
      (s as HTMLVideoElement).videoWidth,
      (s as HTMLVideoElement).videoHeight,
    ];
  if (s.tagName === "IMG")
    return [
      (s as HTMLImageElement).naturalWidth,
      (s as HTMLImageElement).naturalHeight,
    ];
  return [(s as HTMLCanvasElement).width, (s as HTMLCanvasElement).height];
}

/**
 * Samples the part of `src` that sits under `el`. Returns null when the source
 * has no pixels yet. Throws a SecurityError for cross-origin sources without CORS.
 * Assumes the source fills its box (no object-fit cropping).
 */
export function sample(el: HTMLElement, src: Sampleable): Environment | null {
  const ctx = getProbe();
  const [w0, h0] = naturalSize(src);
  const s = src.getBoundingClientRect();
  if (!ctx || w0 < 2 || h0 < 2 || s.width === 0 || s.height === 0) return null;

  const r = el.getBoundingClientRect();
  const kx = w0 / s.width;
  const ky = h0 / s.height;
  const x = clamp((r.left - s.left) * kx, 0, w0 - 2);
  const y = clamp((r.top - s.top) * ky, 0, h0 - 2);
  const w = clamp(r.width * kx, 2, w0 - x);
  const h = clamp(r.height * ky, 2, h0 - y);

  ctx.drawImage(src, x, y, w, h, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  return measure(ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data);
}

/**
 * Fallback when there is no pixel source: the nearest ancestor background color.
 * CSS gradients and background images cannot be read, so pass a `source` for those.
 */
export function sampleAncestors(el: HTMLElement): Environment {
  for (let n = el.parentElement; n; n = n.parentElement) {
    const c = parseColor(getComputedStyle(n).backgroundColor);
    if (c && c.a > 0.05) {
      const [r, g, b] = mix(WHITE, c.rgb, c.a);
      return measure([r, g, b, 255]);
    }
  }
  return pageWhite();
}
