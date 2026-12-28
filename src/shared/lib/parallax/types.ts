export type ParallaxAxis = "x" | "y";

/**
 * - `normal`: the layer lags behind the scroll (feels further away).
 * - `reverse`: the layer moves ahead of the scroll (feels closer).
 */
export type ParallaxDirection = "normal" | "reverse";

export type ReducedMotionPolicy = "respect" | "ignore";

export interface ParallaxOptions {
  /**
   * Fraction of the element's distance from the viewport center used as its
   * offset. 0 = no movement, 0.2 = 20px of offset per 100px of distance.
   */
  speed?: number;
  /** Axis the layer moves on. Scrolling is always vertical. */
  axis?: ParallaxAxis;
  direction?: ParallaxDirection;
  /** Maximum offset in px, in either direction. Omit for no limit. */
  clamp?: number;
  /** `respect` (default) disables movement under `prefers-reduced-motion`. */
  reducedMotion?: ReducedMotionPolicy;
}

export interface ResolvedParallaxOptions {
  speed: number;
  axis: ParallaxAxis;
  direction: ParallaxDirection;
  /** `Infinity` when there is no limit. */
  clamp: number;
  reducedMotion: ReducedMotionPolicy;
}
