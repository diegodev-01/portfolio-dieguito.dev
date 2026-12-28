/**
 * One shared scroll engine for every parallax layer on the page.
 *
 * - Work happens only in a requestAnimationFrame scheduled by a scroll/resize,
 *   so an idle page costs nothing.
 * - An IntersectionObserver marks layers as visible; off-screen layers are
 *   skipped.
 * - Positions are measured on register/resize, never per frame. Each frame only
 *   reads `scrollY`/`innerHeight` and writes transforms, so there's no layout
 *   thrashing.
 * - Per-element state lives in a Map here, not on the DOM nodes.
 */
import { resolveOptions } from "./options";
import type { ParallaxOptions, ResolvedParallaxOptions } from "./types";

interface Entry {
  /** Element that is measured and observed. Never transformed when it differs from `target`. */
  root: Element;
  /** Element that receives the transform. */
  target: HTMLElement;
  options: ResolvedParallaxOptions;
  /** Document-relative top of `root`, in px. */
  top: number;
  height: number;
  visible: boolean;
  /** Offset currently applied to `target`, in px. */
  applied: number;
}

const entries = new Map<HTMLElement, Entry>();

let io: IntersectionObserver | null = null;
let ro: ResizeObserver | null = null;
let reducedQuery: MediaQueryList | null = null;
let rafId = 0;
let paused = false;

const isBrowser = typeof window !== "undefined";

function measure(entry: Entry): void {
  const rect = entry.root.getBoundingClientRect();
  // If root is also the target, its rect includes our own transform; remove it.
  const ownOffset = entry.root === entry.target && entry.options.axis === "y" ? entry.applied : 0;
  entry.top = rect.top + window.scrollY - ownOffset;
  entry.height = rect.height;
}

function measureAll(): void {
  for (const entry of entries.values()) measure(entry);
}

function apply(entry: Entry, offset: number): void {
  const rounded = Math.round(offset * 10) / 10;
  if (rounded === entry.applied) return;
  entry.applied = rounded;
  entry.target.style.transform =
    rounded === 0
      ? ""
      : entry.options.axis === "y"
        ? `translate3d(0, ${rounded}px, 0)`
        : `translate3d(${rounded}px, 0, 0)`;
}

function frame(): void {
  rafId = 0;
  const viewportCenter = window.innerHeight / 2;
  const scrollY = window.scrollY;
  const reduced = reducedQuery?.matches ?? false;

  for (const entry of entries.values()) {
    const { speed, direction, clamp, reducedMotion } = entry.options;
    // Checked before visibility so off-screen layers also reset when the setting flips.
    if (reduced && reducedMotion === "respect") {
      apply(entry, 0);
      continue;
    }
    if (!entry.visible) continue;
    // Distance from the layer's center to the viewport center: 0 when centered.
    const distance = entry.top + entry.height / 2 - scrollY - viewportCenter;
    const raw = distance * speed * (direction === "normal" ? -1 : 1);
    apply(entry, Math.max(-clamp, Math.min(clamp, raw)));
  }
}

function schedule(): void {
  if (!rafId && !paused && entries.size > 0) rafId = requestAnimationFrame(frame);
}

function onResize(): void {
  measureAll();
  schedule();
}

function setup(): void {
  if (io) return;
  io = new IntersectionObserver(
    (records) => {
      for (const record of records) {
        for (const entry of entries.values()) {
          if (entry.root === record.target) entry.visible = record.isIntersecting;
        }
      }
      schedule();
    },
    // Start a bit before the layer enters, so it's already in place.
    { rootMargin: "25% 0px" },
  );
  // Watching <html> catches layout shifts (images, fonts, content) that move layers.
  ro = new ResizeObserver(onResize);
  ro.observe(document.documentElement);
  reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  reducedQuery.addEventListener("change", schedule);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
}

function teardown(): void {
  if (!io) return;
  cancelAnimationFrame(rafId);
  rafId = 0;
  io.disconnect();
  ro?.disconnect();
  reducedQuery?.removeEventListener("change", schedule);
  window.removeEventListener("scroll", schedule);
  window.removeEventListener("resize", onResize);
  io = ro = reducedQuery = null;
}

const rootInUse = (root: Element) => [...entries.values()].some((e) => e.root === root);

/**
 * Adds a parallax effect to `target`. Pass a separate, untransformed `root`
 * (e.g. a wrapper) to keep measurement and visibility tied to the layout box.
 * Returns a cleanup function.
 */
export function registerParallax(
  target: HTMLElement,
  options: ParallaxOptions = {},
  root: Element = target,
): () => void {
  if (!isBrowser) return () => {};
  unregisterParallax(target);
  setup();
  const entry: Entry = {
    root,
    target,
    options: resolveOptions(options),
    top: 0,
    height: 0,
    visible: false,
    applied: 0,
  };
  entries.set(target, entry);
  measure(entry);
  io!.observe(root);
  ro!.observe(root);
  return () => unregisterParallax(target);
}

export function unregisterParallax(target: HTMLElement): void {
  const entry = entries.get(target);
  if (!entry) return;
  entries.delete(target);
  target.style.transform = "";
  if (!rootInUse(entry.root)) {
    io?.unobserve(entry.root);
    ro?.unobserve(entry.root);
  }
  if (entries.size === 0) teardown();
}

export function updateParallax(target: HTMLElement, options: ParallaxOptions): void {
  const entry = entries.get(target);
  if (!entry) return;
  measure(entry); // before resetting `applied`, which measure() may subtract
  entry.options = resolveOptions(options);
  entry.applied = NaN; // force a write on the next frame
  schedule();
}

/** Stops frame work, e.g. while Astro swaps the page. */
export function pauseParallax(): void {
  paused = true;
  cancelAnimationFrame(rafId);
  rafId = 0;
}

/**
 * Drops layers whose elements left the document, re-measures the rest and
 * resumes. Call after a navigation or a large DOM change.
 */
export function refreshParallax(): void {
  paused = false;
  for (const target of [...entries.keys()]) {
    if (!target.isConnected) unregisterParallax(target);
  }
  measureAll();
  schedule();
}
