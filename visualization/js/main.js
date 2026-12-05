(function () {
  const m = TAXI.metrics, r = m.records;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const get = path => path.split(".").reduce((o, k) => o[k], m);
  function format(v, kind) {
    if (kind === "usd") return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return Math.round(v).toLocaleString("en-US");
  }
  document.addEventListener("DOMContentLoaded", () => {
    $$("[data-metric]").forEach(e => e.textContent = format(get(e.dataset.metric), e.dataset.format));

    /* KPI counters */
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      const counters = $$(".kpi [data-metric]"), t0 = performance.now();
      const tick = now => {
        const p = Math.min((now - t0) / 1400, 1), eased = 1 - Math.pow(1 - p, 3);
        counters.forEach(e => e.textContent = format(get(e.dataset.metric) * eased, e.dataset.format));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    /* Reconciliation is computed from the two totals, not hard-coded */
    const a = m.reconciliation.daily, b = m.reconciliation.zones;
    const match = a.trips === b.trips && Math.round(a.revenue * 100) === Math.round(b.revenue * 100);
    $$("[data-match]").forEach(e => { e.textContent = match ? "MATCH" : "MISMATCH"; e.classList.toggle("bad", !match); });
    $$("[data-match-bool]").forEach(e => e.textContent = "MATCH = " + String(match).toUpperCase());

    /* Header height drives the position of the sticky demo controls */
    const header = () => document.documentElement.style.setProperty("--header", $(".top").offsetHeight + "px");
    header(); window.addEventListener("resize", header);

    /* Demo */
    const ol = $("#step-list");
    const steps = TAXI.demo.STEPS.map((s, i) => {
      const li = document.createElement("li"), btn = document.createElement("button");
      btn.type = "button"; btn.textContent = s.title; li.appendChild(btn); ol.appendChild(li);
      btn.onclick = () => demo.jump(i);
      return li;
    });
    const demo = TAXI.demo.create({ title: $("#demo-title"), text: $("#demo-text"), count: $("#demo-count"), checks: $("#demo-checks"), bar: $("#demo-bar"), steps,
      play: $("#btn-play"), pause: $("#btn-pause"), resume: $("#btn-resume"), restart: $("#btn-restart"), reset: $("#btn-reset") });
    TAXI.demoApi = demo;
    ["run", "play", "pause", "resume", "restart", "reset"].forEach(a => $("#btn-" + a).addEventListener("click", () => {
      demo[a]();
      if (a === "run") $("#architecture").scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    }));
    $$("input[name=speed]").forEach(i => i.addEventListener("change", () => demo.setSpeed(Number(i.value))));

    /* Diagram, rebuilt when crossing the narrow breakpoint */
    const mq = window.matchMedia("(max-width: 700px)");
    const mount = () => demo.attach(TAXI.diagram.build($("#diagram"), mq.matches, TAXI.panel.open));
    mount(); mq.addEventListener("change", () => { TAXI.panel.close(); mount(); });

    $$("[data-stage]").forEach(btn => btn.addEventListener("click", () => TAXI.panel.open(btn.dataset.stage, btn)));
    TAXI.charts.draw();
    $$("input[name=zonemetric]").forEach(i => i.addEventListener("change", () => TAXI.charts.zones(i.value)));

    /* Highlight the section in view */
    const links = new Map($$("nav a").map(l => [l.hash.slice(1), l]));
    const spy = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(l => l.removeAttribute("aria-current"));
      const l = links.get(en.target.id);
      if (l) { l.setAttribute("aria-current", "true"); const nav = l.parentElement; nav.scrollTo({ left: l.offsetLeft - nav.clientWidth / 2 + l.clientWidth / 2 }); }
    }), { rootMargin: "-30% 0px -60% 0px" });
    $$("main section[id]").forEach(s => spy.observe(s));
  });
})();
