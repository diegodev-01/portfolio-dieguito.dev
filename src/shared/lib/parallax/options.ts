import type {
  ParallaxAxis,
  ParallaxDirection,
  ParallaxOptions,
  ReducedMotionPolicy,
  ResolvedParallaxOptions,
} from "./types";

export const PARALLAX_DEFAULTS: ResolvedParallaxOptions = {
  speed: 0.2,
  axis: "y",
  direction: "normal",
  clamp: Infinity,
  reducedMotion: "respect",
};

/** The data-* attributes the <parallax-layer> element reads. */
export const PARALLAX_ATTRIBUTES = [
  "data-speed",
  "data-axis",
  "data-direction",
  "data-clamp",
  "data-reduced-motion",
] as const;

const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** Fills in defaults and drops invalid values, so the engine never sees NaN. */
export function resolveOptions(options: ParallaxOptions = {}): ResolvedParallaxOptions {
  const { speed, clamp } = options;
  return {
    speed: typeof speed === "number" && Number.isFinite(speed) ? speed : PARALLAX_DEFAULTS.speed,
    axis: pick<ParallaxAxis>(options.axis, ["x", "y"], PARALLAX_DEFAULTS.axis),
    direction: pick<ParallaxDirection>(
      options.direction,
      ["normal", "reverse"],
      PARALLAX_DEFAULTS.direction,
    ),
    clamp: typeof clamp === "number" && Number.isFinite(clamp) && clamp >= 0 ? clamp : Infinity,
    reducedMotion: pick<ReducedMotionPolicy>(
      options.reducedMotion,
      ["respect", "ignore"],
      PARALLAX_DEFAULTS.reducedMotion,
    ),
  };
}

const num = (value: string | undefined) => (value === undefined ? undefined : Number(value));

/** Reads options from an element's data-* attributes (client side). */
export function optionsFromDataset(dataset: DOMStringMap): ParallaxOptions {
  return {
    speed: num(dataset.speed),
    axis: dataset.axis as ParallaxAxis | undefined,
    direction: dataset.direction as ParallaxDirection | undefined,
    clamp: num(dataset.clamp),
    reducedMotion: dataset.reducedMotion as ReducedMotionPolicy | undefined,
  };
}

/** Serializes options to data-* attributes (server side, in Astro components). */
export function optionsToDataAttributes(options: ParallaxOptions): Record<string, string> {
  const attrs: Record<string, string> = {};
  if (options.speed !== undefined) attrs["data-speed"] = String(options.speed);
  if (options.axis) attrs["data-axis"] = options.axis;
  if (options.direction) attrs["data-direction"] = options.direction;
  if (options.clamp !== undefined) attrs["data-clamp"] = String(options.clamp);
  if (options.reducedMotion) attrs["data-reduced-motion"] = options.reducedMotion;
  return attrs;
}
