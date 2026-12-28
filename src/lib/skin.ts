import { create } from "zustand";

/** Ways the app can look. Each phone picks its own. Charm is the app’s design. Original is plain globals.css; the others add a file in app/skins. */
export const SKINS = [
  { id: "charm", name: "Charm", bar: "#9cbcff" },
  { id: "original", name: "Original", bar: "#faf8f5" },
  { id: "boutique", name: "Boutique", bar: "#ffe8dc" },
  { id: "groovy", name: "Groovy", bar: "#fbe8d0" },
  { id: "bloomy", name: "Bloomy", bar: "#fffbb8" },
] as const;
export type Skin = (typeof SKINS)[number]["id"];

// The redesign made Charm the look everyone starts in. A new key puts phones that had tried an older look there too; the older looks are still a tap away.
const KEY = "bloom-look";

/** Runs before the page paints, so a saved look never flashes the wrong one first. */
export const SKIN_SCRIPT = `try{var s=localStorage.getItem("${KEY}"),c=${JSON.stringify(Object.fromEntries(SKINS.map((s) => [s.id, s.bar])))}[s];if(c){document.documentElement.dataset.skin=s;document.querySelector('meta[name="theme-color"]')?.setAttribute("content",c)}}catch(e){}`;

export const useSkin = create<{ skin: Skin; load(): void; choose(s: Skin): void }>((set) => {
  const wear = (skin: Skin) => {
    document.documentElement.dataset.skin = skin;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", SKINS.find((s) => s.id === skin)!.bar);
    set({ skin });
    matchBar();
  };
  return {
    skin: "charm",
    load() {
      let saved: string | null = null;
      try { saved = localStorage.getItem(KEY); } catch { /* private mode: the original it is */ }
      const found = SKINS.find((s) => s.id === saved);
      if (found) wear(found.id);
    },
    choose(skin) {
      try { localStorage.setItem(KEY, skin); } catch { /* lasts until the app closes */ }
      wear(skin);
    },
  };
});

/** Colors the strip behind the phone's clock to match whatever is at the top of the screen.
 * iPhones read that color from a fixed element at the top edge, but only when one appears or leaves, so a short-lived one makes them look again. */
export function matchBar() {
  requestAnimationFrame(() => {
    const root = document.documentElement;
    const tops = root.dataset.skin && root.dataset.skin !== "original" ? [...document.querySelectorAll<HTMLElement>("[data-top]")].filter((e) => e.checkVisibility()) : [];
    const color = tops.length ? getComputedStyle(tops[tops.length - 1]).backgroundColor : "var(--paper)";
    root.style.setProperty("--bar", color);
    const strip = document.createElement("div");
    strip.style.cssText = "position:fixed;inset:0 0 auto;height:16px;z-index:2147483647;pointer-events:none;background:var(--bar)";
    document.body.append(strip);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(strip).backgroundColor);
    requestAnimationFrame(() => requestAnimationFrame(() => strip.remove()));
  });
}
