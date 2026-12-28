import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, HemisphereLight, InstancedMesh, LatheGeometry, Matrix4, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, PMREMGenerator, Quaternion, Scene, Vector2, Vector3, WebGLRenderer,
} from "three";
import type { GardenPlan, Plant } from "@/lib/garden";
import packed from "./models.json";

/** Draws the garden live. The flowers are modeled in Blender (blender/garden.py); this places, lights and moves them. */
type Name = keyof typeof packed;
const BIG = new Set(["bigbud", "heartbell", "starlily", "moonpearl", "sunburst", "candyrose", "blossomtree"]);

function unpack(name: Name) {
  const { p, n, c, i } = packed[name];
  const raw = (s: string) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0)).buffer;
  const g = new BufferGeometry(), pos = new Int16Array(raw(p)), col = new Uint8Array(raw(c)), color = new Color();
  g.setAttribute("position", new BufferAttribute(Float32Array.from(pos, (v) => v / 8000), 3));
  g.setAttribute("normal", new BufferAttribute(Float32Array.from(new Int8Array(raw(n)), (v) => v / 127), 3));
  const lin = new Float32Array(col.length);
  for (let k = 0; k < col.length; k += 3) color.setRGB(col[k] / 255, col[k + 1] / 255, col[k + 2] / 255).convertSRGBToLinear().toArray(lin, k);
  g.setAttribute("color", new BufferAttribute(lin, 3));
  g.setIndex(new BufferAttribute(new Uint16Array(raw(i)), 1));
  return g;
}

/** The same soft studio the charms are lit in: a lilac room with big white, pink and blue lights. */
export function studio() {
  const s = new Scene();
  const box = (color: string, power: number, size: [number, number, number], at: [number, number, number]) => {
    const m = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: power > 1 ? DoubleSide : BackSide }));
    m.position.set(...at);
    s.add(m);
  };
  box("#e9dcff", 0.72, [20, 20, 20], [0, 0, 0]);
  box("#ffffff", 9, [6, 0.2, 4], [-3, 8, 5]);
  box("#ffc4ee", 5, [0.2, 6, 3], [9, 2, 2]);
  box("#bcd4ff", 5, [0.2, 6, 3], [-9, 1, 1]);
  box("#ffffff", 4, [7, 2, 0.2], [0, 5, -9]);
  return s;
}

const ease = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const hash = (a: number) => { const v = Math.sin(a * 91.7) * 43758.5; return v - Math.floor(v); };

export class GardenScene {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGLRenderer;
  private scene = new Scene();
  private cam = new PerspectiveCamera(30, 1, 0.5, 400);
  private meshes = new Map<string, { mesh: InstancedMesh; plants: Plant[] }>();
  private shapes = new Map<string, BufferGeometry>();
  private petal: MeshPhysicalMaterial;
  private soil: MeshPhysicalMaterial;
  private shade: MeshBasicMaterial;
  private wind = { value: 0 };
  private island?: Mesh;
  private shadows?: InstancedMesh;
  private extras: InstancedMesh[] = [];
  private plan?: GardenPlan;
  private births = new Map<string, number>();
  private view = { x: 0, z: 0, dist: 20, yaw: 0.5, tilt: 0.72 };
  private goal = { x: 0, z: 0, dist: 20 };
  private spinV = 0;
  private raf = 0;
  private last = 0;
  private picked = "";
  private pickedAt = 0;
  private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Phones sometimes take the 3D canvas back. The next look then starts over. */
  lost = false;

