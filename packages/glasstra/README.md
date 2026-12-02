# Glasstra

**Adaptive glass for the UI you already have.**

Glasstra turns ordinary buttons, cards, navbars and modals into glass that responds to what is behind them. It measures the backdrop under each element (brightness, color, saturation, texture) and tunes blur, tint, border, highlight and text color so the glass stays readable and consistent on any background.

[![npm version](https://img.shields.io/npm/v/glasstra.svg)](https://www.npmjs.com/package/glasstra)
[![types](https://img.shields.io/npm/types/glasstra.svg)](https://www.npmjs.com/package/glasstra)
[![license](https://img.shields.io/npm/l/glasstra.svg)](./LICENSE)

```ts
import "glasstra/styles.css";
import { Glasstra } from "glasstra";

Glasstra.theme({
  ".card": "frosted",
  nav: "liquid",
  "button.primary": "smoked",
});
```

- [Why Glasstra](#why-glasstra)
- [Install](#install)
- [Quick start](#quick-start)
- [Ways to use it](#ways-to-use-it)
- [Backdrops](#backdrops)
- [Materials](#materials)
- [Options](#options)
- [API reference](#api-reference)
- [Styling](#styling)
- [Accessibility](#accessibility)
- [Browser support](#browser-support)
- [Performance](#performance)
- [Troubleshooting](#troubleshooting)
- [Limits and roadmap](#limits-and-roadmap)
- [Development](#development)
- [License](#license)

## Why Glasstra

Most glassmorphism libraries hand you a fixed recipe: one blur, one tint, one border. That recipe looks right on one background and wrong on the next. White text on a pale glass card over a bright photo is unreadable, and a thin border disappears over a dark one.

Glasstra treats glass as a material that reacts to its surroundings:

| Over this backdrop | Glasstra does this                                              |
| ------------------ | --------------------------------------------------------------- |
| Dark               | Brighter border and highlight, lighter tint                     |
| Bright             | More tint, stronger shadow, dark text                           |
| Busy or textured   | More blur                                                       |
| Colorful           | Pulls the tint toward the dominant color and adjusts saturation |
| Anything           | Raises the tint until text reaches 4.5:1 contrast (WCAG AA)     |

It works on the components you already have, so you don't rebuild your UI.

**Features**

- Six materials: Frosted, Liquid, Crystal, Smoked, Holographic and Soft
- Theme existing markup by CSS selector, with HTML attributes, a JavaScript API or a React component
- Live adaptation as you scroll, resize, move elements or change the backdrop
- Readable text by default, with fallbacks for reduced transparency and missing `backdrop-filter`
- Framework-agnostic, written in TypeScript, no runtime dependencies
- Safe to import during server rendering

## Install

```bash
npm install glasstra
```

pnpm and Yarn work the same way (`pnpm add glasstra`, `yarn add glasstra`). React is only needed if you use `glasstra/react`.

## Quick start

Glass needs pixels to read. The simplest setup is a `<canvas>`, `<img>` or `<video>` inside a container marked `data-glasstra-stage`. Glasstra finds it automatically. (Other backdrops are covered in [Backdrops](#backdrops).)

**1. Markup**

```html
<section id="hero" data-glasstra-stage>
  <canvas id="backdrop"></canvas>
  <nav class="top">Menu</nav>
  <div class="card">
    <h2>Hello, glass</h2>
    <p>This card reads what is behind it.</p>
  </div>
</section>
```

**2. Your own layout CSS.** Glasstra does not change positions, sizes or radii.

```css
#hero {
  position: relative;
  height: 100vh;
  overflow: hidden;
}
#backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.top {
  position: absolute;
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 24px;
  border-radius: 999px;
}
.card {
  position: absolute;
  top: 30%;
  left: 8%;
  width: min(320px, 80%);
  padding: 24px;
  border-radius: 24px;
}
```

**3. Script**

```ts
import "glasstra/styles.css";
import { Glasstra } from "glasstra";

const canvas = document.querySelector<HTMLCanvasElement>("#backdrop")!;

function paint() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, "#fff4dc");
  g.addColorStop(0.49, "#a9d8ff");
  g.addColorStop(0.51, "#120d33");
  g.addColorStop(1, "#2b0f4d");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  Glasstra.refresh(); // the backdrop changed
}
paint();
window.addEventListener("resize", paint);

Glasstra.theme({ ".card": "frosted", ".top": "liquid" });
```

Move `.card` from the light half to the dark half (for example `left: 62%`) and its text turns white, its border gets brighter and its tint changes.

## Ways to use it

### Theme existing UI by selector (recommended)

No markup changes. Call it once at app start, after importing the stylesheet.

```ts
const undo = Glasstra.theme(
  {
    ".card": "frosted",
    "header.site-nav": { material: "liquid", intensity: 1.2 },
    "button.primary": "smoked",
    ".modal": { material: "soft", blur: 1.5 },
  },
  { source: "#backdrop" }, // defaults for every rule (optional)
);

// undo(); // removes the theme again
```

Each key is a CSS selector and each value is a material name or a full options object. Matching elements, now and added later, become glass.

### HTML attributes

```html
<div data-glass="liquid" data-glass-intensity="1.2" data-glass-adapt="0.8">
  Your existing content
</div>
```

```ts
Glasstra.auto(); // applies glass to every [data-glass] element
```

Once Glasstra is running, elements with `data-glass` that are added later, or whose `data-glass-*` attributes change, are picked up automatically.

### JavaScript and TypeScript

```ts
import { Glasstra, type GlassOptions } from "glasstra";

const options: GlassOptions = {
  material: "crystal",
  intensity: 1,
  blur: 1,
  adapt: 1,
};
const el = document.querySelector<HTMLElement>(".card");

if (el) Glasstra.apply(el, options); // call again with new options to update
// Glasstra.remove(el);              // take the glass off
```

### React

```tsx
import "glasstra/styles.css";
import { Glass } from "glasstra/react";

export function Card() {
  return (
    <Glass material="liquid" adapt={0.8} className="card">
      <h2>Your existing content</h2>
    </Glass>
  );
}
```

`Glass` renders a `div`, forwards its ref, and accepts every option as a prop plus any normal `div` attribute.

You can also theme a whole React app without the component. Call `Glasstra.theme(...)` once before rendering; elements React renders later are picked up automatically.

**Next.js (App Router).** Import the stylesheet in `app/layout.tsx`, and run the theme call in a small client component:

```tsx
// app/glass-theme.tsx
"use client";
import { useEffect } from "react";
import { Glasstra } from "glasstra";

export function GlassTheme() {
  // theme() returns its undo function, which useEffect runs on cleanup
  useEffect(
    () => Glasstra.theme({ ".card": "frosted" }, { source: "#backdrop" }),
    [],
  );
  return null;
}
```

### Vue, Svelte and plain HTML

```ts
// Vue 3: src/main.ts
createApp(App).mount("#app");
Glasstra.theme({ ".card": "frosted" }, { source: "#backdrop" });
```

```svelte
<!-- SvelteKit: src/routes/+layout.svelte -->
<script>
  import 'glasstra/styles.css';
  import { onMount } from 'svelte';
  import { Glasstra } from 'glasstra';
  onMount(() => Glasstra.theme({ '.card': 'frosted' }, { source: '#backdrop' }));
</script>
<slot />
```

```html
<!-- No build step -->
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/glasstra@0.1/dist/styles.css"
/>
<script type="module">
  import { Glasstra } from "https://cdn.jsdelivr.net/npm/glasstra@0.1/+esm";
  Glasstra.theme({ ".card": "frosted" }, { source: "#backdrop" });
</script>
```

## Backdrops

For each glass element, Glasstra samples the part of the backdrop that sits under it, in this order:

1. the `source` option (an element or a CSS selector), if set
2. otherwise the first `canvas`, `img` or `video` inside the nearest `[data-glasstra-stage]`
3. otherwise the `background-color` of the nearest ancestor that has one

A page's CSS gradients and CSS background images cannot be read by scripts, so they need one of the recipes below.

**Whole-page backdrop (best for a site-wide theme).** One canvas behind everything, referenced with `source`:

```html
<canvas id="backdrop"></canvas>
```

```css
#backdrop {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}
```

```ts
Glasstra.theme({ ".card": "frosted", nav: "liquid" }, { source: "#backdrop" });
```

**A gradient.** Draw it into the canvas, as in the quick start, and call `Glasstra.refresh()` after each repaint. The canvas is the backdrop people see.

**A full-screen photo that covers the area.** Draw it with cover scaling:

```ts
export function paintCover(canvas: HTMLCanvasElement, img: HTMLImageElement) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w;
  canvas.height = h;
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * k;
  const dh = img.naturalHeight * k;
  canvas.getContext("2d")!.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  Glasstra.refresh();
}
```

**A photo as an `<img>`.** Use `width: 100%; height: auto` so the image fills its own box. Cropping with `object-fit` is not accounted for, so use the canvas recipe when you need cover scaling.

**A video.** A `<video autoplay muted loop playsinline>` inside the stage works. Glasstra keeps re-sampling while it plays.

**A plain background color.** Nothing to set up. With no canvas, image or video found, Glasstra reads the nearest ancestor `background-color`.

**Images from another origin.** Browsers block reading their pixels unless the image is served with CORS headers and loaded with `crossorigin="anonymous"`. Otherwise Glasstra silently falls back to the ancestor background color and glass looks the same everywhere. Self-hosting the image avoids the problem.

## Materials

| Material      | Character                                     | Base blur | Base tint |
| ------------- | --------------------------------------------- | --------- | --------- |
| `frosted`     | Milky and diffused                            | 18 px     | 22%       |
| `liquid`      | Thin, bright, saturated                       | 7 px      | 9%        |
| `crystal`     | Sharp and clear                               | 3 px      | 5%        |
| `smoked`      | Dark with heavy tint                          | 14 px     | 50%       |
| `holographic` | Shifting iridescence that follows the pointer | 10 px     | 12%       |
| `soft`        | Wide, gentle blur                             | 28 px     | 30%       |

These are starting points. The engine adapts them to the backdrop, and the `intensity`, `blur` and `adapt` options scale them further. The presets are available as `Glasstra.materials`.

## Options

| Option      | HTML attribute         | Range                                               | Default       | Meaning                                    |
| ----------- | ---------------------- | --------------------------------------------------- | ------------- | ------------------------------------------ |
| `material`  | `data-glass`           | frosted, liquid, crystal, smoked, holographic, soft | `frosted`     | The glass material                         |
| `intensity` | `data-glass-intensity` | 0 to 2                                              | 1             | Tint strength                              |
| `blur`      | `data-glass-blur`      | 0 to 4                                              | 1             | Blur multiplier                            |
| `adapt`     | `data-glass-adapt`     | 0 to 1                                              | 1             | 0 keeps the material fixed, 1 adapts fully |
| `source`    | `data-glass-source`    | element or CSS selector                             | nearest stage | The canvas, image or video to sample       |

Out-of-range numbers are clamped and unknown materials are ignored. While `adapt` is above 0, the tint is raised as needed to keep text readable, even if `intensity` is 0. Set `adapt` to 0 for a fixed material with no readability adjustment.

## API reference

```ts
Glasstra.apply(el, options?)      // turn an element into glass, or update its options
Glasstra.remove(el)               // remove glass and everything the engine set on it
Glasstra.auto(root?)              // apply to every [data-glass] element under root
Glasstra.theme(rules, defaults?, root?) // theme existing UI by selector; returns an undo function
Glasstra.refresh()                // re-read backdrops on the next frame
Glasstra.destroy()                // remove all glass and stop every observer
Glasstra.materials                // the material presets
```

Also exported, mostly for tooling and tests:

```ts
import {
  compute, // pure: (environment, material, options) -> CSS values and contrast ratio
  measure, // RGBA pixel data -> { rgb, dom, y, sat, contrast }
  contrastRatio,
  luminance,
  MATERIALS,
  MATERIAL_NAMES,
  DEFAULT_OPTIONS,
  resolveOptions,
  UPDATE_EVENT,
  GLASS_VARS,
} from "glasstra";
```

Types: `GlassOptions`, `GlassSource`, `MaterialName`, `MaterialPreset`, `ResolvedOptions`, `Environment`, `ComputeResult`, `GlassUpdateDetail`, `ThemeRules`, `RGB`.

### Events

Every update fires `glasstra:update` on the element. `detail.cr` is the estimated text contrast ratio, `detail.env` is what was measured, and `detail.vars` holds the CSS variables just applied.

```ts
document.querySelector(".card")?.addEventListener("glasstra:update", (e) => {
  const { cr, env } = (e as CustomEvent).detail;
  console.log(
    `contrast ${cr.toFixed(1)}:1, backdrop brightness ${Math.round(env.y * 100)}%`,
  );
});
```

### When to call `refresh()`

Scrolling, resizing and moving elements are handled for you. Call `Glasstra.refresh()` when the backdrop itself changes: you repaint a canvas, an image finishes loading, or a video is seeked while paused.

## Styling

The engine sets CSS custom properties on each glass element, and `glasstra/styles.css` turns them into the glass look. The styles key off the `data-glass` attribute. A `glasstra` class is also added as a convenience hook, but nothing depends on it, so frameworks that rewrite class lists cannot break the effect.

**What Glasstra sets on your elements:** `background`, `border`, `box-shadow`, `backdrop-filter` and `color`. It adds `position: relative` and a short transition only where your own CSS sets none (those two rules have zero specificity). It never touches sizes, spacing or border radius.

If a component's own CSS also sets a background, border or shadow with equal or higher specificity, yours wins and hides the glass. Remove those declarations for glass elements, or import `glasstra/styles.css` after your own styles.

**Text inside glass.** The element's `color` is chosen for readability and inherited by its children. For softer secondary text use the engine's variable. A child with its own fixed text color opts out of the readability guarantee.

```css
.card p {
  color: var(--g-soft);
}
```

**CSS variables** written by the engine:

| Variable                            | Meaning                                                           |
| ----------------------------------- | ----------------------------------------------------------------- |
| `--g-blur`, `--g-sat`, `--g-bright` | Inputs to `backdrop-filter`                                       |
| `--g-bg`                            | Tint color with alpha                                             |
| `--g-border`, `--g-edge`            | Border color and outer hairline                                   |
| `--g-hi`, `--g-shadow`              | Highlight and shadow opacity                                      |
| `--g-text`, `--g-soft`              | Primary and secondary text color                                  |
| `--g-solid-bg`, `--g-solid-text`    | Opaque surface and text used by the fallbacks below               |
| `--g-px`, `--g-py`, `--g-hue`       | Pointer position and hue for the highlight and holographic layers |

## Accessibility

- **Contrast.** While `adapt` is above 0, text color and tint are chosen so text reaches a 4.5:1 contrast ratio (WCAG AA) against the glass surface. The estimate uses the average backdrop color under the element, so very busy backdrops can still hurt legibility under the blur. Raise `intensity` or choose a heavier material such as `soft` or `smoked` in that case.
- **Reduced transparency.** With `prefers-reduced-transparency: reduce`, glass becomes an opaque surface with readable text.
- **No `backdrop-filter`.** Browsers without support get the same opaque surface.
- **More contrast.** With `prefers-contrast: more`, the border becomes clearer.
- **Reduced motion.** With `prefers-reduced-motion: reduce`, transitions are turned off.

## Browser support

Glasstra relies on `backdrop-filter`, supported in current versions of Chrome, Edge, Safari and Firefox (Safari uses the `-webkit-` prefix, which the stylesheet includes). Older browsers get the opaque fallback. It also uses `ResizeObserver`, `MutationObserver` and canvas `getImageData`.

Server rendering is safe: importing the package never touches the DOM, and `apply`, `theme` and `auto` do nothing outside a browser. Call them in the browser, for example inside an effect, `onMount` or a client component.

## Performance

Each glass element reads a 16 by 16 pixel sample per update, which is cheap. Updates are batched into one animation frame. `backdrop-filter` itself can be costly over large areas, so keep glass to the elements that need it and avoid hundreds at once.

## Troubleshooting

- **Nothing looks like glass.** Check that `glasstra/styles.css` is imported, that your selector matches elements (try `document.querySelectorAll('.card')` in the console), and that something visible is behind the element. Blur over a flat color shows nothing.
- **Glass looks identical everywhere.** Glasstra found no backdrop to sample. Put the canvas, image or video inside a `data-glasstra-stage` container, or pass `source: '#backdrop'`. Check for the cross-origin case under [Backdrops](#backdrops).
- **My card still looks solid or keeps its old border.** Your component CSS is overriding the glass. See [Styling](#styling).
- **The glass is wrong right after load.** The backdrop wasn't ready when first read. Call `Glasstra.refresh()` once the image or canvas is ready.
- **A server-side error mentioning `window` or `document`.** Call `Glasstra.theme()` or `Glasstra.apply()` only in the browser.
- **A static element gained `position: relative`.** That is expected: the highlight layers need a positioned parent. Set your own `position` and it is left alone.

## Limits and roadmap

Glasstra is at version 0.x, so the API may change in minor releases.

Current limits:

- Backdrop sampling assumes the source fills its box, with no `object-fit` cropping.
- CSS gradients and CSS background images cannot be sampled directly. Draw them into a canvas or use an `<img>`.
- The readability guarantee is based on the average backdrop color, not a per-pixel analysis.
- The Liquid material is a thin, bright, saturated glass. It does not yet distort what is behind it.

Planned: liquid refraction and surface distortion with SVG filters, WebGL effects for advanced materials, layered glass depth, and `object-fit` aware sampling.

## Development

This repository is a pnpm workspace:

| Path                | What it is                                                             |
| ------------------- | ---------------------------------------------------------------------- |
| `packages/glasstra` | The published package: engine, React component and stylesheet          |
| `apps/playground`   | A Vite app for trying materials and backdrops live, with copyable code |

```bash
pnpm install
pnpm dev                # builds the package, then starts the playground
pnpm test               # unit tests
pnpm typecheck
pnpm build              # builds packages/glasstra/dist
```

TypeScript 7 is not supported by the declaration-file step of the build yet, so the package pins TypeScript 6.x.

Issues and pull requests are welcome at [github.com/cjmgrc/glasstra](https://github.com/cjmgrc/glasstra). Please run `pnpm typecheck` and `pnpm test` before opening a pull request.

## License

[MIT](./LICENSE)
