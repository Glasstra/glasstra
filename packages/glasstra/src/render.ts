import { compute, GLASS_VARS } from "./compute";
import { findSource, sample, sampleAncestors, type Sampleable } from "./detect";
import { MATERIALS } from "./materials";
import { readDataset, resolveOptions } from "./options";
import type {
  Environment,
  GlassOptions,
  GlassUpdateDetail,
  ResolvedOptions,
  ThemeRules,
} from "./types";

export const UPDATE_EVENT = "glasstra:update";

const SELECTOR = "[data-glass]";
const WATCHED_ATTRS = [
  "data-glass",
  "data-glass-intensity",
  "data-glass-blur",
  "data-glass-adapt",
  "data-glass-source",
];
const POINTER_VARS = ["--g-px", "--g-py", "--g-hue"];

interface Entry {
  o: ResolvedOptions;
  src: Sampleable | null;
  ownAttr: boolean;
  onMove: (ev: PointerEvent) => void;
  onLeave: () => void;
}

interface ThemeEntry {
  selector: string;
  options: GlassOptions;
  els: Set<HTMLElement>;
}

const registry = new Map<HTMLElement, Entry>();
const themes = new Set<ThemeEntry>();
const tainted = new WeakSet<Element>(); // cross-origin sources we can't read
let frame = 0;
let started = false;
let resizeObserver: ResizeObserver | null = null;
let mutationObserver: MutationObserver | null = null;

const isLive = (s: Sampleable | null): boolean =>
  !!s &&
  s.tagName === "VIDEO" &&
  !(s as HTMLVideoElement).paused &&
  !(s as HTMLVideoElement).ended;

function readEnvironment(el: HTMLElement, e: Entry): Environment {
  if (!e.src || !e.src.isConnected) {
    e.src = findSource(el, e.o.source);
    if (e.src) resizeObserver?.observe(e.src);
  }
  if (e.src && !tainted.has(e.src)) {
    try {
      const env = sample(el, e.src);
      if (env) return env;
    } catch {
      tainted.add(e.src);
    }
  }
  return sampleAncestors(el);
}

function update(el: HTMLElement, e: Entry): void {
  const out = compute(readEnvironment(el, e), MATERIALS[e.o.material], e.o);
  for (const k of Object.keys(out.vars)) el.style.setProperty(k, out.vars[k]);
  el.dispatchEvent(
    new CustomEvent<GlassUpdateDetail>(UPDATE_EVENT, { detail: out }),
  );
}

function schedule(): void {
  if (frame || typeof requestAnimationFrame === "undefined") return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    let live = false;
    registry.forEach((e, el) => {
      if (!el.isConnected) return teardown(el, e);
      update(el, e);
      if (isLive(e.src)) live = true;
    });
    if (live) schedule(); // keep sampling while a video plays
  });
}

function teardown(el: HTMLElement, e: Entry): void {
  el.removeEventListener("pointermove", e.onMove);
  el.removeEventListener("pointerleave", e.onLeave);
  resizeObserver?.unobserve(el);
  for (const k of GLASS_VARS) el.style.removeProperty(k);
  for (const k of POINTER_VARS) el.style.removeProperty(k);
  el.classList.remove("glasstra");
  registry.delete(el);
}

function ensureStarted(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  if (typeof ResizeObserver !== "undefined")
    resizeObserver = new ResizeObserver(schedule);
  window.addEventListener("resize", schedule);
  window.addEventListener("scroll", schedule, true);

  mutationObserver = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "attributes") {
        if (r.target instanceof HTMLElement && r.target.matches(SELECTOR))
          apply(r.target);
      } else {
        r.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          if (n.matches(SELECTOR)) apply(n);
          n.querySelectorAll<HTMLElement>(SELECTOR).forEach((x) => apply(x));
          themes.forEach((t) => {
            if (n.matches(t.selector)) applyThemed(t, n);
            n.querySelectorAll<HTMLElement>(t.selector).forEach((x) =>
              applyThemed(t, x),
            );
          });
        });
      }
    }
  });
  mutationObserver.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: WATCHED_ATTRS,
  });
}