  constructor() {
    this.gl = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
    this.canvas = this.gl.domElement;
    this.canvas.addEventListener("webglcontextlost", () => { this.lost = true; });
    const room = new PMREMGenerator(this.gl);
    this.scene.environment = room.fromScene(studio(), 0.035).texture;
    room.dispose();
    this.petal = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.76 });
    this.soil = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 0.62 });
    // Taller parts bend more, and each flower leans on its own beat.
    this.petal.onBeforeCompile = (s) => {
      s.uniforms.wind = this.wind;
      s.vertexShader = `uniform float wind;\n${s.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float bend = position.y * position.y * 0.045;
          transformed.x += sin(wind * 1.3 + instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.35) * bend;
          transformed.z += cos(wind * 1.05 + instanceMatrix[3].z * 0.7) * bend * 0.7;
        #endif`);
      // On shapes this simple, edges can be shaded as if they faced away, which draws a dark rim. Turn those back toward the camera.
      s.fragmentShader = s.fragmentShader.replace("#include <clearcoat_normal_fragment_maps>", `#include <clearcoat_normal_fragment_maps>
        vec3 toEye = normalize(vViewPosition);
        normal = normalize(normal + toEye * max(0.0, 0.3 - dot(normal, toEye)));
        clearcoatNormal = normal;`);
    };
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(70,40,140,.5)"); r.addColorStop(0.5, "rgba(70,40,140,.2)"); r.addColorStop(1, "rgba(70,40,140,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    this.shade = new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false });
    const sun = new DirectionalLight("#fff4fb", 1.5);
    sun.position.set(-4, 9, 6);
    this.scene.add(sun, new HemisphereLight("#ffffff", "#d9b8ff", 0.55));
  }

  private shape(name: Name) {
    let g = this.shapes.get(name);
    if (!g) this.shapes.set(name, (g = unpack(name)));
    return g;
  }
  private ground(x: number, z: number) { const R = this.plan!.radius; return R * 0.075 * (1 - Math.min(1, (x * x + z * z) / (R * R))); }

  private place(p: Plant, now: number, out: Matrix4) {
    const born = this.births.get(p.key);
    let s = p.size;
    if (born !== undefined) { const t = Math.max(0, Math.min(1, (now - born) / 900)); s *= t ? Math.max(0.001, ease(t)) : 0.001; if (t === 1) { this.births.delete(p.key); if (this.shadows) this.shadow(p, this.plan!.plants.indexOf(p), now); } }
    let hop = 0, squash = 1;
    if (p.key === this.picked) { const t = (now - this.pickedAt) / 620; if (t < 1) { hop = Math.sin(t * Math.PI) * 0.3; squash = 1 + Math.sin(t * Math.PI * 3) * 0.16 * (1 - t); } }
    out.compose(new Vector3(p.x, this.ground(p.x, p.z) + hop, p.z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), p.turn), new Vector3(s / Math.sqrt(squash), s * squash, s / Math.sqrt(squash)));
  }

  /** A soft shadow under each plant, growing along with it. */
  private shadow(p: Plant, i: number, now: number) {
    const born = this.births.get(p.key), t = born === undefined ? 1 : Math.max(0.001, Math.min(1, (now - born) / 900));
    const r = t * (BIG.has(p.kind) ? 0.95 : p.kind === "bud" ? 0.26 : 0.46);
    this.shadows!.setMatrixAt(i, new Matrix4().makeScale(r, 1, r).setPosition(p.x, this.ground(p.x, p.z) + 0.03, p.z));
  }

  /** Lays out the garden. Plants added since `since` grow in one after another. */
  set(plan: GardenPlan, since: string | null) {
    const grew = this.plan?.radius !== plan.radius, before = new Set(this.plan?.plants.map((p) => `${p.key}|${p.kind}`));
    const again = this.plan !== undefined;
    this.plan = plan;
    if (grew) this.build(plan.radius);
    const fresh = this.calm ? [] : plan.plants.filter((p) => p.at && (again ? !before.has(`${p.key}|${p.kind}`) : since !== null && p.at > since)).sort((a, b) => a.at.localeCompare(b.at));
    const start = performance.now() + (again ? 150 : 900), gap = Math.min(260, 3200 / (fresh.length || 1));
    fresh.forEach((p, i) => this.births.set(p.key, start + i * gap));

    for (const { mesh } of this.meshes.values()) { this.scene.remove(mesh); mesh.dispose(); }
    this.meshes.clear();
    const m = new Matrix4(), kinds = new Map<string, Plant[]>();
    for (const p of plan.plants) kinds.set(p.kind, [...(kinds.get(p.kind) ?? []), p]);
    for (const [kind, plants] of kinds) {
      const mesh = new InstancedMesh(this.shape(kind as Name), this.petal, plants.length);
      mesh.frustumCulled = false;
      this.meshes.set(kind, { mesh, plants });
      this.scene.add(mesh);
      plants.forEach((p, i) => { this.place(p, performance.now(), m); mesh.setMatrixAt(i, m); });
    }
    if (this.shadows) { this.scene.remove(this.shadows); this.shadows.dispose(); }
    this.shadows = new InstancedMesh(new CircleGeometry(1, 16).rotateX(-Math.PI / 2), this.shade, plan.plants.length);
    this.shadows.frustumCulled = false;
    this.shadows.renderOrder = 1;
    plan.plants.forEach((p, i) => this.shadow(p, i, performance.now()));
    this.scene.add(this.shadows);
    return fresh.length;
  }

  private build(R: number) {
    if (this.island) { this.scene.remove(this.island); this.island.geometry.dispose(); }
    for (const e of this.extras) { this.scene.remove(e); e.dispose(); }
    const line: [number, number, string][] = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14; line.push([R * t, R * 0.075 * (1 - t * t), i > 12 ? "#7fdf9c" : i > 9 ? "#8ee8a6" : "#9cefb0"]); }
    const lip = Math.min(1.1, R * 0.2);
    for (let i = 1; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2 + 0.5); line.push([R + Math.sin(a) * lip * 0.55, -lip * 0.5 * (1 - Math.cos(a)), i < 4 ? "#6fd696" : "#d99df2"]); }
    line.push([R * 0.86, -lip * 0.5 - R * 0.13, "#d9a6f5"], [R * 0.6, -lip * 0.5 - R * 0.27, "#ef9fe6"], [R * 0.3, -lip * 0.5 - R * 0.36, "#ff9ade"], [0.001, -lip * 0.5 - R * 0.39, "#ff93d8"]);
    const g = new LatheGeometry(line.map(([x, y]) => new Vector2(x, y)), 96), pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), row = i % line.length, a = Math.atan2(z, x), out = row > 11 ? 1 + 0.028 * Math.cos(a * 9) : 1;
      pos.setX(i, x * out); pos.setZ(i, z * out);
      c.set(line[row][2]).toArray(col, i * 3);
    }
    g.setAttribute("color", new BufferAttribute(col, 3));
    g.computeVertexNormals();
    this.soil.side = DoubleSide;
    this.island = new Mesh(g, this.soil);
    this.scene.add(this.island);
    // Grass and a few mushrooms around the edge.
    const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0);
    const scatter = (name: Name, n: number, size: number, from: number, seed: number) => {
      const mesh = new InstancedMesh(this.shape(name), this.petal, n);
      for (let i = 0; i < n; i++) {
        const a = (i + hash(i + seed) * 0.8) * ((Math.PI * 2) / n), r = R - from * (0.25 + hash(i * 3 + seed) * 0.75), x = r * Math.cos(a), z = r * Math.sin(a), s = size * (0.75 + hash(i * 7 + seed) * 0.5);
        mesh.setMatrixAt(i, m.compose(new Vector3(x, this.ground(x, z) - 0.02, z), q.setFromAxisAngle(up, a * 3), new Vector3(s, s, s)));
      }
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      return mesh;
    };
    this.extras = [scatter("tuft", Math.round(R * 9), 1.5, 0.75, 1), scatter("shroom", Math.max(3, Math.round(R * 0.9)), 1.15, 0.4, 5)];
  }

  /** `below` is how much of the bottom is covered, so the garden sits in the space above it. */
  size(w: number, h: number, below = 0) {
    // A very full garden is drawn a little softer, to keep it smooth on older phones.
    this.gl.setPixelRatio(Math.min((this.plan?.plants.length ?? 0) > 700 ? 1.6 : 2, devicePixelRatio));
    this.gl.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.setViewOffset(w, h, 0, below / 2, w, h);
    this.cam.updateProjectionMatrix();
  }
  /** How far back the camera stands to fit something this wide. */
  private fit(r: number) { const half = Math.tan((this.cam.fov * Math.PI) / 360); return (r * 1.16) / (half * Math.min(1, this.cam.aspect * 1.02)) + r * 0.35; }
  get whole() { return this.fit(this.plan!.radius); }
  /** Moves to the whole island, or in close on one spot. */
  look(at: { x: number; z: number; r: number } | null, now = false) {
    this.goal = at ? { x: at.x, z: at.z, dist: Math.min(this.whole, this.fit(at.r)) } : { x: 0, z: 0, dist: this.whole };
    if (now || this.calm) Object.assign(this.view, this.goal);
  }

  private frame(now: number) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.calm) this.wind.value += dt;
    const k = 1 - Math.exp(-dt * 5), v = this.view, m = new Matrix4();
    v.x += (this.goal.x - v.x) * k; v.z += (this.goal.z - v.z) * k; v.dist += (this.goal.dist - v.dist) * k;
    v.yaw += this.spinV * dt; this.spinV *= Math.exp(-dt * 2.4);
    if (!this.calm && !this.held.size && Math.abs(this.spinV) < 0.05) v.yaw += dt * 0.05;
    if (this.births.size) {
      this.plan!.plants.forEach((p, i) => { if (this.births.has(p.key)) this.shadow(p, i, now); });
      this.shadows!.instanceMatrix.needsUpdate = true;
    }
    for (const { mesh, plants } of this.meshes.values()) {
      let moved = false;
      plants.forEach((p, i) => { if (this.births.has(p.key) || p.key === this.picked) { this.place(p, now, m); mesh.setMatrixAt(i, m); moved = true; } });
      if (moved) mesh.instanceMatrix.needsUpdate = true;
    }
    this.draw();
  }
  private draw() {
    const v = this.view, y = this.ground(v.x, v.z) + Math.min(1.1, v.dist * 0.03);
    this.cam.position.set(v.x + Math.sin(v.yaw) * Math.cos(v.tilt) * v.dist, y + Math.sin(v.tilt) * v.dist, v.z + Math.cos(v.yaw) * Math.cos(v.tilt) * v.dist);
    this.cam.lookAt(v.x, y, v.z);
    this.gl.render(this.scene, this.cam);
  }
  start() {
    if (this.raf) return;
    this.last = performance.now();
    const step = (t: number) => { this.raf = requestAnimationFrame(step); if (!document.hidden) this.frame(t); };
    this.raf = requestAnimationFrame(step);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }

  /** A still picture of the whole garden, copied onto a plain canvas. */
  snapshot(to: HTMLCanvasElement, w: number, h: number) {
    const dpr = Math.min(2, devicePixelRatio);
    this.size(w, h, h * 0.13);
    this.births.clear();
    this.look(null, true);
    Object.assign(this.view, { yaw: 0.5, tilt: 0.6, dist: this.view.dist * 0.77 });
    this.draw();
    to.width = w * dpr; to.height = h * dpr;
    to.getContext("2d")!.drawImage(this.canvas, 0, 0, to.width, to.height);
  }

  // Fingers
  private held = new Map<number, { x: number; y: number }>();
  private travel = 0;
  down(e: PointerEvent) { this.held.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (this.held.size === 1) this.travel = 0; this.spinV = 0; }
  move(e: PointerEvent) {
    const was = this.held.get(e.pointerId);
    if (!was) return;
    const at = { x: e.clientX, y: e.clientY }, other = [...this.held].find(([id]) => id !== e.pointerId)?.[1];
    this.held.set(e.pointerId, at);
    const dx = at.x - was.x, dy = at.y - was.y;
    this.travel += Math.abs(dx) + Math.abs(dy);
    if (other) {
      const k = Math.hypot(at.x - other.x, at.y - other.y) / (Math.hypot(was.x - other.x, was.y - other.y) || 1);
      this.zoom(1 / k);
      // Two fingers also slide the garden along.
      const s = (this.view.dist * 0.0011), c = Math.cos(this.view.yaw), n = Math.sin(this.view.yaw);
      this.slide(-(dx * c + dy * n) * s / 2, (dx * n - dy * c) * s / 2);
    } else {
      this.view.yaw -= dx * 0.008;
      this.spinV = this.spinV * 0.6 - (dx * 0.008 * 60) * 0.4;
      this.view.tilt = Math.max(0.24, Math.min(1.25, this.view.tilt + dy * 0.005));
    }
  }
  up(e: PointerEvent) { this.held.delete(e.pointerId); }
  zoom(k: number) { this.view.dist = this.goal.dist = Math.max(4.5, Math.min(this.whole * 1.25, this.goal.dist * k)); }
  private slide(x: number, z: number) {
    const R = this.plan!.radius, nx = this.goal.x + x, nz = this.goal.z + z, far = Math.hypot(nx, nz), f = far > R ? R / far : 1;
    this.view.x = this.goal.x = nx * f; this.view.z = this.goal.z = nz * f;
  }

  /** The plant under a tap, if the finger didn’t drag. */
  pick(e: PointerEvent): Plant | null {
    if (this.travel > 10) return null;
    const box = this.canvas.getBoundingClientRect(), v = new Vector3();
    let best: Plant | null = null, near = 34;
    for (const p of this.plan!.plants) {
      const tall = BIG.has(p.kind) ? 1.5 : p.kind === "bud" ? 0.45 : 0.85;
      v.set(p.x, this.ground(p.x, p.z) + tall * p.size, p.z).project(this.cam);
      const d = Math.hypot(((v.x + 1) / 2) * box.width + box.left - e.clientX, ((1 - v.y) / 2) * box.height + box.top - e.clientY) * (BIG.has(p.kind) ? 0.6 : 1) + v.z * 4;
      if (d < near + 4) { near = d; best = p; }
    }
    if (best) { this.picked = best.key; this.pickedAt = performance.now(); this.look({ x: best.x, z: best.z, r: BIG.has(best.kind) ? 2.6 : 1.9 }); }
    return best;
  }
  /** Where to send the petals from. */
  screenOf(p: Plant) { const b = this.canvas.getBoundingClientRect(), v = new Vector3(p.x, this.ground(p.x, p.z) + 0.8, p.z).project(this.cam); return { x: ((v.x + 1) / 2) * b.width + b.left, y: ((1 - v.y) / 2) * b.height + b.top }; }
}

let one: GardenScene | null = null;
/** Phones allow few 3D canvases, so the card and the full view share one. */
export const garden = () => (one && !one.lost ? one : (one = new GardenScene()));
