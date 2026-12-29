/**
 * The active scene (section) of the page. The Navbar rail detects it while
 * scrolling and publishes it here; anything else (e.g. the header) subscribes.
 * Module state is shared by every script on the page.
 */
export interface Scene {
  /** Section element id, e.g. "stack". */
  id: string;
  /** Two-digit scene number from the navbar list, e.g. "06". */
  number: string;
  /** Scene title, e.g. "Stack". */
  title: string;
}

const events = new EventTarget();
let current: Scene | null = null;

export function setScene(scene: Scene): void {
  if (current?.id === scene.id) return;
  current = scene;
  events.dispatchEvent(new CustomEvent<Scene>("change", { detail: scene }));
}

/**
 * Calls `callback` now with the current scene (if any) and on every change,
 * so subscribers don't depend on which script runs first.
 */
export function onScene(callback: (scene: Scene) => void, { signal }: { signal?: AbortSignal } = {}): void {
  if (current) callback(current);
  events.addEventListener("change", (event) => callback((event as CustomEvent<Scene>).detail), { signal });
}
