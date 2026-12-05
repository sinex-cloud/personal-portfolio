// The blueprint world: one road, built as you scroll, with one drawn structure per project.
// Bundle to ../world.js with esbuild (command in README). Needs three@0.187.0.
// Scroll position drives the camera. The demos on the page (canary, steps, gate) drive the structures through "world" events.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MathUtils, AdditiveBlending, Color, Vector3, ColorManagement, LinearSRGBColorSpace,
  BoxGeometry, CylinderGeometry, TorusGeometry, IcosahedronGeometry, OctahedronGeometry, SphereGeometry, RingGeometry, ConeGeometry, EdgesGeometry,
  BufferGeometry, BufferAttribute, MeshBasicMaterial, ShaderMaterial, LineSegments, Sprite, SpriteMaterial, CanvasTexture,
  CatmullRomCurve3, DoubleSide,
} from "three";

ColorManagement.enabled = false; // flat, unlit drawing: the colours below are exactly what shows on screen

const COL = { ln: 0xd4e8ff, dim: 0x6f9fd6, hi: 0xffd84d, pen: 0xff7a66, ok: 0x7cf2c0, fill: 0x1d63b8 };
const sm = (a, b, t) => { const x = MathUtils.clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const lerp = MathUtils.lerp;

// Every line in the scene uses one tiny shader: a colour, an opacity, a distance fade and an optional "drawn up to here" cut-off along the road.
function lineMat(color, opacity = 1) {
  return new ShaderMaterial({
    uniforms: { uColor: { value: new Color(color) }, uOpacity: { value: opacity }, uNear: { value: 38 }, uFar: { value: 120 }, uReveal: { value: 2 } },
    vertexShader: "attribute float aT; varying float vD; varying float vT; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; vT = aT; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uColor; uniform float uOpacity; uniform float uNear; uniform float uFar; uniform float uReveal; varying float vD; varying float vT; void main(){ float a = uOpacity * (1.0 - smoothstep(uNear, uFar, vD)); a *= 1.0 - smoothstep(uReveal - 0.012, uReveal, vT); if (a < 0.01) discard; gl_FragColor = vec4(uColor, a); }",
    transparent: true, depthWrite: false,
  });
}

function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.4, "rgba(255,255,255,.3)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new CanvasTexture(c);
}

function textSprite(text, { size = 56, color = "#D4E8FF", font = '800 {s}px "Big Shoulders Display", Impact, sans-serif', w = 512, h = 128, scale = 6 } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const tex = new CanvasTexture(c);
  const draw = () => {
    const g = c.getContext("2d"); g.clearRect(0, 0, w, h);
    g.font = font.replace("{s}", size); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 4); tex.needsUpdate = true;
  };
  draw(); if (document.fonts) document.fonts.ready.then(draw);
  const s = new Sprite(new SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(scale, scale * h / w, 1); return s;
}

