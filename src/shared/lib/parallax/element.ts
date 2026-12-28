/**
 * <parallax-layer> custom element.
 *
 * The element is the layout box: it is measured and observed but never moves.
 * Its `[data-parallax-target]` child (or the element itself if there isn't one)
 * gets the transform. Options come from data-* attributes and can change at
 * runtime. connected/disconnected callbacks handle mount and unmount, including
 * Astro View Transition swaps.
 */
import {
  pauseParallax,
  refreshParallax,
  registerParallax,
  updateParallax,
} from "./engine";
import { optionsFromDataset, PARALLAX_ATTRIBUTES } from "./options";

export const PARALLAX_TAG = "parallax-layer";

export class ParallaxLayer extends HTMLElement {
  static observedAttributes = [...PARALLAX_ATTRIBUTES];

  #target: HTMLElement | null = null;
  #cleanup: (() => void) | null = null;

  connectedCallback(): void {
    this.#target = this.querySelector<HTMLElement>(":scope > [data-parallax-target]") ?? this;
    this.#cleanup = registerParallax(this.#target, optionsFromDataset(this.dataset), this);
  }

  disconnectedCallback(): void {
    this.#cleanup?.();
    this.#cleanup = null;
    this.#target = null;
  }

  attributeChangedCallback(): void {
    // Also fires for the initial attributes, before connectedCallback.
    if (this.#target) updateParallax(this.#target, optionsFromDataset(this.dataset));
  }
}

let lifecycleInstalled = false;

/** Defines <parallax-layer> once and hooks into Astro's View Transition events. */
export function defineParallaxLayer(): void {
  if (!customElements.get(PARALLAX_TAG)) customElements.define(PARALLAX_TAG, ParallaxLayer);
  if (lifecycleInstalled) return;
  lifecycleInstalled = true;
  // Don't write transforms into a document that's about to be replaced.
  document.addEventListener("astro:before-swap", pauseParallax);
  // New layout after navigation: prune removed layers, re-measure, resume.
  document.addEventListener("astro:page-load", refreshParallax);
}
