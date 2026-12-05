// Hero 3D scene: the real GitLab run (push, test, build, deploy, live) as a small WebGL diorama.
// Timings are the real ones from pipeline #2911155655, played 14 times faster, same clock as main.js.
// Bundle to ../hero3d.js with esbuild (command in README). Needs three@0.187.0.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Fog, MathUtils, AdditiveBlending,
  BoxGeometry, CylinderGeometry, TorusGeometry, IcosahedronGeometry, SphereGeometry, RingGeometry,
  ConeGeometry, EdgesGeometry, BufferGeometry, BufferAttribute, PlaneGeometry, DoubleSide,
  MeshStandardMaterial, MeshBasicMaterial, LineBasicMaterial, LineDashedMaterial, PointsMaterial,
  LineSegments, Line, Points, Sprite, SpriteMaterial, CanvasTexture,
  HemisphereLight, DirectionalLight, PointLight, QuadraticBezierCurve3, Vector3, Vector2, Color, WebGLRenderTarget, HalfFloatType,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const C = { ink: 0x0e0e10, ink2: 0x17171b, ink3: 0x26262d, verm: 0xff4a1c, mint: 0x4fe0a0, amber: 0xffa060, edge: 0x3a3a45 };
const LIT = [0.5, 1.67, 3.83, 6.4, 7.2]; // seconds on the hero clock when each step passes (same as the CSS --d values)
const SX = [-8, -4, 0, 4, 8];             // station x, matches the five columns under the canvas
const RACKS = [{ x: 6.8, z: 1.0, name: "delivery-web-1" }, { x: 9.0, z: -1.0, name: "delivery-web-2" }];
const JX = 4.6;                           // where the track forks
const sm = (a, b, t) => { const x = MathUtils.clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const std = (color, o = {}) => new MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.15, flatShading: true, ...o });
const BLACK = new Color(0x000000), MINT = new Color(C.mint), VERM = new Color(C.verm);

function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

