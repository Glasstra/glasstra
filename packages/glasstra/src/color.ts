import type { RGB } from "./types";

export const WHITE: RGB = [255, 255, 255];
export const INK: RGB = [16, 18, 24];

export const clamp = (v: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, v));

export const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const linear = (c: number): number => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** WCAG relative luminance, 0 to 1. */
export const luminance = (c: RGB): number =>
  0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2]);

/** WCAG contrast ratio, 1 to 21. */
export const contrastRatio = (a: RGB, b: RGB): number => {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

export const rgba = (c: RGB, alpha: number): string =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alpha.toFixed(3)})`;

/** Parses rgb(), rgba() and space-separated rgb() strings as returned by getComputedStyle. */
export function parseColor(input: string): { rgb: RGB; a: number } | null {
  const m = /rgba?\(([^)]+)\)/.exec(input);
  if (!m) return null;
  const parts = m[1].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const rgb = parts.slice(0, 3).map(Number) as RGB;
  if (rgb.some((n) => !Number.isFinite(n))) return null;
  let a = 1;
  if (parts[3] !== undefined) {
    a = parts[3].endsWith("%")
      ? parseFloat(parts[3]) / 100
      : parseFloat(parts[3]);
    if (!Number.isFinite(a)) return null;
  }
  return { rgb, a: clamp(a) };
}