export async function start(canvas, { reduce = false, isWide = () => true, onFail = () => {} } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.5, 400);

  // ---- structures: a drawn group with fading line materials ----
  const lineMats = [], fills = [];
  const structs = [];
  const mk = (color, op = 1) => { const m = lineMat(color, op); lineMats.push(m); return m; };
  const edges = (geo, mat) => new LineSegments(new EdgesGeometry(geo), mat);
  const box = (parent, w, h, d, x, y, z, mat, fill = true) => {
    const g = new BoxGeometry(w, h, d), m = edges(g, mat); m.position.set(x, y, z); parent.add(m);
    if (fill) { const f = new Mesh(g, new MeshBasicMaterial({ color: COL.fill, transparent: true, opacity: 0.2, depthWrite: false })); f.position.set(x, y, z); f.userData.base = 0.2; fills.push(f); parent.add(f); }
    return m;
  };
  const cyl = (parent, rt, rb, h, seg, x, y, z, mat) => { const m = edges(new CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); parent.add(m); return m; };
  const struct = (x, z) => { const g = new Group(); g.position.set(x, 0, z); scene.add(g); const s = { g, mats: [], build: 0, set(o) { for (const m of this.mats) m.uniforms.uOpacity.value = m.userData.base * o; for (const f of fills) if (f.parent === g) f.material.opacity = f.userData.base * o; } }; structs.push(s); return s; };
  const addMat = (s, color, op = 1) => { const m = mk(color, op); m.userData.base = op; s.mats.push(m); return m; };

  // ---- the road ----
  const STOPS = [[0, 0], [17, -36], [-9, -76], [15, -116], [-3, -156], [-12, -194], [2, -232]];
  const curve = new CatmullRomCurve3(STOPS.map(([x, z]) => new Vector3(x, 0, z)), false, "catmullrom", 0.5);
  const ts = STOPS.map((_, i) => { // arc-length parameter of each stop
    let best = 0, bd = 1e9; for (let k = 0; k <= 800; k++) { const t = k / 800, p = curve.getPoint(t), d = Math.hypot(p.x - STOPS[i][0], p.z - STOPS[i][1]); if (d < bd) { bd = d; best = t; } } return best;
  });
  const roadMat = mk(COL.ln, 0.9), dashMat = mk(COL.hi, 0.9);
  {
    const N = 900, ptsL = [], ptsR = [], aL = [], aD = [], dash = [];
    const P = [], T = [];
    for (let i = 0; i <= N; i++) { const t = i / N; P.push(curve.getPoint(t)); const tan = curve.getTangent(t); T.push(new Vector3(-tan.z, 0, tan.x).normalize()); }
    const push = (arr, aArr, p, n, w, t) => { arr.push(p.x + n.x * w, 0.02, p.z + n.z * w); aArr.push(t); };
    const L = [], R = [], aLR = [];
    for (let i = 0; i < N; i++) {
      for (const [arr, w] of [[L, -2.2], [R, 2.2]]) { push(arr, aLR, P[i], T[i], w, i / N); push(arr, aLR, P[i + 1], T[i + 1], w, (i + 1) / N); }
      if (i % 8 < 4) { dash.push(P[i].x, 0.02, P[i].z, P[i + 1].x, 0.02, P[i + 1].z); aD.push(i / N, (i + 1) / N); }
    }
    const mkLine = (pos, a, mat) => { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("aT", new BufferAttribute(new Float32Array(a), 1)); const l = new LineSegments(g, mat); l.frustumCulled = false; scene.add(l); };
    // L and R were interleaved into the same arrays per segment: split them back
    const Lp = [], Rp = [], aLp = [], aRp = [];
    for (let i = 0; i < L.length; i += 6) { Lp.push(...L.slice(i, i + 6)); }
    for (let i = 0; i < R.length; i += 6) { Rp.push(...R.slice(i, i + 6)); }
    for (let i = 0; i < Lp.length / 3; i++) { aLp.push(i % 2 ? (Math.floor(i / 2) + 1) / N : Math.floor(i / 2) / N); }
    mkLine(Lp, aLp, roadMat); mkLine(Rp, aLp, roadMat); mkLine(dash, aD, dashMat);
  }

  // ---- 0 hero: the origin marker and the first commit ----
  const S0 = struct(0, 0), m0 = addMat(S0, COL.ln), m0h = addMat(S0, COL.hi);
  for (const r of [3, 4.6, 6.4]) { const ring = edges(new RingGeometry(r - 0.01, r, 64), m0); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; S0.g.add(ring); }
  for (const [a, b] of [[-8, 0, 8, 0], [0, -8, 0, 8]].map((v) => [v.slice(0, 2), v.slice(2)])) { const g = new BufferGeometry().setFromPoints([new Vector3(a[0], 0.03, a[1]), new Vector3(b[0], 0.03, b[1])]); S0.g.add(new LineSegments(g, m0)); }
  const crystal = edges(new IcosahedronGeometry(1.5, 0), m0h); crystal.position.y = 3.6; S0.g.add(crystal);
  [0.4, 1.0, 1.6].forEach((y, i) => { const s = edges(new IcosahedronGeometry(0.28, 0), m0); s.position.set(-4.5, y + 0.3, -1.5); S0.g.add(s); });
  S0.g.add(new LineSegments(new BufferGeometry().setFromPoints([new Vector3(-4.5, 0.3, -1.5), new Vector3(-4.5, 1.9, -1.5)]), m0));

  // ---- 1 EKS: two nodes full of pods, a load balancer arch, a Prometheus eye ----
  const S1 = struct(STOPS[1][0], STOPS[1][1]), m1 = addMat(S1, COL.ln), m1d = addMat(S1, COL.dim);
  box(S1.g, 18, 0.3, 13, 0, 0.15, 0, m1d, false);
  [-4.8, 4.8].forEach((x) => box(S1.g, 7.6, 3.4, 10.6, x, 1.9, 0, m1d));
  box(S1.g, 12, 0.18, 0.18, 0, 4.4, 8, m1); box(S1.g, 0.18, 4.4, 0.18, -6, 2.2, 8, m1); box(S1.g, 0.18, 4.4, 0.18, 6, 2.2, 8, m1);
  const pods = [];
  for (let n = 0; n < 2; n++) for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const g = new Group(), mat = mk(COL.ln, 1); g.position.set((n ? 4.8 : -4.8) + (c ? 1.7 : -1.7), 1.1, (r - 1) * 3.1);
    const b = new BoxGeometry(1.6, 1.6, 1.6); g.add(edges(b, mat)); const f = new Mesh(b, new MeshBasicMaterial({ color: COL.fill, transparent: true, opacity: 0.2, depthWrite: false })); f.userData.base = 0.2; fills.push(f); g.add(f);
    S1.g.add(g); pods.push({ g, mat, k: 0, col: new Color(COL.ln), flash: 0 });
  }
  const eyeMat = mk(COL.hi, 1); const eye = edges(new OctahedronGeometry(1.1, 0), eyeMat); eye.position.set(0, 7, 0); S1.g.add(eye);
  S1.g.add(new LineSegments(new BufferGeometry().setFromPoints([new Vector3(0, 5.8, 0), new Vector3(-4.8, 3.6, 0)]), m1d), new LineSegments(new BufferGeometry().setFromPoints([new Vector3(0, 5.8, 0), new Vector3(4.8, 3.6, 0)]), m1d));
  const eks = { w: 0, state: "failed", t0: 0 };

  // ---- 2 GCP: the five stations of the real run, lit by the scroll story ----
  const S2 = struct(STOPS[2][0], STOPS[2][1]), mDim2 = addMat(S2, COL.dim), mLn2 = addMat(S2, COL.ln);
  const SX = [-9, -4.5, 0, 4.5, 9], stMats = SX.map(() => mk(COL.dim, 1));
  S2.g.scale.setScalar(1.05);
  box(S2.g, 22, 0.15, 0.5, 0, 0.1, 0, mDim2, false);
  SX.forEach((x, i) => box(S2.g, 3, 0.2, 3, x, 0.1, 0, mDim2, false));
  // push: history of commits
  [0.5, 1.1, 1.7].forEach((y) => { const s = edges(new IcosahedronGeometry(0.3, 0), stMats[0]); s.position.set(SX[0], y, 0); S2.g.add(s); });
  // test: gate
  [-1.1, 1.1].forEach((z) => box(S2.g, 0.25, 3, 0.25, SX[1], 1.6, z, stMats[1], false)); box(S2.g, 0.25, 0.25, 2.45, SX[1], 3.1, 0, stMats[1], false);
  // build: ring and posts
  { const r = edges(new TorusGeometry(1.2, 0.08, 6, 10), stMats[2]); r.rotation.x = Math.PI / 2; r.position.set(SX[2], 1.1, 0); S2.g.add(r); }
  [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(([a, b]) => box(S2.g, 0.2, 2.2, 0.2, SX[2] + a, 1.2, b, stMats[2], false));
  // deploy: hub
  cyl(S2.g, 0.8, 0.95, 0.4, 6, SX[3], 0.4, 0, stMats[3]); { const c = edges(new ConeGeometry(0.16, 2, 6), stMats[3]); c.position.set(SX[3], 1.6, 0); S2.g.add(c); }
  // live: two servers
  [[8.2, 1.3], [9.9, -1.3]].forEach(([x, z]) => { box(S2.g, 1.3, 3.2, 1.4, x, 1.8, z, stMats[4]); for (let k = 0; k < 5; k++) box(S2.g, 0.9, 0.14, 0.04, x, 0.7 + k * 0.5, z + 0.72, stMats[4], false); });
  const pk2 = edges(new IcosahedronGeometry(0.45, 0), mk(COL.hi, 1)); pk2.position.set(SX[0], 2.6, 0); S2.g.add(pk2);
  const gcp = { step: 1, pos: -9 };

  // ---- 3 Terraform: a barrier that opens when a person approves, then four modules rise ----
  const S3 = struct(STOPS[3][0], STOPS[3][1]), m3 = addMat(S3, COL.ln), m3d = addMat(S3, COL.dim);
  box(S3.g, 0.9, 5.2, 0.9, -3.6, 2.6, 0, m3); box(S3.g, 0.9, 5.2, 0.9, 3.6, 2.6, 0, m3); box(S3.g, 8.1, 0.5, 0.9, 0, 5.2, 0, m3d);
  const armMat = mk(COL.pen, 1); const armPivot = new Group(); armPivot.position.set(-3.6, 2.2, 1.0); S3.g.add(armPivot);
  { const a = edges(new BoxGeometry(7.2, 0.45, 0.45), armMat); a.position.x = 3.6; armPivot.add(a); }
  const modMats = [0, 1, 2, 3].map(() => mk(COL.dim, 0.35)), mods = new Group(); mods.position.set(0, 0, -9); S3.g.add(mods);
  const modPos = [[-5.5, -1], [-1.8, 1], [1.8, -1], [5.5, 1]];
  cyl(mods, 1.3, 1.3, 2.6, 10, modPos[0][0], 1.3, modPos[0][1], modMats[0]);
  box(mods, 2.4, 2, 2.4, modPos[1][0], 1, modPos[1][1], modMats[1], false);
  { const t = edges(new TorusGeometry(0.9, 0.2, 6, 10), modMats[2]); t.position.set(modPos[2][0] - 0.5, 1.8, modPos[2][1]); mods.add(t); box(mods, 1.8, 0.35, 0.35, modPos[2][0] + 1, 1.8, modPos[2][1], modMats[2], false); }
  cyl(mods, 1.4, 1.4, 1.6, 6, modPos[3][0], 0.8, modPos[3][1], modMats[3]);
  const gate = { approved: false, v: 0 };

  // ---- 4 Experience: three milestone posts, one per internship, oldest first ----
  const S4 = struct(STOPS[4][0], STOPS[4][1]), m4 = addMat(S4, COL.ln), m4h = addMat(S4, COL.hi);
  const years = ["2023", "2024", "2025"], tags = ["Wimbee", "Preventis", "PwC"];
  const yearSprites = years.map((y, i) => {
    const x = -8 + i * 8, z = -i * 2 + 2;
    box(S4.g, 0.4, 5.5 + i * 0.6, 0.4, x, (5.5 + i * 0.6) / 2, z, m4);
    box(S4.g, 4.6, 1.8, 0.3, x, 5.6 + i * 0.6, z, m4h);
    const s = textSprite(y, { size: 78, color: "#FFD84D", scale: 3.2 }); s.position.set(x, 5.9 + i * 0.6, z + 0.2); S4.g.add(s);
    const t = textSprite(tags[i].toUpperCase(), { size: 40, color: "#D4E8FF", font: '500 {s}px "IBM Plex Mono", monospace', scale: 3.4 }); t.position.set(x, 5.05 + i * 0.6, z + 0.2); S4.g.add(t);
    box(S4.g, 1.6, 0.3, 1.6, x, 0.15, z, m4, false); return s;
  });

  // ---- 5 Skills: three crates, a bill of materials ----
  const S5 = struct(STOPS[5][0], STOPS[5][1]), m5 = addMat(S5, COL.ln), m5d = addMat(S5, COL.dim);
  [[-6, 4, 4, "CLOUD"], [0, 3.2, 3.2, "OBSERVE + SECURE"], [6, 2.6, 2.6, "CODE"]].forEach(([x, s, , name], i) => {
    box(S5.g, s, s, s, x, s / 2, 0, m5); box(S5.g, s * 0.62, s * 0.62, s * 0.62, x, s / 2, 0, m5d, false);
    const t = textSprite(name, { size: 44, color: "#D4E8FF", font: '500 {s}px "IBM Plex Mono", monospace', scale: 5 }); t.position.set(x, s + 1, 0); S5.g.add(t);
  });

  // ---- 6 Contact: the end of the road, one server, live ----
  const S6 = struct(STOPS[6][0], STOPS[6][1]), m6 = addMat(S6, COL.ln), m6o = addMat(S6, COL.ok);
  box(S6.g, 2.6, 6.4, 2.6, 0, 3.4, 0, m6);
  for (let k = 0; k < 8; k++) box(S6.g, 1.9, 0.22, 0.05, 0, 0.9 + k * 0.7, 1.33, m6o, false);
  const beacon = edges(new IcosahedronGeometry(0.5, 0), m6o); beacon.position.y = 7.3; S6.g.add(beacon);
  const pingMat = mk(COL.ok, 1), ping = edges(new RingGeometry(1.8, 1.86, 64), pingMat); ping.rotation.x = -Math.PI / 2; ping.position.y = 0.05; S6.g.add(ping);
  const live = textSprite("LIVE", { size: 90, color: "#7CF2C0", scale: 5 }); live.position.set(0, 9.3, 0); S6.g.add(live);

  // ---- the packet that rides ahead of the camera ----
  const packet = new Group(); scene.add(packet);
  const pkMat = mk(COL.hi, 1); packet.add(edges(new IcosahedronGeometry(0.7, 0), pkMat));
  const glow = new Sprite(new SpriteMaterial({ map: glowTexture(), color: COL.hi, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55 })); glow.scale.setScalar(5); packet.add(glow);

  // ---- camera poses, one per section, and the scroll map ----
  const POSE = [
    { yaw: -26, pitch: 22, dist: 30, ty: 4.6, shift: 0.1, ox: 0, oz: -8 },
    { yaw: -28, pitch: 30, dist: 34, ty: 2.2, shift: 0.22, ox: 0, oz: 0 },
    { yaw: 0, pitch: 27, dist: 33, ty: 1.6, shift: 0.2, ox: 0, oz: 0 },
    { yaw: 26, pitch: 28, dist: 32, ty: 2.4, shift: -0.2, ox: 0, oz: -4 },
    { yaw: -20, pitch: 26, dist: 34, ty: 2.8, shift: 0.2, ox: 0, oz: 0 },
    { yaw: 24, pitch: 28, dist: 32, ty: 1.8, shift: -0.2, ox: 0, oz: 0 },
    { yaw: -18, pitch: 22, dist: 26, ty: 3.6, shift: 0.2, ox: 0, oz: 0 },
  ];
  let sections = [], anchors = [], P = 0, camT = 0;
  const measure = () => {
    sections = [...document.querySelectorAll("[data-sheet]")];
    const phone = !isWide();
    anchors = sections.map((el) => { const r = el.getBoundingClientRect(), top = r.top + scrollY, h = r.height; return phone ? { a: top, b: top + Math.min(h * 0.5, innerHeight * 0.6) } : { a: top + h * 0.3, b: top + h * 0.7 }; });
  };
  const pAt = () => {
    if (!anchors.length) return 0;
    const c = scrollY + innerHeight * (isWide() ? 0.5 : 0.3);
    if (c <= anchors[0].b) return 0;
    for (let i = 0; i < anchors.length - 1; i++) if (c < anchors[i + 1].a) return i + sm(anchors[i].b, anchors[i + 1].a, c);
    return anchors.length - 1;
  };

  // ---- size ----
  let W = 1, H = 1, wide = true;
  const resize = () => {
    const w = innerWidth, h = innerHeight;
    if (Math.abs(w - W) < 2 && Math.abs(h - H) < 120 && W > 1) return false; // ignore the address bar growing and shrinking
    W = w; H = h; wide = isWide();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, wide ? 1.5 : 1.25)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.fov = wide ? 35 : 50; camera.updateProjectionMatrix(); return true;
  };

  // ---- demo events ----
  const readDom = () => {
    const cn = document.querySelector("[data-canary]"), g = document.querySelector("[data-gate]"), s = document.querySelector(".step.on");
    if (cn) { const w = parseFloat(cn.querySelector(".cn-canary")?.style.width) || 0; eks.w = w; eks.state = cn.dataset.state || "failed"; }
    if (g) gate.approved = g.dataset.state === "approved";
    if (s) gcp.step = +s.dataset.step;
  };
  readDom();
  let activeUntil = 0, raf = 0, last = performance.now(), vis = true, lost = false;
  const wake = (ms = 1400) => { activeUntil = Math.max(activeUntil, performance.now() + ms); if (!raf && vis && !document.hidden && !lost) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  addEventListener("world", (e) => {
    const d = e.detail;
    if (d.type === "canary") { eks.w = d.w ?? eks.w; if (d.state) { eks.state = d.state; if (d.state === "failed") pods.forEach((p) => (p.flash = 1)); } wake(4000); }
    if (d.type === "step") { gcp.step = d.n; wake(3000); }
    if (d.type === "gate") { gate.approved = d.approved; wake(3500); }
  });

  // ---- camera + per-frame update ----
  let mx = 0, my = 0, smx = 0, smy = 0, introStart = performance.now();
  const camPos = new Vector3(), tgt = new Vector3();
  function draw(now, dt) {
    const ti = now / 1000, k = 1 - Math.exp(-dt * 6);
    const pTarget = reduce ? Math.round(pAt()) : pAt();
    P = reduce ? pTarget : P + (pTarget - P) * (1 - Math.exp(-dt * 5));
    if (!wide) canvas.style.opacity = (0.3 + 0.7 * sm(0.05, 0.7, P)).toFixed(3); // the hero text sits straight on the drawing, so keep it quiet there
    const i0 = Math.min(Math.floor(P), POSE.length - 1), i1 = Math.min(i0 + 1, POSE.length - 1), f = P - i0, e = f * f * (3 - 2 * f);
    const A = POSE[i0], B = POSE[i1];
    const yaw = MathUtils.degToRad(lerp(A.yaw, B.yaw, e) + smx * 5), pitch = MathUtils.degToRad(lerp(A.pitch, B.pitch, e) - smy * 2), dist = lerp(A.dist, B.dist, e) * (wide ? 1 : 1.12);
    const sa = STOPS[i0], sb = STOPS[i1];
    tgt.set(lerp(sa[0], sb[0], e) + lerp(A.ox, B.ox, e), lerp(A.ty, B.ty, e), lerp(sa[1], sb[1], e) + lerp(A.oz, B.oz, e));
    camPos.set(tgt.x + dist * Math.sin(yaw) * Math.cos(pitch), tgt.y + dist * Math.sin(pitch), tgt.z + dist * Math.cos(yaw) * Math.cos(pitch));
    camera.position.copy(camPos); camera.lookAt(tgt);
    const shift = lerp(A.shift, B.shift, e);
    if (wide) camera.setViewOffset(W, H, -shift * W, 0, W, H); else camera.setViewOffset(W, H, 0, 0.27 * H, W, H);

    // the road is drawn ahead of the camera; on load it draws itself
    camT = lerp(ts[i0], ts[i1], e);
    const intro = reduce ? 1 : sm(0, 2600, now - introStart);
    const reveal = Math.max(camT + 0.2, 0.06 + 0.2 * intro);
    roadMat.uniforms.uReveal.value = dashMat.uniforms.uReveal.value = reveal;
    // the packet rides the road just ahead of the camera
    const tp = Math.min(1, camT + 0.035 + (P < 0.4 ? ((ti * 0.04) % 0.12) : 0));
    const pp = curve.getPoint(tp); packet.position.set(pp.x, 1.1 + Math.sin(ti * 3) * 0.15, pp.z); packet.rotation.y = ti; packet.rotation.x = ti * 0.6;

    // structures are built when the camera gets close, and stay drawn (dimmer) once passed
    structs.forEach((s, i) => {
      const d = Math.abs(P - i), want = P > i - (i < 2 ? 0.9 : 1.15) ? 1 : 0;
      s.want = want; s.build += (want - s.build) * (reduce ? 1 : 1 - Math.exp(-dt * 3.2));
      s.g.visible = s.build > 0.02; s.g.scale.y = Math.max(s.build, 0.001);
      s.set(s.build * (0.35 + 0.65 * (1 - sm(0.4, 1.8, d))));
    });

    // 0
    crystal.rotation.y = ti * 0.6; crystal.rotation.x = ti * 0.35;
    // 1: pods follow the canary share; the Prometheus eye flashes the verdict
    const count = eks.state === "failed" && !pods.some((p) => p.flash > 0.01) ? 0 : Math.round((eks.w / 100) * pods.length);
    pods.forEach((p, i) => {
      const isC = i >= pods.length - count;
      const tc = !isC ? COL.ln : eks.state === "passed" ? COL.ok : eks.state === "failed" ? COL.pen : COL.hi;
      p.col.lerp(new Color(tc), k); p.mat.uniforms.uColor.value.copy(p.col);
      p.flash = Math.max(0, p.flash - dt * 0.9);
      const target = isC && eks.state === "failed" && p.flash <= 0.01 ? 0.05 : 1; p.k += (target - p.k) * k; p.g.scale.setScalar(Math.max(p.k, 0.05));
      p.g.position.y = 1.1 + (isC && eks.state === "running" ? Math.sin(ti * 4 + i) * 0.12 : 0);
    });
    eye.rotation.y = ti * 1.2; eyeMat.uniforms.uColor.value.lerp(new Color(eks.state === "passed" ? COL.ok : eks.state === "failed" ? COL.pen : COL.hi), k);
    // 2: stations light as the story advances
    stMats.forEach((m, i) => m.uniforms.uColor.value.lerp(new Color(i + 1 < gcp.step ? COL.ok : i + 1 === gcp.step ? COL.hi : COL.dim), k));
    const tx = SX[Math.min(gcp.step, 5) - 1]; gcp.pos += (tx - gcp.pos) * k * 0.7; pk2.position.x = gcp.pos; pk2.rotation.y = ti * 2;
    // 3: the barrier opens on approval, the modules rise
    gate.v += ((gate.approved ? 1 : 0) - gate.v) * (1 - Math.exp(-dt * 3));
    armPivot.rotation.z = gate.v * 1.35; armMat.uniforms.uColor.value.lerp(new Color(gate.approved ? COL.ok : COL.pen), k);
    mods.scale.y = 0.35 + 0.65 * gate.v; modMats.forEach((m) => { m.uniforms.uOpacity.value = (0.18 + 0.82 * gate.v) * (S3.mats[0].uniforms.uOpacity.value / (S3.mats[0].userData.base || 1)); m.uniforms.uColor.value.lerp(new Color(gate.approved ? COL.ok : COL.dim), k); });
    // 4, 6
    
    beacon.rotation.y = ti * 1.4; const ph = (ti * 0.5) % 1; ping.scale.setScalar(1 + ph * 2.4); pingMat.uniforms.uOpacity.value = (1 - ph) * S6.mats[0].uniforms.uOpacity.value;
    renderer.render(scene, camera);
  }

  const tick = (now) => {
    raf = 0; if (!vis || document.hidden || lost) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    smx += (mx - smx) * (1 - Math.exp(-dt * 3)); smy += (my - smy) * (1 - Math.exp(-dt * 3));
    draw(now, dt);
    const settling = Math.abs(P - (reduce ? Math.round(pAt()) : pAt())) > 0.002;
    if (now < activeUntil || settling || now - introStart < 3200 || structs.some((s) => Math.abs(s.build - s.want) > 0.01)) raf = requestAnimationFrame(tick);
  };
  const onScroll = () => wake(1400);
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", () => { if (resize()) { measure(); } wake(800); });
  if (!reduce && matchMedia("(pointer: fine)").matches) addEventListener("pointermove", (e) => { mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2; wake(1200); }, { passive: true });
  new IntersectionObserver(([en]) => { vis = en.isIntersecting; if (vis) wake(); }, { threshold: 0 }).observe(canvas);
  document.addEventListener("visibilitychange", () => wake());
  new ResizeObserver(() => { measure(); wake(600); }).observe(document.body);
  if (document.fonts) document.fonts.ready.then(() => { measure(); wake(600); });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); onFail(); });

  resize(); measure(); introStart = performance.now();
  draw(performance.now(), 0.016);
  wake(3500);
  return { wake };
}
