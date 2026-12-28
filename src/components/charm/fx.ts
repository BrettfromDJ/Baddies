import { CHARMS } from "./kit";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const CONFETTI = [CHARMS.flower, CHARMS.heart, CHARMS.star, CHARMS.aster, CHARMS.bow, CHARMS.cherry];

function bit(what: string | null, i: number, size: number) {
  const el = document.createElement(what ? "span" : "img");
  if (what) { el.textContent = what; el.style.font = `${size * 0.8}px/1.2 system-ui`; } else (el as HTMLImageElement).src = CONFETTI[i % CONFETTI.length].src;
  el.setAttribute("aria-hidden", "true");
  el.style.cssText += `;position:fixed;left:0;top:0;width:${size}px;height:${size}px;z-index:80;pointer-events:none;will-change:transform`;
  document.body.append(el);
  return el;
}

/** Throws little charms, or an emoji, out of a point. They arc up and fall like real things. */
export function burst(from: Element | { x: number; y: number }, { emoji = null, count = 12, power = 1 }: { emoji?: string | null; count?: number; power?: number } = {}) {
  if (still()) return;
  const r = from instanceof Element ? from.getBoundingClientRect() : null;
  const x = r ? r.left + r.width / 2 : (from as { x: number }).x, y = r ? r.top + r.height / 2 : (from as { y: number }).y;
  for (let i = 0; i < count; i++) {
    const size = 20 + Math.random() * 20, el = bit(emoji, i, size);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, v = (300 + Math.random() * 360) * power, vx = Math.cos(a) * v, vy = Math.sin(a) * v, spin = (Math.random() - 0.5) * 900;
    const T = 1 + Math.random() * 0.5, steps = 16;
    const frames = Array.from({ length: steps + 1 }, (_, k) => {
      const t = (k / steps) * T;
      return { transform: `translate(${x - size / 2 + vx * t}px, ${y - size / 2 + vy * t + 620 * t * t}px) rotate(${spin * t}deg) scale(${Math.min(1, k / 2 + 0.2)})`, opacity: k > steps - 4 ? (steps - k) / 4 : 1 };
    });
    el.animate(frames, { duration: T * 1000, fill: "both" }).finished.then(() => el.remove(), () => el.remove());
  }
}

/** An emoji, or a mix of charms, floating up the whole screen. */
export function rise(emoji: string | null, count = 16) {
  if (still()) return;
  for (let i = 0; i < count; i++) {
    const size = 30 + Math.random() * 34, el = bit(emoji, i, size), x = ((i + Math.random()) / count) * (innerWidth - size), sway = 20 + Math.random() * 30, H = innerHeight;
    el.animate(Array.from({ length: 13 }, (_, k) => ({ transform: `translate(${x + Math.sin(k / 1.8 + i) * sway}px, ${H + 10 - (k / 12) * (H + size + 40)}px) rotate(${Math.sin(k / 2 + i) * 22}deg)` })), { duration: 1700 + Math.random() * 1100, delay: Math.random() * 500, fill: "both", easing: "ease-in" }).finished.then(() => el.remove(), () => el.remove());
  }
}
