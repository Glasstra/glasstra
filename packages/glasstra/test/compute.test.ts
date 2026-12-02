import { describe, expect, it } from "vitest";
import { compute } from "../src/compute";
import { MATERIALS, MATERIAL_NAMES } from "../src/materials";
import { measure } from "../src/analyze";
import type { Environment } from "../src/types";

const flat = (rgb: [number, number, number]): Environment =>
  measure(Array.from({ length: 64 }, () => [...rgb, 255]).flat());

const BACKDROPS: Record<string, Environment> = {
  black: flat([0, 0, 0]),
  night: flat([20, 16, 52]),
  midGray: flat([118, 118, 118]),
  midGrayDark: flat([95, 95, 95]),
  vividRed: flat([230, 30, 40]),
  vividYellow: flat([250, 220, 30]),
  sky: flat([169, 216, 255]),
  white: flat([255, 255, 255]),
};

const num = (s: string) => parseFloat(s);

describe("compute", () => {
  it("keeps text readable (4.5:1) on every material and backdrop when adaptive", () => {
    for (const name of MATERIAL_NAMES) {
      for (const [label, env] of Object.entries(BACKDROPS)) {
        for (const adapt of [0.25, 0.6, 1]) {
          for (const intensity of [0, 1, 2]) {
            const out = compute(env, MATERIALS[name], {
              intensity,
              blur: 1,
              adapt,
            });
            expect(
              out.cr,
              `${name} on ${label}, adapt ${adapt}, intensity ${intensity}`,
            ).toBeGreaterThanOrEqual(4.5);
          }
        }
      }
    }
  });

  it("gives a fixed material when adapt is 0", () => {
    const keys = [
      "--g-blur",
      "--g-sat",
      "--g-bright",
      "--g-bg",
      "--g-border",
      "--g-hi",
      "--g-shadow",
    ];
    const dark = compute(BACKDROPS.night, MATERIALS.frosted, {
      intensity: 1,
      blur: 1,
      adapt: 0,
    }).vars;
    const light = compute(BACKDROPS.white, MATERIALS.frosted, {
      intensity: 1,
      blur: 1,
      adapt: 0,
    }).vars;
    for (const k of keys) expect(dark[k], k).toBe(light[k]);
  });

  it("adds a brighter border and highlight over dark backdrops", () => {
    const o = { intensity: 1, blur: 1, adapt: 1 };
    const dark = compute(BACKDROPS.night, MATERIALS.frosted, o).vars;
    const light = compute(BACKDROPS.white, MATERIALS.frosted, o).vars;
    const alpha = (c: string) => parseFloat(c.split(",")[3]);
    expect(alpha(dark["--g-border"])).toBeGreaterThan(
      alpha(light["--g-border"]),
    );
    expect(num(dark["--g-hi"])).toBeGreaterThan(num(light["--g-hi"]));
  });

  it("uses white text on dark glass and dark text on bright glass", () => {
    const o = { intensity: 1, blur: 1, adapt: 1 };
    expect(
      compute(BACKDROPS.night, MATERIALS.frosted, o).vars["--g-text"],
    ).toBe("rgba(255,255,255,1.000)");
    expect(
      compute(BACKDROPS.white, MATERIALS.frosted, o).vars["--g-text"],
    ).toBe("rgba(16,18,24,1.000)");
  });

  it("scales blur with the blur option", () => {
    const one = compute(BACKDROPS.night, MATERIALS.frosted, {
      intensity: 1,
      blur: 1,
      adapt: 1,
    }).vars["--g-blur"];
    const two = compute(BACKDROPS.night, MATERIALS.frosted, {
      intensity: 1,
      blur: 2,
      adapt: 1,
    }).vars["--g-blur"];
    expect(num(two)).toBeCloseTo(num(one) * 2, 0);
  });
});