/** Turns an element into adaptive glass, or updates its options if it already is. */
function apply(el: HTMLElement, options: GlassOptions = {}): HTMLElement {
  if (typeof window === "undefined") return el; // server rendering: nothing to do
  ensureStarted();

  let e = registry.get(el);
  if (!e) {
    const onMove = (ev: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (ev.clientX - r.left) / (r.width || 1);
      const y = (ev.clientY - r.top) / (r.height || 1);
      el.style.setProperty("--g-px", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--g-py", `${(y * 100).toFixed(1)}%`);
      el.style.setProperty("--g-hue", String(Math.round(x * 180 + y * 180)));
    };
    const onLeave = () => {
      el.style.removeProperty("--g-px");
      el.style.removeProperty("--g-py");
    };
    e = {
      o: resolveOptions(),
      src: null,
      ownAttr: !el.hasAttribute("data-glass"),
      onMove,
      onLeave,
    };
    registry.set(el, e);
    el.classList.add("glasstra");
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    resizeObserver?.observe(el);
  }

  e.o = resolveOptions(e.o, readDataset(el), options);
  e.src = null; // look the source up again in case the option changed
  if (el.dataset.glass !== e.o.material) el.dataset.glass = e.o.material;
  schedule();
  return el;
}

/** Removes the glass material from an element and clears everything the engine set on it. */
function remove(el: HTMLElement): void {
  const e = registry.get(el);
  if (!e) return;
  teardown(el, e);
  if (e.ownAttr) el.removeAttribute("data-glass");
}

function applyThemed(t: ThemeEntry, el: HTMLElement): void {
  t.els.add(el);
  apply(el, t.options);
}

/**
 * Themes an existing UI without touching its markup. Each key is a CSS selector,
 * each value a material name or full options. Elements that match now, and
 * elements added later, become glass. Returns a function that undoes the theme.
 *
 *   Glasstra.theme({ '.card': 'frosted', 'nav': { material: 'liquid' } }, { source: '#backdrop' });
 */
function theme(
  rules: ThemeRules,
  defaults: GlassOptions = {},
  root?: ParentNode,
): () => void {
  if (typeof document === "undefined") return () => {};
  ensureStarted();
  const scope = root ?? document;
  const added: ThemeEntry[] = [];
  for (const [selector, rule] of Object.entries(rules)) {
    const options = {
      ...defaults,
      ...(typeof rule === "string" ? { material: rule } : rule),
    };
    const t: ThemeEntry = { selector, options, els: new Set() };
    scope
      .querySelectorAll<HTMLElement>(selector)
      .forEach((el) => applyThemed(t, el)); // throws on an invalid selector
    themes.add(t);
    added.push(t);
  }
  return () => {
    for (const t of added) {
      t.els.forEach((el) => remove(el));
      themes.delete(t);
    }
  };
}

/** Applies glass to every [data-glass] element under `root` (default: the document). */
function auto(root?: ParentNode): void {
  const scope = root ?? (typeof document !== "undefined" ? document : null);
  scope?.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => apply(el));
}

/** Re-reads the backdrop under every glass element on the next frame. */
function refresh(): void {
  schedule();
}

/** Removes all glass and stops every observer. Useful for tests and hot reloading. */
function destroy(): void {
  themes.clear();
  registry.forEach((e, el) => teardown(el, e));
  if (frame && typeof cancelAnimationFrame !== "undefined")
    cancelAnimationFrame(frame);
  frame = 0;
  resizeObserver?.disconnect();
  mutationObserver?.disconnect();
  resizeObserver = mutationObserver = null;
  if (typeof window !== "undefined") {
    window.removeEventListener("resize", schedule);
    window.removeEventListener("scroll", schedule, true);
  }
  started = false;
}

export const Glasstra = {
  apply,
  remove,
  auto,
  theme,
  refresh,
  destroy,
  materials: MATERIALS,
};
