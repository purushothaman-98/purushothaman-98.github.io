/* India Markets Notebook: interactive charts from markets-data.js, plus the 22K gold calculator. */
(function () {
  "use strict";
  const D = window.MARKET_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const NS = "http://www.w3.org/2000/svg";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const RATE_LIKE = new Set(["fed"]);

  const fmt = (v, digits, unit) => {
    const n = Number(v).toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
    if (unit === "₹/g") return "₹" + n + " / g";
    if (unit === "$/oz") return "$" + n + " / oz";
    if (unit === "₹") return "₹" + n;
    if (unit === "%") return n + "%";
    return n;
  };
  const pct = (v) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1) + "%";
  const label = (ym) => { const [y, m] = ym.split("-"); return MONTHS[+m - 1] + " " + y; };
  const longDate = (iso) => { const [y, m, d] = iso.split("-"); return +d + " " + MONTHS[+m - 1] + " " + y; };
  const el = (name, attrs = {}, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  function niceTicks(lo, hi, count) {
    const span = hi - lo || 1;
    const step0 = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) || 10 * mag;
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }

  const state = { key: "nifty", range: 120, mode: "level" };

  function render() {
    const s = D.series[state.key];
    const all = s.data;
    const data = state.range ? all.slice(-state.range - 1) : all;
    const isRate = RATE_LIKE.has(state.key);
    $("#mode-switch").hidden = isRate;
    if (isRate) state.mode = "level";
    $$("#mode-switch button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === state.mode)));

    // values to plot: level, or drawdown from the running peak (computed over the full history)
    let peak = -Infinity;
    const ddAll = all.map(([, v]) => { peak = Math.max(peak, v); return (v / peak - 1) * 100; });
    const dd = ddAll.slice(all.length - data.length);
    const ys = state.mode === "drawdown" ? dd : data.map((d) => d[1]);

    const svg = $("#market-chart");
    svg.innerHTML = "";
    const W = 900, H = 340, m = { l: 62, r: 16, t: 14, b: 30 };
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (state.mode === "drawdown") hi = 0;
    const padY = (hi - lo) * 0.06 || 1;
    lo = state.mode === "drawdown" ? lo - padY : Math.max(isRate ? 0 : lo - padY, isRate ? 0 : -Infinity);
    hi = hi + (state.mode === "drawdown" ? 0 : padY);
    const x = (i) => m.l + (i / (data.length - 1)) * (W - m.l - m.r);
    const y = (v) => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b);

    const grid = el("g", {}, svg);
    niceTicks(lo, hi, 5).forEach((t) => {
      el("line", { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), class: "grid" }, grid);
      const tx = el("text", { x: m.l - 8, y: y(t) + 4, "text-anchor": "end", class: "tick" }, grid);
      tx.textContent = state.mode === "drawdown" ? t.toFixed(0) + "%" : Number(t).toLocaleString("en-IN");
    });
    const years = data.length > 30;
    data.forEach(([ym], i) => {
      const [yy, mm] = ym.split("-");
      const show = years ? mm === "01" && (data.length < 80 || +yy % 2 === 0) : (+mm - 1) % 3 === 0;
      if (!show) return;
      const tx = el("text", { x: x(i), y: H - 8, "text-anchor": "middle", class: "tick" }, grid);
      tx.textContent = years ? yy : MONTHS[+mm - 1] + " " + yy.slice(2);
    });

    const pts = ys.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
    const base = state.mode === "drawdown" ? y(0) : H - m.b;
    el("path", { d: `M${pts[0]} L${pts.join(" L")} L${x(ys.length - 1)},${base} L${x(0)},${base} Z`,
      class: state.mode === "drawdown" ? "area dd" : "area" }, svg);
    el("path", { d: "M" + pts.join(" L"), class: state.mode === "drawdown" ? "line dd" : "line" }, svg);
    const lastDot = el("circle", { cx: x(ys.length - 1), cy: y(ys[ys.length - 1]), r: 4, class: "dot" }, svg);

    // hover
    const cursor = el("line", { y1: m.t, y2: H - m.b, class: "cursor", visibility: "hidden" }, svg);
    const hoverDot = el("circle", { r: 4.5, class: "dot", visibility: "hidden" }, svg);
    const tip = $("#market-tip");
    const overlay = el("rect", { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: "transparent" }, svg);
    const move = (evt) => {
      const r = svg.getBoundingClientRect();
      const px = ((evt.touches ? evt.touches[0].clientX : evt.clientX) - r.left) * (W / r.width);
      const i = Math.max(0, Math.min(data.length - 1, Math.round(((px - m.l) / (W - m.l - m.r)) * (data.length - 1))));
      cursor.setAttribute("x1", x(i)); cursor.setAttribute("x2", x(i)); cursor.setAttribute("visibility", "visible");
      hoverDot.setAttribute("cx", x(i)); hoverDot.setAttribute("cy", y(ys[i])); hoverDot.setAttribute("visibility", "visible");
      lastDot.setAttribute("visibility", "hidden");
      tip.innerHTML = `<b>${label(data[i][0])}</b> ${fmt(data[i][1], s.digits, s.unit)}` +
        (isRate ? "" : `<span>${dd[i] < -0.05 ? dd[i].toFixed(1) + "% below peak" : "at peak"}</span>`);
      tip.style.opacity = 1;
      const left = (x(i) / W) * r.width;
      tip.style.left = Math.min(Math.max(left, 70), r.width - 70) + "px";
      tip.style.top = (y(ys[i]) / H) * r.height - 46 + "px";
    };
    const leave = () => {
      cursor.setAttribute("visibility", "hidden"); hoverDot.setAttribute("visibility", "hidden");
      lastDot.setAttribute("visibility", "visible"); tip.style.opacity = 0;
    };
    overlay.addEventListener("mousemove", move);
    overlay.addEventListener("touchmove", move, { passive: true });
    overlay.addEventListener("mouseleave", leave);
    overlay.addEventListener("touchend", leave);

    // statistics for the visible range
    const first = data[0][1], last = data[data.length - 1][1];
    const years_ = (data.length - 1) / 12;
    let p = -Infinity, maxDD = 0;
    data.forEach(([, v]) => { p = Math.max(p, v); maxDD = Math.min(maxDD, (v / p - 1) * 100); });
    const vals = data.map((d) => d[1]);
    const rangeTxt = state.range ? (state.range / 12) + "-year" : "full-period";
    const stats = isRate
      ? [["Change over range", (last - first >= 0 ? "+" : "−") + Math.abs(last - first).toFixed(2) + " pp"],
         ["Range high", fmt(Math.max(...vals), 2, "%")], ["Range low", fmt(Math.min(...vals), 2, "%")],
         ["Months shown", String(data.length)]]
      : [["Change over range", pct((last / first - 1) * 100)],
         ["Annualised (CAGR)", years_ >= 1 ? pct((Math.pow(last / first, 1 / years_) - 1) * 100) : "—"],
         ["Deepest fall from a peak", maxDD.toFixed(1) + "%"],
         ["Below all-time high now", ddAll[ddAll.length - 1] > -0.05 ? "At a high" : ddAll[ddAll.length - 1].toFixed(1) + "%"]];
    $("#market-stats").innerHTML = stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");

    $("#market-title").textContent = s.title;
    $("#market-value").textContent = fmt(s.latest[1], s.digits, s.unit);
    $("#market-asof").textContent = "Latest: " + longDate(s.latest[0]) + " · " + s.src;
    $("#market-note").textContent = s.note + " Statistics use month-end values for the " + rangeTxt + " window.";
    svg.setAttribute("aria-label", `${s.title}, ${label(data[0][0])} to ${label(data[data.length - 1][0])}`);
  }

  function initChart() {
    if (!D || !$("#market-chart")) return;
    $("#data-updated").textContent = longDate(D.updated);
    const tabs = $$(".market-tab");
    tabs.forEach((b) => b.addEventListener("click", () => {
      state.key = b.dataset.market;
      tabs.forEach((t) => { const on = t === b; t.classList.toggle("active", on); t.setAttribute("aria-selected", String(on)); });
      render();
    }));
    $$("#range-switch button").forEach((b) => b.addEventListener("click", () => {
      state.range = +b.dataset.range;
      $$("#range-switch button").forEach((t) => t.setAttribute("aria-pressed", String(t === b)));
      render();
    }));
    $$("#mode-switch button").forEach((b) => b.addEventListener("click", () => { state.mode = b.dataset.mode; render(); }));
    render();
  }

  function calculateGold() {
    const v = (id) => +document.getElementById(id).value || 0;
    const usd = v("gold-usd"), fx = v("usd-inr"), duty = v("gold-duty") / 100, gst = v("gold-gst") / 100;
    const premium = v("dealer-premium") / 100, making = v("making-charge");
    const metal = (usd * fx / 31.1034768) * (1 + duty) * (22 / 24) * (1 + premium) * (1 + gst);
    const shop = metal + making * 1.05;
    $("#gold-base-result").textContent = "₹" + Math.round(metal).toLocaleString("en-IN") + " / g";
    $("#gold-shop-result").textContent = "₹" + Math.round(shop).toLocaleString("en-IN") + " / g";
  }

  function initCalculator() {
    if (!$("#gold-usd")) return;
    if (D) {
      $("#gold-usd").value = D.series.gold.latest[1];
      $("#usd-inr").value = D.series.usdinr.latest[1];
      const note = $("#calc-defaults");
      if (note) note.textContent = `Pre-filled with gold at $${D.series.gold.latest[1]} / oz and USD/INR ${D.series.usdinr.latest[1]} (${longDate(D.series.gold.latest[0])}).`;
    }
    $$(".gold-input").forEach((i) => i.addEventListener("input", calculateGold));
    calculateGold();
  }

  initChart();
  initCalculator();
})();
