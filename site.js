/* Interactions for the academic site: theme, tabs, interactive figures, publication tools. */
(function () {
  "use strict";
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  };

  /* ---------- Theme ---------- */
  const toggle = $(".theme-toggle");
  if (toggle) {
    const sync = () => toggle.setAttribute("aria-label",
      document.documentElement.dataset.theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    sync();
    toggle.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) { /* private mode */ }
      sync();
    });
  }

  /* ---------- Tabs (segmented controls) ---------- */
  $$("[data-tabs]").forEach((box) => {
    const tabs = $$('[role="tab"]', box);
    const select = (tab) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", on);
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        next.focus(); select(next);
      });
    });
  });

  /* ---------- Small tween helper ---------- */
  function tween(from, to, ms, onFrame) {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { onFrame(to); return; }
    const t0 = performance.now();
    const keys = Object.keys(to);
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      const cur = {};
      keys.forEach((k) => { cur[k] = from[k] + (to[k] - from[k]) * e; });
      onFrame(cur);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Figure 1: DFT -> GW -> BSE workflow ---------- */
  const wf = $("#workflow");
  if (wf) {
    const STEPS = {
      dft: {
        title: "Density functional theory",
        text: "Kohn–Sham DFT gives the ground-state structure, charge density and band dispersion. Kohn–Sham eigenvalues are not true excitation energies, so semilocal functionals such as PBE underestimate the band gap.",
        rows: [["Computes", "Ground state, Kohn–Sham bands"], ["Gap shown", "Kohn–Sham gap ≈ 1.7 eV"], ["Codes", "Quantum ESPRESSO, VASP"]],
        cb: 1.7, ex: 0,
      },
      gw: {
        title: "GW approximation",
        text: "The GW self-energy, built from the screened Coulomb interaction W, gives quasiparticle energies: the cost of adding or removing an electron, as measured in photoemission. The gap opens from ≈ 1.7 to ≈ 2.5 eV.",
        rows: [["Computes", "Quasiparticle energies"], ["Gap shown", "Quasiparticle gap ≈ 2.5 eV"], ["Codes", "Yambo"]],
        cb: 2.5, ex: 0,
      },
      bse: {
        title: "Bethe–Salpeter equation",
        text: "The Bethe–Salpeter equation adds the screened electron–hole attraction. The lowest bright (A) exciton lies below the quasiparticle gap and sets the optical gap; the difference is the exciton binding energy.",
        rows: [["Computes", "Excitons, optical absorption"], ["Gap shown", "Optical gap ≈ 1.9 eV"], ["Binding energy", "2.5 − 1.9 ≈ 0.6 eV"]],
        cb: 2.5, ex: 1,
      },
    };
    const svg = $("svg", wf);
    const W = 420, H = 300, base = 232, scale = 62; // y = base - E*scale
    const y = (E) => base - E * scale;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    // axis
    el("line", { class: "axis", x1: 40, y1: 20, x2: 40, y2: 280 }, svg);
    el("path", { d: "M36 26 L40 18 L44 26", fill: "none", class: "axis" }, svg);
    const ylab = el("text", { x: 22, y: 150, transform: "rotate(-90 22 150)", "text-anchor": "middle" }, svg);
    ylab.textContent = "Energy";
    // valence band (fixed)
    el("rect", { class: "band vb", x: 80, y: y(0), width: 220, height: 46, rx: 6 }, svg);
    const vbl = el("text", { x: 310, y: y(0) + 27 }, svg); vbl.textContent = "Valence band";
    // conduction band (moves)
    const cb = el("rect", { class: "band", x: 80, width: 220, height: 46, rx: 6 }, svg);
    const cbl = el("text", { x: 310 }, svg); cbl.textContent = "Conduction band";
    // exciton level
    const ex = el("line", { class: "level", x1: 80, x2: 300 }, svg);
    const exl = el("text", { x: 310, class: "marker-label" }, svg); exl.textContent = "Exciton";
    // gap arrow
    const gl = el("line", { class: "gap-line", x1: 190, x2: 190 }, svg);
    const ga = el("path", { class: "gap-line", fill: "none" }, svg);
    const gt = el("text", { class: "gap-text", x: 200 }, svg);

    let state = { cb: 1.7, ex: 0 };
    const draw = (s) => {
      const top = y(s.cb) - 46;
      cb.setAttribute("y", top);
      cbl.setAttribute("y", top + 27);
      const exE = s.cb - 0.6;
      ex.setAttribute("y1", y(exE)); ex.setAttribute("y2", y(exE));
      ex.style.opacity = s.ex; exl.style.opacity = s.ex; exl.setAttribute("y", y(exE) + 4);
      const upper = s.ex > 0.5 ? y(exE) : y(s.cb);
      gl.setAttribute("y1", y(0)); gl.setAttribute("y2", upper + 2);
      ga.setAttribute("d", `M185 ${upper + 9} L190 ${upper + 2} L195 ${upper + 9} M185 ${y(0) - 7} L190 ${y(0)} L195 ${y(0) - 7}`);
      const gap = s.ex > 0.5 ? s.cb - 0.6 : s.cb;
      gt.setAttribute("y", (y(0) + upper) / 2 + 4);
      gt.textContent = `${gap.toFixed(1)} eV`;
    };
    draw(state);

    const panel = $(".panel", wf);
    const setStep = (key) => {
      const s = STEPS[key];
      $(".step-title", panel).textContent = s.title;
      $(".step-text", panel).textContent = s.text;
      const kv = $(".kv", panel);
      kv.innerHTML = "";
      s.rows.forEach(([k, v]) => {
        const dt = document.createElement("dt"); dt.textContent = k;
        const dd = document.createElement("dd"); dd.textContent = v;
        kv.append(dt, dd);
      });
      const target = { cb: s.cb, ex: s.ex };
      tween(state, target, 550, (cur) => { state = cur; draw(cur); });
      $$('[role="tab"]', wf).forEach((b) => b.setAttribute("aria-selected", b.dataset.step === key));
    };
    $$('[role="tab"]', wf).forEach((b) => b.addEventListener("click", () => setStep(b.dataset.step)));
    setStep("dft");
  }

  /* ---------- Publications: BibTeX ---------- */
  $$("[data-bib]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const box = document.getElementById(btn.dataset.bib);
      const open = box.classList.toggle("open");
      btn.setAttribute("aria-expanded", open);
    });
  });
  $$(".bibtex .copy").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = $("pre", btn.parentElement).textContent;
      try { await navigator.clipboard.writeText(text); btn.textContent = "Copied"; }
      catch (e) { btn.textContent = "Select and copy"; }
      setTimeout(() => { btn.textContent = "Copy"; }, 1600);
    });
  });
})();
