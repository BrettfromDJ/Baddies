import { create } from "zustand";

/** Ways the app can look. Each phone picks its own. Original is plain globals.css; the others add a file in app/skins. */
export const SKINS = [
  { id: "original", name: "Original", bar: "#faf8f5" },
  { id: "boutique", name: "Boutique", bar: "#ffe8dc" },
] as const;
export type Skin = (typeof SKINS)[number]["id"];

const KEY = "bloom-skin";

/** Runs before the page paints, so a saved look never flashes the wrong one first. */
export const SKIN_SCRIPT = `try{var s=localStorage.getItem("${KEY}"),c=${JSON.stringify(Object.fromEntries(SKINS.map((s) => [s.id, s.bar])))}[s];if(c){document.documentElement.dataset.skin=s;document.querySelector('meta[name="theme-color"]')?.setAttribute("content",c)}}catch(e){}`;

export const useSkin = create<{ skin: Skin; load(): void; choose(s: Skin): void }>((set) => {
  const wear = (skin: Skin) => {
    document.documentElement.dataset.skin = skin;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", SKINS.find((s) => s.id === skin)!.bar);
    set({ skin });
  };
  return {
    skin: "original",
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
