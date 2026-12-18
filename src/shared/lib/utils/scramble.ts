const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*";

function scrambleText(
  el: HTMLElement,
  finalText: string,
  { duration = 600, fps = 30 } = {},
) {
  const start = performance.now();
  const interval = 1000 / fps;
  let lastTick = 0;

  function frame(now: number) {
    if (now - lastTick >= interval) {
      lastTick = now;
      const progress = Math.min((now - start) / duration, 1);
      const revealedCount = Math.floor(progress * finalText.length);

      let out = "";
      for (let i = 0; i < finalText.length; i++) {
        if (finalText[i] === " ") {
          out += " ";
        } else if (i < revealedCount) {
          out += finalText[i];
        } else {
          out += CHARS[(Math.random() * CHARS.length) | 0];
        }
      }

      el.textContent = out;
    }

    if (performance.now() - start < duration) {
      requestAnimationFrame(frame);
    } else {
      el.textContent = finalText; // garantiza que termine exacto
    }
  }

  requestAnimationFrame(frame);
}