function labelSprite(text) {
  const c = document.createElement("canvas"); c.width = 320; c.height = 64;
  const tex = new CanvasTexture(c);
  const draw = () => {
    const g = c.getContext("2d"); g.clearRect(0, 0, 320, 64);
    g.font = '500 28px "Geist Mono", ui-monospace, Menlo, monospace'; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#9D9CA6"; g.fillText(text, 160, 34); tex.needsUpdate = true;
  };
  draw();
  if (document.fonts) document.fonts.ready.then(draw);
  const s = new Sprite(new SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(2.6, 0.52, 1);
  return s;
}

export async function start(canvas, { reduce = false, isWide = () => true, onFail = () => {} } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor(C.ink, 1);
  const scene = new Scene();
  scene.fog = new Fog(C.ink, 15, 34);
  // solid backdrop instead of a clear colour: the composer path would otherwise encode the clear colour twice (gray wash)
  const backdrop = new Mesh(new PlaneGeometry(260, 140), new MeshBasicMaterial({ color: C.ink, fog: false }));
  backdrop.position.set(0, 10, -45); scene.add(backdrop);
  const camera = new PerspectiveCamera(24, 2, 0.5, 80);
  const FOV_T = Math.tan(MathUtils.degToRad(12));

  // glow: real bloom on wide screens. A frame-time guard turns it off on slow GPUs. ?fx forces it on, ?nofx off (for testing).
  const q = new URLSearchParams(location.search);
  let bloomOn = !q.has("nofx") && (q.has("fx") || isWide());
  let composer = null;
  if (bloomOn) {
    composer = new EffectComposer(renderer, new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new Vector2(2, 2), 0.38, 0.5, 0.85));
    composer.addPass(new OutputPass());
  }

  // lights
  scene.add(new HemisphereLight(0xcfd4ff, 0x1a1a22, 1.15));
  const key = new DirectionalLight(0xfff0e0, 2.2); key.position.set(-6, 9, 7); scene.add(key);
  const pl = new PointLight(C.verm, 22, 9, 1.6); scene.add(pl);

  // floor grid
  {
    const p = [];
    for (let z = -9; z <= 9; z++) p.push(-15, 0, z, 15, 0, z);
    for (let x = -15; x <= 15; x++) p.push(x, 0, -9, x, 0, 9);
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
    const grid = new LineSegments(g, new LineBasicMaterial({ color: 0x2b2b33, transparent: true, opacity: 0.75 }));
    grid.position.y = -0.005; scene.add(grid);
  }

  // one shared "accent" material per station: grey when idle, vermilion while the step runs, mint once it passed
  const acc = SX.map(() => std(0x2a2a31, { emissive: 0x000000, emissiveIntensity: 0.95 }));
  const edged = (mesh, color = C.edge) => { const e = new LineSegments(new EdgesGeometry(mesh.geometry), new LineBasicMaterial({ color })); mesh.add(e); return mesh; };
  const pad = (x, z, w) => {
    const m = new Mesh(new BoxGeometry(w, 0.1, w), std(C.ink2, { roughness: 0.9, metalness: 0 }));
    m.position.set(x, 0.05, z); edged(m); scene.add(m); return m;
  };
  const put = (geo, mat, x, y, z, parent = scene) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  // track: dim base plus a lit copy that grows with the packet
  const beam = (x0, z0, x1, z1, w, y, mat) => {
    const L = Math.hypot(x1 - x0, z1 - z0), g = new BoxGeometry(L, 0.05, w); g.translate(L / 2, 0, 0);
    const m = new Mesh(g, mat); m.position.set(x0, y, z0); m.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); scene.add(m); return m;
  };
  const dim = std(0x22222a, { roughness: 0.9, metalness: 0 });
  const litMat = new MeshBasicMaterial({ color: C.verm });
  beam(-9.2, 0, JX, 0, 0.2, 0.03, dim);
  RACKS.forEach((r) => beam(JX, 0, r.x, r.z, 0.2, 0.03, dim));
  const litMain = beam(-9.2, 0, JX, 0, 0.1, 0.06, litMat);
  const litBr = RACKS.map((r) => beam(JX, 0, r.x, r.z, 0.1, 0.06, litMat));

  // 1 push: a tiny git history and the new commit hovering above it
  pad(SX[0], 0, 2.4);
  put(new BoxGeometry(0.04, 1.0, 0.04), acc[0], SX[0], 0.6, 0);
  [0.28, 0.62, 0.96].forEach((y) => put(new SphereGeometry(0.13, 12, 8), acc[0], SX[0], y + 0.1, 0));

  // 2 test: a gate with a scanning plane
  pad(SX[1], 0, 2.4);
  [-0.8, 0.8].forEach((z) => put(new BoxGeometry(0.16, 2.1, 0.16), acc[1], SX[1], 1.15, z));
  put(new BoxGeometry(0.16, 0.16, 1.76), acc[1], SX[1], 2.2, 0);
  const scan = new Mesh(new PlaneGeometry(1.5, 2.0), new MeshBasicMaterial({ color: C.mint, transparent: true, opacity: 0.3, side: DoubleSide, depthWrite: false, blending: AdditiveBlending }));
  scan.rotation.y = Math.PI / 2; scan.position.set(SX[1], 1.15, 0); scene.add(scan);

  // 3 build: a spinning forge ring, corner posts and sparks
  pad(SX[2], 0, 2.4);
  [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]].forEach(([a, b]) => put(new BoxGeometry(0.12, 1.3, 0.12), acc[2], SX[2] + a, 0.75, b));
  const forge = new Group(); forge.position.set(SX[2], 0.62, 0); scene.add(forge);
  const ringA = new Mesh(new TorusGeometry(0.95, 0.06, 6, 10), acc[2]); ringA.rotation.x = Math.PI / 2; forge.add(ringA);
  const ringB = new Mesh(new TorusGeometry(0.7, 0.045, 6, 8), acc[2]); ringB.rotation.z = Math.PI / 2; forge.add(ringB);

  const N = 48, pPos = new Float32Array(N * 3).fill(-50), pVel = new Float32Array(N * 3), pLife = new Float32Array(N);
  const pGeo = new BufferGeometry(); pGeo.setAttribute("position", new BufferAttribute(pPos, 3));
  const sparks = new Points(pGeo, new PointsMaterial({ color: C.amber, size: 0.11, transparent: true, opacity: 0.95, blending: AdditiveBlending, depthWrite: false }));
  sparks.frustumCulled = false; scene.add(sparks);
  let emitAcc = 0;
  const stepSparks = (dt, on) => {
    emitAcc += on ? dt * 34 : 0;
    for (let i = 0; i < N; i++) {
      const o = i * 3;
      if (pLife[i] > 0) {
        pLife[i] -= dt; pVel[o + 1] -= 7 * dt;
        pPos[o] += pVel[o] * dt; pPos[o + 1] += pVel[o + 1] * dt; pPos[o + 2] += pVel[o + 2] * dt;
        if (pLife[i] <= 0 || pPos[o + 1] < 0.05) { pLife[i] = 0; pPos[o + 1] = -50; }
      } else if (emitAcc >= 1) {
        emitAcc -= 1; pLife[i] = 0.5 + Math.random() * 0.6;
        pPos[o] = SX[2] + (Math.random() - 0.5) * 0.9; pPos[o + 1] = 0.55 + Math.random() * 0.3; pPos[o + 2] = (Math.random() - 0.5) * 0.9;
        pVel[o] = (Math.random() - 0.5) * 2.4; pVel[o + 1] = 1.6 + Math.random() * 2.4; pVel[o + 2] = (Math.random() - 0.5) * 2.4;
      }
    }
    pGeo.attributes.position.needsUpdate = true;
  };

  // 4 deploy: a hub that reaches both servers over dashed SSH lines
  pad(SX[3], 0, 2.4);
  const hub = put(new CylinderGeometry(0.62, 0.72, 0.3, 6), acc[3], SX[3], 0.25, 0);
  put(new ConeGeometry(0.12, 1.5, 6), acc[3], SX[3], 1.1, 0);
  const hubPing = new Mesh(new RingGeometry(0.5, 0.56, 48), new MeshBasicMaterial({ color: C.verm, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false, blending: AdditiveBlending }));
  hubPing.rotation.x = -Math.PI / 2; hubPing.position.set(SX[3], 0.12, 0); scene.add(hubPing);
  const ssh = RACKS.map((r) => {
    const pts = new QuadraticBezierCurve3(new Vector3(SX[3], 1.8, 0), new Vector3((SX[3] + r.x) / 2, 3.6, r.z / 2), new Vector3(r.x, 2.8, r.z)).getPoints(30);
    const l = new Line(new BufferGeometry().setFromPoints(pts), new LineDashedMaterial({ color: C.verm, dashSize: 0.2, gapSize: 0.14, transparent: true, opacity: 0 }));
    l.computeLineDistances(); scene.add(l); return l;
  });

  // 5 live: two servers (delivery-web-1 and delivery-web-2) with a row of lights and a health ping
  const racks = RACKS.map((r, ri) => {
    pad(r.x, r.z, 1.7);
    const body = put(new BoxGeometry(0.95, 2.5, 1.0), std(0x1d1d23, { metalness: 0.4, roughness: 0.5 }), r.x, 1.35, r.z); edged(body, 0x4a4a55);
    put(new BoxGeometry(1.02, 0.07, 1.07), acc[4], r.x, 2.62, r.z);
    const slots = [0, 1, 2, 3, 4].map((k) => put(new BoxGeometry(0.7, 0.13, 0.03), std(0x2c2c33, { emissive: 0x000000, emissiveIntensity: 0 }), r.x, 0.6 + k * 0.38, r.z + 0.51));
    const beacon = put(new SphereGeometry(0.09, 12, 8), std(0x2c2c33, { emissive: 0x000000, emissiveIntensity: 0 }), r.x, 2.85, r.z);
    const lab = labelSprite(r.name); lab.position.set(r.x, 0.5, r.z + 1.2); scene.add(lab);
    const ping = new Mesh(new RingGeometry(0.55, 0.6, 48), new MeshBasicMaterial({ color: C.mint, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false, blending: AdditiveBlending }));
    ping.rotation.x = -Math.PI / 2; ping.position.set(r.x, 0.12, r.z); scene.add(ping);
    return { slots, beacon, ping };
  });

  // the packet: a commit crystal that becomes a container, then splits to both servers
  const gtex = glowTexture();
  const packet = new Group(); scene.add(packet);
  const crystal = new Mesh(new IcosahedronGeometry(0.34, 0), std(C.verm, { emissive: C.verm, emissiveIntensity: 0.55 }));
  const glow = new Sprite(new SpriteMaterial({ map: gtex, color: C.verm, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.7 }));
  glow.scale.setScalar(2.6); packet.add(crystal, glow);
  const mkContainer = () => {
    const g = new Group();
    g.add(new Mesh(new BoxGeometry(1.0, 0.5, 0.5), std(C.verm, { emissive: C.verm, emissiveIntensity: 0.4 })));
    for (let i = -2; i <= 2; i++) g.add(put(new BoxGeometry(0.035, 0.53, 0.53), std(0x7a1d08), i * 0.18, 0, 0, g));
    scene.add(g); return g;
  };
  const boxes = [mkContainer(), mkContainer()];

  // size and camera
  let wide = true, aspect = 2, camX = 0, az = 0, el = 0.45, mx = 0, my = 0;
  const resize = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); composer.setSize(w, h); }
    aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix(); wide = isWide();
  };
  const place = () => {
    const fw = wide ? 20 : 8.5, ty = wide ? 1.35 : 0.65, dist = fw / 2 / (FOV_T * aspect), cx = wide ? 0 : camX, e = el + my * 0.05, a = az;
    camera.position.set(cx + dist * Math.cos(e) * Math.sin(a), ty + dist * Math.sin(e), dist * Math.cos(e) * Math.cos(a));
    camera.lookAt(cx, ty, 0);
  };

  const ro = new ResizeObserver(() => { resize(); if (reduce || !raf) draw(performance.now(), 0); });
  ro.observe(canvas);
  if (!reduce && matchMedia("(pointer: fine)").matches) {
    addEventListener("pointermove", (e) => { mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  }

  // the clock: runStart comes from main.js so the 3D scene and the HTML timer never drift apart
  let frames = 0, spent = 0, runStart = null, raf = 0, last = performance.now(), vis = true, lost = false;
  const stepX = (T) => (T < 0.5 ? -8 : T < 1.1 ? -8 + 4 * sm(0.5, 1.1, T) : T < 1.67 ? -4 : T < 2.15 ? -4 + 4 * sm(1.67, 2.15, T) : T < 3.83 ? 0 : T < 4.3 ? 4 * sm(3.83, 4.3, T) : 4);

  function draw(now, dt) {
    const T = reduce ? 99 : runStart == null ? -1 : Math.max(0, (now - runStart) / 1000);
    const ti = reduce ? 0 : now / 1000;
    const k = reduce ? 1 : 1 - Math.exp(-dt * 7);

    // station states: 0 waiting, 1 running, 2 passed
    const st = LIT.map((l, i) => (T >= l ? 2 : T >= 0 && T >= (i ? LIT[i - 1] : 0) ? 1 : 0));
    acc.forEach((m, i) => m.emissive.lerp(st[i] === 2 ? MINT : st[i] === 1 ? VERM : BLACK, k));

    // packet
    const px = stepX(T), split = sm(6.4, 7.1, T), hover = sm(0.5, 1.0, T);
    const bob = Math.sin(ti * 3.2) * 0.06;
    const y = MathUtils.lerp(1.55, 0.62, hover) + bob * hover;
    packet.position.set(px, y, 0);
    crystal.rotation.y += dt * 1.6; crystal.rotation.x += dt * 0.9;
    const cs = 1 - sm(2.15, 3.0, T); crystal.scale.setScalar(Math.max(cs, 0.001));
    boxes.forEach((b, i) => {
      const s = sm(2.3, 3.3, T);
      b.visible = s > 0.01 && (i === 0 || T >= 6.4);
      const r = RACKS[i];
      b.position.set(MathUtils.lerp(px, r.x, split), y, r.z * sm(0.05, 0.9, split));
      b.scale.setScalar(Math.max(s * (1 - sm(0.82, 1, split)), 0.001));
      b.rotation.y = -Math.atan2(r.z, r.x - 4) * 0.5 * Math.sin(split * Math.PI);
    });
    glow.material.opacity = 0.5 * (1 - sm(6.4, 7.1, T));
    // follow the packet with a light; settle on the servers at the end
    const done = T >= LIT[4];
    pl.position.set(MathUtils.lerp(px, 8, split), 1.2, MathUtils.lerp(0.4, 0.2, split));
    pl.color.lerp(done ? MINT : VERM, k); pl.intensity = MathUtils.lerp(pl.intensity, done ? 12 : 22, k);

    // lit track
    litMain.scale.x = T < 0 ? 0 : T >= 6.4 ? 1 : MathUtils.clamp((px + 9.2) / (JX + 9.2), 0, 1);
    litBr.forEach((b) => { b.scale.x = split; });
    litMat.color.lerp(done ? MINT : VERM, k);

    // station animation
    scan.visible = st[1] === 1 && !reduce; scan.position.x = SX[1] + Math.sin(ti * 7) * 0.4;
    forge.rotation.y += dt * (st[2] === 1 ? 5 : 0.5); ringB.rotation.x += dt * (st[2] === 1 ? 7 : 0.8);
    stepSparks(dt, st[2] === 1 && !reduce);
    hub.scale.y = 1 + (st[3] === 1 ? 0.2 * Math.sin(ti * 9) : 0);
    const hp = (ti * 1.2) % 1;
    hubPing.visible = st[3] === 1 && !reduce; hubPing.scale.setScalar(1 + hp * 2.4); hubPing.material.opacity = (1 - hp) * 0.55;
    ssh.forEach((l) => {
      l.material.dashOffset = -ti * 1.6;
      l.material.opacity = MathUtils.lerp(l.material.opacity, st[3] === 1 ? 0.95 : st[3] === 2 ? 0.3 : 0, k);
      l.material.color.lerp(st[3] === 2 ? MINT : VERM, k);
    });
    racks.forEach((rk, ri) => {
      rk.slots.forEach((s, ki) => {
        const on = sm(6.95 + ri * 0.12 + ki * 0.08, 7.2 + ri * 0.12 + ki * 0.08, T);
        const pulse = T > 8.5 || reduce ? 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(ti * 2.4 - ki * 0.9 + ri * 1.7)) : 1;
        s.material.emissive.copy(MINT); s.material.emissiveIntensity = on * pulse;
      });
      const b = sm(7.1, 7.4, T);
      rk.beacon.material.emissive.copy(MINT); rk.beacon.material.emissiveIntensity = b * (0.7 + 0.3 * Math.sin(ti * 4 + ri));
      const ph = ((ti + ri * 1.1) % 2.6) / 2.6, on = done && T > 7.5 && !reduce;
      rk.ping.visible = on; rk.ping.scale.setScalar(1 + ph * 2.6); rk.ping.material.opacity = (1 - ph) * 0.5;
    });

    // camera: gentle pointer parallax, and on narrow screens it follows the packet
    const j = reduce ? 1 : 1 - Math.exp(-dt * 3);
    az += (mx * 0.08 + Math.sin(ti * 0.3) * 0.03 - az) * j; el += (0.45 - el) * j;
    camX += ((T < 0 ? -5.4 : T >= 6.4 ? 5.9 : MathUtils.clamp(px, -5.4, 5.9)) - camX) * (reduce ? 1 : 1 - Math.exp(-dt * 2.5));
    place();
    if (bloomOn && wide) composer.render(dt); else renderer.render(scene, camera);
  }

  const tick = (now) => {
    raf = 0; if (!vis || document.hidden || lost) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    draw(now, dt); raf = requestAnimationFrame(tick);
    if (bloomOn && !q.has("fx") && ++frames > 12) {
      spent += dt;
      if (frames === 100 && spent / 88 > 0.04) { bloomOn = false; composer.dispose(); composer = null; } // under 25 fps: drop the glow
    }
  };
  const wake = () => { if (reduce || raf || !vis || document.hidden || lost) return; last = performance.now(); raf = requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener("visibilitychange", wake);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); onFail(); });

  resize();
  draw(performance.now(), 0.016);
  if (reduce && document.fonts) document.fonts.ready.then(() => draw(performance.now(), 0));
  wake();
  return { run(ms) { runStart = ms; wake(); } };
}
