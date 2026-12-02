<p align="center">
  <img src="./assets/glasstra-logo-2.png" alt="Glasstra Logo" width="550" />
</p>

<p align="center">
  <strong>Adaptive glass for the UI you already have.</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/glasstra">
    <img src="https://img.shields.io/npm/v/glasstra.svg" alt="npm version" />
  </a>
  <a href="https://www.npmjs.com/package/glasstra">
    <img src="https://img.shields.io/npm/types/glasstra.svg" alt="types" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/npm/l/glasstra.svg" alt="license" />
  </a>
</p>

Glasstra is a TypeScript-first, framework-agnostic engine that turns ordinary buttons, cards, navbars and modals into glass that responds to what is behind them. Instead of one fixed glassmorphism recipe, it treats glass as a material: it measures the backdrop under each element and tunes blur, tint, border, highlight and text color so the glass stays readable and consistent on any background.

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

That one call turns every matching element in your existing UI into adaptive glass. You don't rebuild components or change your markup.

## How it adapts

| Over this backdrop | Glasstra does this                                              |
| ------------------ | --------------------------------------------------------------- |
| Dark               | Brighter border and highlight, lighter tint                     |
| Bright             | More tint, stronger shadow, dark text                           |
| Busy or textured   | More blur                                                       |
| Colorful           | Pulls the tint toward the dominant color and adjusts saturation |
| Anything           | Raises the tint until text reaches 4.5:1 contrast (WCAG AA)     |

The engine works in four separate stages: **detect** the backdrop, **analyze** it, **compute** the material values, and **render** them as CSS custom properties that a small stylesheet turns into glass.

## Features

- Six materials: Frosted, Liquid, Crystal, Smoked, Holographic and Soft
- Four ways to apply it: a one-call selector theme, HTML attributes, a JavaScript and TypeScript API, and a React component
- Updates live as you scroll, resize, move elements or change the backdrop
- Readable by default, with fallbacks for reduced transparency and browsers without `backdrop-filter`
- No runtime dependencies, safe to import during server rendering

## Install

```bash
npm install glasstra
```

pnpm and Yarn work too (`pnpm add glasstra`, `yarn add glasstra`). React is only needed if you use `glasstra/react`.

## Apply it to your code

There are three steps: import the stylesheet, give the engine a backdrop to read, and tell it which elements should be glass.

### 1. Import the stylesheet

Once, in your app's entry file:

```ts
import "glasstra/styles.css";
```

### 2. Give it a backdrop

Glass needs pixels to read. Put a `<canvas>`, `<img>` or `<video>` inside a container marked `data-glasstra-stage`, and Glasstra finds it automatically:

```html
<section data-glasstra-stage>
  <canvas id="backdrop"></canvas>
  <div class="card">Your existing content</div>
</section>
```

If your backdrop lives elsewhere, point to it with the `source` option instead (`source: '#backdrop'`). With no canvas, image or video found, Glasstra reads the `background-color` of the nearest ancestor. CSS gradients and CSS background images can't be read by scripts, so draw them into a canvas or use an `<img>`.

### 3. Choose what becomes glass

Pick one of these. They can be mixed.

**Theme existing UI by CSS selector (recommended).** No markup changes:

```ts
import { Glasstra } from "glasstra";

Glasstra.theme(
  {
    ".card": "frosted",
    "header.site-nav": { material: "liquid", intensity: 1.2 },
    "button.primary": "smoked",
  },
  { source: "#backdrop" }, // defaults for every rule (optional)
);
```

Matching elements, now and added later, become glass. `theme()` returns a function that undoes it.

**HTML attributes:**

```html
<div data-glass="liquid" data-glass-intensity="1.2">Your existing content</div>
```

```ts
Glasstra.auto();
```

**JavaScript and TypeScript:**

```ts
import { Glasstra, type GlassOptions } from "glasstra";

const options: GlassOptions = {
  material: "crystal",
  intensity: 1,
  blur: 1,
  adapt: 1,
};
const el = document.querySelector<HTMLElement>(".card");
if (el) Glasstra.apply(el, options);
```

**React:**

```tsx
import "glasstra/styles.css";
import { Glass } from "glasstra/react";

<Glass material="liquid" adapt={0.8} className="card">
  <h2>Your existing content</h2>
</Glass>;
```

