export type * from "./types";
export {
  PARALLAX_DEFAULTS,
  resolveOptions,
  optionsFromDataset,
  optionsToDataAttributes,
} from "./options";
export {
  registerParallax,
  unregisterParallax,
  updateParallax,
  pauseParallax,
  refreshParallax,
} from "./engine";
export { ParallaxLayer, PARALLAX_TAG, defineParallaxLayer } from "./element";
