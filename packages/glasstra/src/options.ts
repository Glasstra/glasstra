import { MATERIALS } from "./materials";
import type { GlassOptions, MaterialName, ResolvedOptions } from "./types";

export const DEFAULT_OPTIONS: ResolvedOptions = {
  material: "frosted",
  intensity: 1,
  blur: 1,
  adapt: 1,
  source: null,
};

export const isMaterial = (v: unknown): v is MaterialName =>
  typeof v === "string" && Object.prototype.hasOwnProperty.call(MATERIALS, v);

const bounded = (
  v: unknown,
  min: number,
  max: number,
  fallback: number,
): number =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(max, Math.max(min, v))
    : fallback;

/**
 * Merges option layers from left to right. Undefined values are skipped, so a
 * wrapper can pass unset props without overwriting defaults. Numbers are
 * clamped and unknown materials are ignored.
 */
export function resolveOptions(
  ...layers: Array<GlassOptions | undefined>
): ResolvedOptions {
  const out: ResolvedOptions = { ...DEFAULT_OPTIONS };
  for (const layer of layers) {
    if (!layer) continue;
    if (isMaterial(layer.material)) out.material = layer.material;
    if (layer.intensity !== undefined)
      out.intensity = bounded(layer.intensity, 0, 2, out.intensity);
    if (layer.blur !== undefined)
      out.blur = bounded(layer.blur, 0, 4, out.blur);
    if (layer.adapt !== undefined)
      out.adapt = bounded(layer.adapt, 0, 1, out.adapt);
    if (layer.source !== undefined) out.source = layer.source;
  }
  return out;
}

/** Reads data-glass, data-glass-intensity, data-glass-blur, data-glass-adapt and data-glass-source. */
export function readDataset(el: HTMLElement): GlassOptions {
  const d = el.dataset;
  const num = (v: string | undefined) =>
    v === undefined ? undefined : Number(v);
  return {
    material: isMaterial(d.glass) ? d.glass : undefined,
    intensity: num(d.glassIntensity),
    blur: num(d.glassBlur),
    adapt: num(d.glassAdapt),
    source: d.glassSource || undefined,
  };
}
