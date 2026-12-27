import * as THREE from "three";

type Shape = "jar" | "bottle";
const GOLD = 0xd9a441;

/** Flat artwork for one full turn of the pack. */
function drawLabel(shape: Shape) {
  const w = 3000, h = shape === "jar" ? 306 : 1520, c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!, cx = w / 2, cut = h * .435;
  g.fillStyle = "#120f0d"; g.fillRect(0, 0, w, h);
  if (shape === "bottle") { g.fillStyle = "#68791c"; g.fillRect(0, cut, w, h - cut); }
  const gold = g.createLinearGradient(cx - 420, 0, cx + 420, 0);
  gold.addColorStop(0, "#c48a2e"); gold.addColorStop(.45, "#f7dc93"); gold.addColorStop(1, "#c9902f");
  const text = (s: string, y: number, size: number, fill: string | CanvasGradient, sp = 0) => {
    g.font = `600 ${size}px Cinzel, Georgia, serif`; g.fillStyle = fill; g.textAlign = "center"; g.textBaseline = "middle"; (g as any).letterSpacing = sp + "px"; g.fillText(s, cx + sp / 2, y);
  };
  if (shape === "jar") { text("ROYAL RONDY", h * .36, 84, gold, 6); text("BEE VENOM CREAM", h * .72, 42, gold, 5); }
  else { text("ROYAL", h * .16, 148, gold, 8); text("RONDY", h * .275, 148, gold, 8); text("BEE VENOM", h * .63, 88, "#fff", 3); text("MASSAGE OIL", h * .72, 88, "#fff", 3); }
  return new THREE.CanvasTexture(c);
}

/** Soft boxes in a dark room: what makes black glass and gold read as such. */
function studio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x0b0907);
  const box = (x: number, y: number, z: number, w: number, h: number, c: number, i: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(-6, 2, 3, 1.6, 9, 0xfff1d6, 9); box(6, 1, 2, 1, 9, 0xffc66b, 9); box(0, 7, 1, 8, 4, 0xfff4e0, 5); box(2.5, 1.5, 8, 2, 5, 0xffe2b0, 1.6); box(0, -5, 3, 9, 3, 0xc98a2b, .8);
  const p = new THREE.PMREMGenerator(renderer), env = p.fromScene(s, .03).texture; p.dispose(); return env;
}
const lathe = (pts: number[][], mat: THREE.Material) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 128), mat);

function build(shape: Shape, label: THREE.Texture) {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0d0b0a, roughness: .14, clearcoat: 1, clearcoatRoughness: .04 });
  const gold = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: .2 });
  const wrap = (r: number, h: number, y: number) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 128, 1, true), new THREE.MeshPhysicalMaterial({ map: label, roughness: .42, clearcoat: .35, clearcoatRoughness: .3 }));
    m.position.y = y + h / 2; m.rotation.y = Math.PI; g.add(m);
  };
  const ring = (r: number, y: number, h: number) => g.add(lathe([[r - .02, y], [r + .008, y + .006], [r + .008, y + h - .006], [r - .02, y + h]], gold));
  if (shape === "jar") {
    const R = 1.42;
    g.add(lathe([[0, 0], [R - .1, 0], [R - .02, .04], [R, .12], [R, 1.4], [R - .05, 1.47], [R - .12, 1.5], [0, 1.5]], glass));
    wrap(R + .004, .914, .25); ring(R + .006, .19, .06); ring(R + .006, 1.164, .06);
    g.add(lathe([[R - .1, 1.5], [R - .01, 1.52], [R + .01, 1.56], [R + .01, 2.32], [R - .03, 2.4], [R - .12, 2.43], [0, 2.43]], glass));
    const hex = new THREE.Mesh(new THREE.RingGeometry(.86, .885, 6), gold); hex.rotation.x = -Math.PI / 2; hex.position.y = 2.434; g.add(hex);
    g.children.forEach((m) => (m.position.y -= 1.21));
  } else {
    const R = .62;
    g.add(lathe([[0, 0], [R - .06, 0], [R - .01, .03], [R, .09], [R, 2.28], [R - .03, 2.37], [R - .08, 2.4], [0, 2.4]], glass));
    wrap(R + .004, 1.9746, .234); ring(R - .005, 2.38, .1);
    g.add(lathe([[R - .02, 2.48], [R - .005, 2.49], [R - .005, 3.4], [R - .03, 3.42], [0, 3.42]], glass));
    g.add(lathe([[R - .11, 3.42], [R - .16, 3.72], [R - .2, 3.77], [0, 3.78]], new THREE.MeshPhysicalMaterial({ color: 0x1c2633, roughness: .3, clearcoat: .6 })));
    const cap = lathe([[R - .01, 3.42], [R - .015, 3.8], [R - .04, 3.85], [R - .09, 3.87], [0, 3.87]], new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .17, roughness: .04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); g.add(cap);
    g.children.forEach((m) => (m.position.y -= 1.93));
  }
  return g;
}

