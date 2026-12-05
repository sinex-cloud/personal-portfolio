(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("js");
  const tell = (detail) => dispatchEvent(new CustomEvent("world", { detail }));

  // Scroll story: the step in the middle of the screen is lit, and the 3D pipeline follows it.
  // On phones the steps are a row you swipe, so the lit step is the one centred in that row.
  const steps = [...document.querySelectorAll(".step")];
  const phone = matchMedia("(max-width: 720px)");
  if (steps.length) {
    const hint = document.querySelector("[data-hint]");
    const show = (n) => {
      steps.forEach((s) => s.classList.toggle("on", +s.dataset.step === n));
      if (hint) hint.textContent = "Swipe the run · step " + n + " of " + steps.length;
      tell({ type: "step", n });
    };
    show(1);
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting && !phone.matches) show(+e.target.dataset.step); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach((s) => io.observe(s));
    const row = document.querySelector(".steps");
    const rio = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting && phone.matches) show(+e.target.dataset.step); });
    }, { root: row, threshold: 0.6 });
    steps.forEach((s) => rio.observe(s));
  }

  // Phone dock: the road, as a row of dots. Shows where you are and jumps to a sheet.
  {
    const sheets = [...document.querySelectorAll("[data-sheet]")];
    const dock = document.createElement("nav");
    dock.className = "dock"; dock.setAttribute("aria-label", "Jump to a section");
    dock.innerHTML = '<p class="dock-label"><span data-dock-n></span><span data-dock-name></span></p><div class="dock-road"></div>';
    const road = dock.querySelector(".dock-road");
    const dots = sheets.map((s, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("aria-label", s.dataset.label);
      b.addEventListener("click", () => (i ? s.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }) : scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })));
      road.append(b); return b;
    });
    document.body.append(dock);
    const nEl = dock.querySelector("[data-dock-n]"), nameEl = dock.querySelector("[data-dock-name]");
    let cur = -1, tick = 0;
    const upd = () => {
      tick = 0;
      let k = 0;
      sheets.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.45) k = i; });
      if (k === cur) return;
      cur = k;
      dots.forEach((d, i) => { d.classList.toggle("on", i === k); d.classList.toggle("done", i < k); });
      nEl.textContent = String(k + 1).padStart(2, "0") + " / " + String(sheets.length).padStart(2, "0");
      nameEl.textContent = sheets[k].dataset.label;
    };
    addEventListener("scroll", () => { if (!tick) tick = requestAnimationFrame(upd); }, { passive: true });
    upd();
  }

  // EKS canary: replays two real runs from Amazon EKS, 10 times faster (a demo, not a live system)
  const cn = document.querySelector("[data-canary]");
  if (cn) {
    const log = cn.querySelector("[data-log]");
    const st = cn.querySelector(".status"), stText = st.querySelector(".status-text");
    const tm = cn.querySelector(".cn-timer");
    const ss = cn.querySelector(".cn-stable"), cs = cn.querySelector(".cn-canary");
    const RUNS = {
      bad: [
        { t: 0, k: "info", x: "Canary gets 20% of traffic", w: 20 },
        { t: 60, k: "info", x: "Canary gets 50% of traffic", w: 50 },
        { t: 60, k: "bad", x: "Check 1 failed: error ratio 0.488, limit 0.02" },
        { t: 90, k: "bad", x: "Check 2 failed: error ratio 0.468, limit 0.02" },
        { t: 90, k: "bad", x: "Rollout aborted, no person involved" },
        { t: 96, k: "ok", x: "All traffic back on stable", w: 0, s: ["failed", "aborted"], l: "~96" },
      ],
      good: [
        { t: 0, k: "info", x: "Canary gets 20% of traffic", w: 20 },
        { t: 60, k: "info", x: "Canary gets 50% of traffic", w: 50 },
        { t: 60, k: "ok", x: "Check 1 passed" },
        { t: 90, k: "ok", x: "Check 2 passed" },
        { t: 120, k: "ok", x: "Check 3 passed" },
        { t: 122, k: "ok", x: "Promoted: all traffic on the new version", w: 100, s: ["passed", "promoted"] },
      ],
    };
    const SPEED = 10;
    let timers = [], raf = 0, id = 0;
    const split = (w) => {
      ss.style.width = 100 - w + "%"; cs.style.width = w + "%";
      tell({ type: "canary", w });
      ss.firstChild.textContent = "stable " + (100 - w) + "%";
      cs.firstChild.textContent = w === 100 ? "new version 100%" : "canary " + w + "%";
    };
    const setSt = (s, txt) => { st.dataset.state = s; stText.textContent = txt; cn.dataset.state = s; tell({ type: "canary", state: s }); };
    const add = (e) => {
      const li = document.createElement("li"); li.className = e.k;
      const t = document.createElement("time"); t.textContent = (e.l || e.t) + " s";
      const x = document.createElement("span"); x.textContent = e.x;
      li.append(t, x); log.append(li);
    };
    const apply = (e) => { add(e); if (e.w !== undefined) split(e.w); if (e.s) setSt(...e.s); };
    const play = (name) => {
      const me = ++id, ev = RUNS[name], end = ev[ev.length - 1];
      timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf);
      log.textContent = ""; split(0); setSt("running", "canary");
      if (reduce) { ev.forEach(apply); tm.textContent = (end.l || end.t) + " s"; return; }
      ev.forEach((e) => timers.push(setTimeout(() => apply(e), (e.t * 1000) / SPEED)));
      const t0 = performance.now();
      const tick = (now) => {
        if (me !== id) return;
        const t = Math.max(0, ((now - t0) / 1000) * SPEED);
        if (t < end.t) { tm.textContent = Math.floor(t) + " s"; raf = requestAnimationFrame(tick); }
        else tm.textContent = (end.l || end.t) + " s";
      };
      raf = requestAnimationFrame(tick);
    };
    cn.querySelectorAll("[data-ship]").forEach((b) => b.addEventListener("click", () => play(b.dataset.ship)));
  }

  // Terraform approval gate (a demo of the flow, not a live system)
  const gate = document.querySelector("[data-gate]");
  if (gate) {
    const cap = gate.querySelector("[data-gate-cap]");
    const ok = gate.querySelector("[data-approve]");
    const undo = gate.querySelector("[data-undo]");
    const gt = gate.querySelector(".g-gate-text");
    const at = gate.querySelector(".g-apply-text");
    const set = (approved) => {
      gate.dataset.state = approved ? "approved" : "waiting";
      tell({ type: "gate", approved });
      ok.hidden = approved; undo.hidden = !approved;
      gt.textContent = approved ? "approved by a person" : "waiting for a person";
      at.textContent = approved ? "runs now" : "blocked";
      cap.textContent = approved ? "A person approved, so terraform apply is allowed to run. Without that click, it never does." : "Nothing is applied until a person approves.";
    };
    ok.addEventListener("click", () => set(true));
    undo.addEventListener("click", () => set(false));
  }


  // Hero: the real pipeline, replayed. Finished state is the default; JS resets it and runs it once.
  const dep = document.querySelector("[data-deploy]");
  if (dep) {
    const route = dep.querySelector(".route");
    const st = dep.querySelector(".status");
    const stText = dep.querySelector(".status-text");
    const tm = dep.querySelector(".d-timer");
    const btn = dep.querySelector("[data-run]");
    const START = 0.5, SCALE = 0.07, END = 8;
    let raf = 0, id = 0;
    const setSt = (s) => { st.dataset.state = s; stText.textContent = s; };
    const run = () => {
      const me = ++id;
      cancelAnimationFrame(raf);
      route.classList.remove("run", "reset");
      void route.offsetWidth;
      route.classList.add("reset");
      void route.offsetWidth;
      route.classList.remove("reset");
      route.classList.add("run");
      setSt("running"); tm.textContent = "0 s";
      const t0 = performance.now();
      const tick = (now) => {
        if (me !== id) return;
        const t = Math.max(0, (now - t0) / 1000);
        tm.textContent = Math.floor(Math.max(0, Math.min(84, (t - START) / SCALE))) + " s";
        if (t < 7.2) { raf = requestAnimationFrame(tick); return; }
        setSt("passed"); tm.textContent = tm.dataset.final;
      };
      raf = requestAnimationFrame(tick);
    };
    if (reduce) { btn.hidden = true; }
    else {
      route.classList.add("reset"); setSt("running"); tm.textContent = "0 s";
      setTimeout(run, 1500);
      btn.addEventListener("click", run);
    }
  }

  // Live time in Tunis (the one fact about me that is always true right now)
  const tun = document.querySelector("[data-tunis]");
  if (tun) {
    const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Tunis", hour: "2-digit", minute: "2-digit" });
    const t = () => { tun.textContent = f.format(new Date()); };
    t(); setInterval(t, 15000);
  }

  // Scroll progress bar
  const bar = document.querySelector(".progress i");
  const prog = () => { const m = document.documentElement.scrollHeight - innerHeight; bar.style.transform = "scaleX(" + (m > 0 ? scrollY / m : 0) + ")"; };
  addEventListener("scroll", prog, { passive: true }); prog();

  // Reveal on scroll, then drop the classes so hover transforms work
  if (!reduce) {
    const items = document.querySelectorAll(".stat, .cards li, .xp-card, .built li, .edu > div, .gate, .canary, .prod");
    const rio = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      rio.unobserve(e.target);
      e.target.classList.add("in");
      setTimeout(() => e.target.classList.remove("reveal", "in"), 1500);
    }), { threshold: 0.15 });
    items.forEach((el) => {
      const sib = [...el.parentElement.children].indexOf(el);
      el.style.setProperty("--rd", Math.min(sib, 4) * 0.09 + "s");
      el.classList.add("reveal");
      rio.observe(el);
    });
  }

  // Count-up numbers
  document.querySelectorAll("[data-n]").forEach((el) => {
    const n = +el.dataset.n;
    if (reduce) return;
    const cio = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      cio.disconnect();
      const t0 = performance.now(), dur = 1300;
      const step = (now) => {
        const p = Math.min(1, Math.max(0, (now - t0) / dur));
        el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      el.textContent = "0";
      requestAnimationFrame(step);
    }, { threshold: 0.6 });
    cio.observe(el);
  });

  // Copy the email address. If the clipboard is blocked, select the address instead.
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    const label = btn.querySelector(".copy-label");
    btn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); label.textContent = "Copied"; }
      catch (e) {
        const r = document.createRange(); r.selectNodeContents(document.querySelector(".email"));
        const s = getSelection(); s.removeAllRanges(); s.addRange(r); label.textContent = "Selected";
      }
      setTimeout(() => (label.textContent = "Copy"), 1600);
    });
  });

  // The 3D world behind the page. Without WebGL (or if the script is blocked) the flat blueprint page is the finished page.
  const canvas = document.querySelector(".world canvas");
  const hasGL = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })();
  if (canvas && hasGL) {
    const off = () => { document.querySelector(".world").hidden = true; };
    const load = () => import("./world.js").then((m) => m.start(canvas, { reduce, isWide: () => innerWidth > 720, onFail: off })).catch(off);
    "requestIdleCallback" in window ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 300);
  }
})();
