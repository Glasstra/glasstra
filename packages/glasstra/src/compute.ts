import { clamp, contrastRatio, INK, mix, rgba, WHITE } from "./color";
import type {
  ComputeResult,
  Environment,
  MaterialPreset,
  RGB,
  ResolvedOptions,
} from "./types";

/** Custom properties written to each glass element (pointer variables are separate). */
export const GLASS_VARS = [
  "--g-blur",
  "--g-sat",
  "--g-bright",
  "--g-bg",
  "--g-border",
  "--g-edge",
  "--g-hi",
  "--g-shadow",
  "--g-text",
  "--g-soft",
  "--g-solid-bg",
  "--g-solid-text",
] as const;

const AA = 4.5;

/**
 * Pure function: backdrop measurements + material + options in, CSS values out.
 * When adapt > 0 the tint is raised until text on the glass reaches a 4.5:1
 * contrast ratio, using the average backdrop color as the estimate.
 */
export function compute(
  env: Environment,
  m: MaterialPreset,
  o: Pick<ResolvedOptions, "intensity" | "blur" | "adapt">,
): ComputeResult {
  const a = clamp(o.adapt);
  const dark = clamp((0.55 - env.y) / 0.55); // 1 over black, 0 at mid-gray and above
  const bright = clamp((env.y - 0.45) / 0.55); // 1 over white, 0 at mid-gray and below

  const blur = m.blur * o.blur * (1 + a * env.contrast * 2.2); // busier backdrops get more blur
  const sat = Math.max(
    0.6,
    m.sat + a * (env.sat < 0.3 ? 0.15 : -(env.sat - 0.5) * 0.5),
  );
  const brightness = m.bright + a * (dark * 0.06 - bright * 0.05);
  const tint = mix(m.base, env.dom, a * 0.35 * env.sat); // pull the tint toward the backdrop's color
  let alpha = clamp(
    m.tint * (1 + a * (bright * 1.1 - dark * 0.2)) * o.intensity,
    0,
    0.9,
  );

  const bestText = (al: number): [RGB, number] => {
    const surface = mix(env.rgb, tint, al);
    const w = contrastRatio(surface, WHITE);
    const i = contrastRatio(surface, INK);
    return w > i ? [WHITE, w] : [INK, i];
  };

  let [text, cr] = bestText(alpha);
  if (a > 0) {
    for (let al = alpha; al <= 0.9 && cr < AA; al += 0.04) {
      const [t, c] = bestText(al);
      if (c > cr) {
        alpha = al;
        text = t;
        cr = c;
      }
    }
  }
  const [solidText] = bestText(0.9);

  return {
    cr,
    env,
    vars: {
      "--g-blur": `${blur.toFixed(1)}px`,
      "--g-sat": sat.toFixed(2),
      "--g-bright": brightness.toFixed(2),
      "--g-bg": rgba(tint, alpha),
      "--g-border": rgba(
        WHITE,
        clamp(m.border * (1 + a * (dark * 0.8 - bright * 0.4))),
      ),
      "--g-edge": rgba([0, 0, 0], 0.04 + 0.1 * bright * a),
      "--g-hi": clamp(m.hi * (1 + a * dark * 0.6)).toFixed(2),
      "--g-shadow": clamp(m.shadow * (1 + a * bright * 0.4)).toFixed(2),
      "--g-text": rgba(text, 1),
      "--g-soft": rgba(text, 0.74),
      // Opaque variants used when backdrop-filter is missing or transparency is reduced
      "--g-solid-bg": rgba(tint, 0.9),
      "--g-solid-text": rgba(solidText, 1),
    },
  };
}