export async function mountViewer(canvas: HTMLCanvasElement, shape: Shape, opts: { still?: boolean } = {}) {
  await Promise.race([document.fonts.load("600 60px Cinzel", "ROYAL"), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  const label = drawLabel(shape);
  label.colorSpace = THREE.SRGBColorSpace; label.anisotropy = 8;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: !!opts.still });
  renderer.setPixelRatio(opts.still ? 1 : Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(); scene.environment = studio(renderer);
  const pack = build(shape, label); scene.add(pack);
  const cam = new THREE.PerspectiveCamera(24, 1, .1, 50);
  let turn = shape === "jar" ? -.06 : .02, tilt = shape === "jar" ? .2 : .07, vel = 0, raf = 0, down: number[] | null = null, touched = false, seen = false;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = turn, t0 = performance.now();
  const draw = () => {
    pack.rotation.y = turn; if (!opts.still) pack.position.y = .1;
    const d = opts.still ? (shape === "jar" ? 9 : 10) : shape === "jar" ? 9.6 : 11.6; cam.position.set(0, Math.sin(tilt) * d, Math.cos(tilt) * d); cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
  };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.zoom = Math.min(1, w / h / .95); cam.updateProjectionMatrix(); draw();
  };
  const loop = () => {
    raf = 0;
    if (!touched && !reduce) turn = start + Math.sin((performance.now() - t0) / 2600) * .42;
    else if (!down) { turn += vel; vel *= .94; }
    draw(); kick();
  };
  const kick = () => { if (!raf && seen && ((!touched && !reduce) || down || Math.abs(vel) > .0005)) raf = requestAnimationFrame(loop); };
  size();
  if (opts.still) return { dispose() {} };
  const ro = new ResizeObserver(size); ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); else { cancelAnimationFrame(raf); raf = 0; } }); io.observe(canvas);
  const pd = (e: PointerEvent) => { touched = true; down = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); kick(); };
  const pm = (e: PointerEvent) => { if (!down) return; vel = (e.clientX - down[0]) * .009; turn += vel; tilt = Math.max(-.1, Math.min(.75, tilt + (e.clientY - down[1]) * .004)); down = [e.clientX, e.clientY]; };
  const pu = () => { down = null; kick(); };
  const key = (e: KeyboardEvent) => { const d = { ArrowLeft: -.25, ArrowRight: .25 }[e.key]; if (d) { e.preventDefault(); touched = true; turn += d; draw(); } };
  canvas.addEventListener("pointerdown", pd); canvas.addEventListener("pointermove", pm); canvas.addEventListener("pointerup", pu); canvas.addEventListener("pointercancel", pu); canvas.addEventListener("keydown", key);
  return { dispose() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); renderer.dispose(); canvas.removeEventListener("pointerdown", pd); canvas.removeEventListener("pointermove", pm); canvas.removeEventListener("pointerup", pu); canvas.removeEventListener("pointercancel", pu); canvas.removeEventListener("keydown", key); } };
}