### Frameworks

- **React (Vite):** call `Glasstra.theme(...)` once in `main.tsx` before rendering. Elements rendered later are picked up automatically.
- **Next.js (App Router):** import the stylesheet in `app/layout.tsx` and call `Glasstra.theme(...)` inside a `useEffect` in a client component. Return the result so it cleans up.
- **Vue 3:** call `Glasstra.theme(...)` right after `mount()` in `main.ts`.
- **SvelteKit:** call it in `onMount` in `+layout.svelte`.
- **No build step:** load it from a CDN after the package is published:

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/glasstra@0.1/dist/styles.css"
/>
<script type="module">
  import { Glasstra } from "https://cdn.jsdelivr.net/npm/glasstra@0.1/+esm";
  Glasstra.theme({ ".card": "frosted" }, { source: "#backdrop" });
</script>
```

## Materials and options

| Material      | Character                                     |
| ------------- | --------------------------------------------- |
| `frosted`     | Milky and diffused                            |
| `liquid`      | Thin, bright, saturated                       |
| `crystal`     | Sharp and clear                               |
| `smoked`      | Dark with heavy tint                          |
| `holographic` | Shifting iridescence that follows the pointer |
| `soft`        | Wide, gentle blur                             |

| Option      | HTML attribute         | Range               | Default       | Meaning                                    |
| ----------- | ---------------------- | ------------------- | ------------- | ------------------------------------------ |
| `material`  | `data-glass`           | see above           | `frosted`     | The glass material                         |
| `intensity` | `data-glass-intensity` | 0 to 2              | 1             | Tint strength                              |
| `blur`      | `data-glass-blur`      | 0 to 4              | 1             | Blur multiplier                            |
| `adapt`     | `data-glass-adapt`     | 0 to 1              | 1             | 0 keeps the material fixed, 1 adapts fully |
| `source`    | `data-glass-source`    | element or selector | nearest stage | The canvas, image or video to sample       |

## Full documentation

The complete guide covers backdrop recipes (gradients, full-screen photos, video, cross-origin images), the full API and events, every CSS variable, accessibility behavior, browser support, troubleshooting and current limits: **[packages/glasstra/README.md](./packages/glasstra/README.md)**. The same text is shown on the [npm page](https://www.npmjs.com/package/glasstra).

## Repository layout

| Path                | What it is                                                             |
| ------------------- | ---------------------------------------------------------------------- |
| `packages/glasstra` | The published npm package: engine, React component and stylesheet      |
| `apps/playground`   | A Vite app for trying materials and backdrops live, with copyable code |
| `.github/workflows` | CI on every push and pull request, and the release workflow            |
| `scripts`           | Release helper that checks the git tag against the package version     |

## Development

You need Node 22.14 or newer and pnpm.

```bash
git clone https://github.com/YOUR-USER/glasstra.git
cd glasstra
pnpm install
pnpm dev          # builds the package, then starts the playground
```

```bash
pnpm test         # unit tests
pnpm typecheck    # tsc --noEmit
pnpm build        # builds packages/glasstra/dist
```

The package pins TypeScript 6.x because the declaration-file step of the build does not support TypeScript 7 yet.

## Releasing

Releases are published from GitHub Actions with npm trusted publishing, so no npm token is stored.

```bash
cd packages/glasstra
npm version minor --no-git-tag-version    # or patch / major
cd ../..
git commit -am 'release: 0.2.0'
git tag v0.2.0
git push && git push --tags
```

The tag triggers `.github/workflows/release.yml`. It checks the tag against `package.json`, runs typecheck, tests and build, and then publishes. For a preview build, bump with `npm version prerelease --preid beta --no-git-tag-version` and publish with `npm publish --tag beta`.

## Status and roadmap

Glasstra is at version 0.x, so the API may change in minor releases. Planned: liquid refraction and surface distortion with SVG filters, WebGL effects for advanced materials, layered glass depth, and sampling that accounts for `object-fit`.

## Contributing

Issues and pull requests are welcome. Please run `pnpm typecheck` and `pnpm test` before opening a pull request, and add a test when you change how the material values are calculated.

## License

[MIT](./LICENSE)
