const overlay = document.createElement("div");
overlay.style.cssText = `
  position: fixed; inset: 0; z-index: 9998;
  pointer-events: none;
  transition: opacity 0.4s ease;
  opacity: 0;
  background: radial-gradient(ellipse at center, #0a3d62 0%, #001a33 100%);
`;
document.body.appendChild(overlay);

let busy = false;

export function sceneTransition({ onComplete, duration = 400 } = {}) {
  if (busy) return;
  busy = true;

  overlay.style.transition = `opacity ${duration * 0.4}ms ease`;
  overlay.style.opacity = "1";

  setTimeout(() => {
    if (onComplete) onComplete();

    overlay.style.transition = `opacity ${duration * 0.6}ms ease`;
    overlay.style.opacity = "0";

    setTimeout(() => {
      busy = false;
    }, duration * 0.6 + 50);
  }, duration * 0.4 + 50);
}

export function isTransitioning() {
  return busy;
}
