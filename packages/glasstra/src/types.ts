export type MaterialName =
  | "frosted"
  | "liquid"
  | "crystal"
  | "smoked"
  | "holographic"
  | "soft";
export type RGB = [number, number, number];

/** A canvas, image or video element, or a CSS selector that finds one. */
export type GlassSource = Element | string;

export interface GlassOptions {
  /** Which glass material to use. Default: 'frosted'. */
  material?: MaterialName;
  /** Tint strength multiplier, 0 to 2. Default: 1. */
  intensity?: number;
  /** Blur multiplier, 0 to 4. Default: 1. */
  blur?: number;
  /** 0 keeps the material fixed, 1 adapts fully to the backdrop. Default: 1. */
  adapt?: number;
  /** Backdrop to sample. Default: the first canvas, img or video inside the nearest [data-glasstra-stage]. */
  source?: GlassSource | null;
}

export type ResolvedOptions = Required<Omit<GlassOptions, "source">> & {
  source: GlassSource | null;
};

export interface MaterialPreset {
  name: string;
  description: string;
  /** Base blur radius in px. */
  blur: number;
  /** Base tint opacity, 0 to 1. */
  tint: number;
  /** backdrop-filter saturate() amount. */
  sat: number;
  /** backdrop-filter brightness() amount. */
  bright: number;
  /** Border opacity, 0 to 1. */
  border: number;
  /** Highlight opacity, 0 to 1. */
  hi: number;
  /** Shadow opacity, 0 to 1. */
  shadow: number;
  /** Tint color before it is balanced toward the backdrop. */
  base: RGB;
}

/** What the engine measured under an element. */
export interface Environment {
  /** Average color. */
  rgb: RGB;
  /** Saturation-weighted dominant color. */
  dom: RGB;
  /** Average perceived brightness, 0 (black) to 1 (white). */
  y: number;
  /** Average saturation, 0 to 1. */
  sat: number;
  /** Texture: standard deviation of brightness, roughly 0 to 0.5. */
  contrast: number;
}

export interface ComputeResult {
  /** CSS custom properties to set on the element. */
  vars: Record<string, string>;
  /** Contrast ratio between the text color and the estimated glass surface. */
  cr: number;
  env: Environment;
}

/** Detail of the 'glasstra:update' event. */
export type GlassUpdateDetail = ComputeResult;

/** Maps CSS selectors to a material name or full options, for Glasstra.theme(). */
export type ThemeRules = Record<string, MaterialName | GlassOptions>;
