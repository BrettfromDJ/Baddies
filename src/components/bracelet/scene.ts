import {
  CanvasTexture, Color, DirectionalLight, Fog, Group, HemisphereLight, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry, SRGBColorSpace,
  TextureLoader, TorusGeometry, Vector2, Vector3, WebGLRenderer, type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { studio } from "../garden/scene";

/** The circle’s bracelet: its name in letter beads, and the charms you’ve earned hanging from the rest. Turns forever, and always settles with something facing you. */
export interface Hung { id: string; src: string }
interface Item { at: number; body: Object3D; charm?: Mesh }

const COLORS = ["#ff8fd6", "#a98bff", "#9cc4ff", "#ffe14d"];
const TURN = Math.PI * 2;

export class BraceletScene {
  readonly canvas: HTMLCanvasElement;
  /** 0 is the name, then each charm in order. */
  stop = 0;
  private gl: WebGLRenderer;
  private scene = new Scene();
  private cam = new PerspectiveCamera(26, 1, 0.5, 200);
  private ring = new Group();
  private items: Item[] = [];
  private stops: number[] = [];
  private R = 3;
  private spin = 2.6;
  private v = 0;
  private target = 0;
  private sway = 0;
  private swayV = 0;
  private held: { x: number; y: number; moved: number; t: number } | null = null;
  private raf = 0;
  private last = 0;
  private perPx = 0.02;
  private box = new RoundedBoxGeometry(0.92, 0.92, 0.92, 4, 0.2);
  private pony = new LatheGeometry(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI, c = Math.cos(a), s = Math.sin(a); return new Vector2(0.4 * Math.abs(s) ** 0.45 + 0.001, -0.23 * Math.sign(c) * Math.abs(c) ** 0.55); }), 24).rotateZ(Math.PI / 2);
  private ball = new SphereGeometry(0.4, 28, 20);
  private plane = new PlaneGeometry(1, 1);
  private paint = new Map<string, MeshPhysicalMaterial>();
  private pictures = new TextureLoader();
  private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private onStop: (i: number) => void, private onLost: () => void) {
    this.gl = new WebGLRenderer({ antialias: true, alpha: true });
    this.canvas = this.gl.domElement;
    this.canvas.addEventListener("webglcontextlost", () => { if (!this.gone) this.onLost(); });
    const room = new PMREMGenerator(this.gl);
    this.scene.environment = room.fromScene(studio(), 0.035).texture;
    room.dispose();
    const sun = new DirectionalLight("#fff4fb", 1.3);
    sun.position.set(-3, 6, 8);
    this.scene.add(sun, new HemisphereLight("#ffffff", "#d9b8ff", 0.5), this.ring);
    if (this.calm) this.spin = 0;
  }

  private mat(color: string) {
    let m = this.paint.get(color);
    if (!m) this.paint.set(color, (m = new MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.75 })));
    return m;
  }
  private letter(ch: string) {
    const c = document.createElement("canvas"), g = c.getContext("2d")!, emoji = /\p{Extended_Pictographic}/u.test(ch);
    c.width = c.height = 128;
    g.font = `800 ${emoji ? 74 : 86}px "Archivo Variable", system-ui, sans-serif`;
    g.fillStyle = "#48189a"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    const m = g.measureText(ch);
    g.fillText(ch, 64, 64 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const map = new CanvasTexture(c);
    map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
    const bead = new Group(), face = new Mesh(this.plane, new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    face.scale.setScalar(0.74); face.position.z = 0.468;
    bead.add(new Mesh(this.box, this.mat("#efe0ff")), face);
    return bead;
  }
  private flower() {
    const f = new Group();
    for (let i = 0; i < 5; i++) { const p = new Mesh(this.ball, this.mat("#f6dcff")), a = (i / 5) * TURN + Math.PI / 2; p.scale.set(0.62, 0.62, 0.42); p.position.set(Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0); f.add(p); }
    const mid = new Mesh(this.ball, this.mat("#ffd60a"));
    mid.scale.set(0.42, 0.42, 0.42); mid.position.z = 0.09; f.add(mid);
    return f;
  }

  /** Strings the beads. Fog matches the page, so the far side fades into it. */
  set(name: string, charms: Hung[], paper: string) {
    this.wipe();
    const parts: { w: number; body: Object3D; hung?: Hung }[] = [];
    let n = 0;
    const pony = () => { parts.push({ w: 0.48, body: new Mesh(this.pony, this.mat(COLORS[n++ % COLORS.length])) }); };
    const pearl = (hung?: Hung) => { const b = new Mesh(this.ball, this.mat("#e2cbff")); parts.push({ w: 0.8, body: b, hung }); };
    const flower = () => { parts.push({ w: 1.02, body: this.flower() }); };
    for (const { segment: s } of new Intl.Segmenter().segment(name.trim().normalize("NFC"))) s.trim() ? parts.push({ w: 0.95, body: this.letter(s.toLocaleUpperCase()) }) : pony();
    const wide = parts.reduce((a, p) => a + p.w, 0);
    flower();
    for (const c of charms) { pony(); pony(); pearl(c); pony(); }
    // Enough beads to go around a wrist, whatever the name.
    const length = () => parts.reduce((a, p) => a + p.w, 0);
    while (length() < Math.max(18.5, wide * 1.7)) { pony(); pony(); pearl(); pony(); if (length() < 17) flower(); }
    pony(); flower();
    const total = length();
    this.R = total / TURN;
    let s = -wide / 2;
    this.stops = [0];
    for (const p of parts) {
      const item: Item = { at: ((s + p.w / 2) / total) * TURN, body: p.body };
      s += p.w;
      this.ring.add(p.body);
      if (p.hung) {
        const m = new MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 }), charm = new Mesh(this.plane, m);
        this.pictures.load(p.hung.src, (map) => { map.colorSpace = SRGBColorSpace; map.anisotropy = 8; m.map = map; m.opacity = 1; m.needsUpdate = true; this.wake(); });
        // Turns from its top, like something hanging.
        charm.geometry = this.plane.clone().translate(0, -0.47, 0); charm.scale.setScalar(2.1); charm.renderOrder = 2;
        item.charm = charm;
        this.ring.add(charm);
        this.stops.push(item.at);
      }
      this.items.push(item);
    }
    this.ring.add(new Mesh(new TorusGeometry(this.R, 0.05, 8, 160).rotateX(Math.PI / 2), this.mat("#ffffff")));
    this.scene.fog = new Fog(new Color(paper), 1, 2);
    this.stop = Math.min(this.stop, this.stops.length - 1);
    this.target = this.near(-this.stops[this.stop], this.spin);
    if (this.calm) this.spin = this.target;
    this.frameUp();
    this.onStop(this.stop);
    this.wake();
  }
  private wipe() {
    this.ring.traverse((o) => { const m = (o as Mesh).material; if (m instanceof MeshBasicMaterial) { m.map?.dispose(); m.dispose(); } });
    this.ring.clear(); this.items = [];
  }

  size(w: number, h: number) {
    this.gl.setPixelRatio(Math.min(2.5, devicePixelRatio));
    this.gl.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.frameUp();
    this.wake();
  }
  private frameUp() {
    // The whole loop fits, up to a point. A bigger bracelet reaches past the sides instead of shrinking.
    const R = this.R, wide = Math.min(11.5, 2 * R + 1.4), d = wide / 2 / (Math.tan((this.cam.fov * Math.PI) / 360) * this.cam.aspect);
    const up = Math.asin(Math.min(0.62, (3.1 * (d + 2 * R)) / (2 * R * d)));
    this.cam.position.set(0, Math.sin(up) * d, R + Math.cos(up) * d);
    this.cam.lookAt(new Vector3(0, 0.35, R));
    this.cam.updateProjectionMatrix();
    this.perPx = wide / Math.max(1, this.canvas.clientWidth);
    if (this.scene.fog) { const f = this.scene.fog as Fog; f.near = d + 0.3; f.far = d + R * 3.1; }
  }

  /** The same facing as `to`, but the turn of it closest to `from`. */
  private near(to: number, from: number) { return to + Math.round((from - to) / TURN) * TURN; }
  private settle(guess: number) {
    let best = 0, gap = Infinity;
    this.stops.forEach((a, i) => { const g = Math.abs(this.near(-a, guess) - guess); if (g < gap) { gap = g; best = i; } });
    this.go(best, guess);
  }
  /** Turns to a stop, the short way around. */
  go(i: number, from = this.spin) {
    const n = this.stops.length;
    this.stop = ((i % n) + n) % n;
    this.target = this.near(-this.stops[this.stop], from);
    if (this.calm) { this.spin = this.target; this.v = 0; }
    this.onStop(this.stop);
    this.wake();
  }

  down(e: PointerEvent) { this.held = { x: e.clientX, y: e.clientY, moved: 0, t: e.timeStamp }; this.v = 0; this.wake(); }
  move(e: PointerEvent) {
    const h = this.held;
    if (!h) return;
    const dx = e.clientX - h.x, by = (dx * this.perPx) / this.R, dt = Math.max(0.004, (e.timeStamp - h.t) / 1000);
    this.spin += by; this.v = this.v * 0.5 + (by / dt) * 0.5;
    h.x = e.clientX; h.moved += Math.abs(dx); h.t = e.timeStamp;
    this.wake();
  }
  /** Lets go. A flick carries on and lands on a charm; a tap picks one. Says whether the thing already in front was tapped. */
  up(e: PointerEvent): boolean {
    const h = this.held;
    this.held = null;
    if (!h) return false;
    if (e.type !== "pointerup" || h.moved > 6) {
      if (e.timeStamp - h.t > 90) this.v = 0;
      this.settle(this.spin + this.v * 0.4);
      return false;
    }
    const b = this.canvas.getBoundingClientRect(), p = new Vector3();
    let best = -1, gap = b.width * 0.14, i = 0;
    for (const it of this.items) {
      if (!it.charm) continue;
      i++;
      if (Math.cos(it.at + this.spin) < 0.3) continue;
      p.copy(it.charm.position); p.y -= 0.85; p.project(this.cam);
      const g = Math.hypot(((p.x + 1) / 2) * b.width + b.left - e.clientX, ((1 - p.y) / 2) * b.height + b.top - e.clientY);
      if (g < gap) { gap = g; best = i; }
    }
    if (best < 0) { this.settle(this.spin); return this.stop === 0; }
    const same = best === this.stop;
    this.go(best);
    return same;
  }

  private awake = false;
  private gone = false;
  /** Whether it’s on screen. Nothing is drawn while it isn’t, or once it has come to rest. */
  show(on: boolean) { this.awake = on; if (on) this.wake(); else { cancelAnimationFrame(this.raf); this.raf = 0; } }
  private wake() { if (!this.raf && this.awake && !this.gone) { this.last = performance.now(); this.raf = requestAnimationFrame(this.step); } }
  private step = (now: number) => {
    let left = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    for (; left > 0; left -= 0.008) {
      const dt = Math.min(0.008, left);
      if (!this.held) { this.v += ((this.target - this.spin) * 34 - this.v * 9.5) * dt; this.spin += this.v * dt; }
      // The charms trail behind the turn, then swing to a stop.
      const pull = this.calm ? 0 : Math.max(-0.7, Math.min(0.7, -this.v * this.R * 0.07));
      this.swayV += ((pull - this.sway) * 60 - this.swayV * 4.2) * dt; this.sway += this.swayV * dt;
    }
    for (const [i, it] of this.items.entries()) {
      const a = it.at + this.spin, x = this.R * Math.sin(a), z = this.R * Math.cos(a);
      it.body.position.set(x, 0, z); it.body.rotation.y = a;
      if (it.charm) {
        const front = Math.cos(a);
        it.charm.position.set(x, -0.3, z + 0.16);
        it.charm.rotation.set(0, front > 0 ? Math.sin(a) * 0.5 : 0, this.sway * (0.8 + (i % 3) * 0.2));
      }
    }
    this.gl.render(this.scene, this.cam);
    const still = !this.held && Math.abs(this.v) < 0.0008 && Math.abs(this.target - this.spin) < 0.0004 && Math.abs(this.sway) < 0.0015 && Math.abs(this.swayV) < 0.004;
    this.raf = still ? 0 : requestAnimationFrame(this.step);
  };
  end() { this.gone = true; cancelAnimationFrame(this.raf); this.wipe(); this.scene.environment?.dispose(); this.gl.dispose(); this.gl.forceContextLoss(); this.canvas.remove(); }
}
