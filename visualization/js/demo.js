/* Visual walkthrough of the batch pipeline. It animates the diagram only; no Spark job runs. */
(function () {
  const m = TAXI.metrics, r = m.records, q = m.quality;
  const n = v => v.toLocaleString("en-US");
  const STEPS = [
    { title: "Raw data", text: `Source files land in raw storage: ${n(r.raw)} trip records and the zone lookup.`, nodes: ["tlc", "lookup", "raw"], edges: ["tlc-raw", "lookup-raw", "raw-s3"], slots: ["raw"] },
    { title: "Move to Bronze", text: "Raw Parquet is read with PySpark.", nodes: ["raw", "bronze"], edges: ["raw-bronze"] },
    { title: "Bronze processing", text: `Written unchanged as Parquet: ${n(r.bronze)} records, ${m.columns.bronze} columns.`, nodes: ["bronze"], edges: ["bronze-s3"], slots: ["bronze"] },
    { title: "Move to Silver", text: "Bronze trips and the broadcast zone lookup feed the Silver transformation.", nodes: ["bronze", "lookup", "silver"], edges: ["bronze-silver", "lookup-silver"] },
    { title: "Validation and quality checks", text: "Timestamp order, duplicates, zone IDs, fare and distance flags.", nodes: ["silver"], edges: ["silver-s3"], slots: ["silver"], checks: [
      "Drop-off before pickup: " + r.quarantined + " rows", "Negative fares flagged: " + n(q.negativeFares), "Zero-distance trips flagged: " + n(q.zeroDistance), "Exact duplicates: " + q.exactDuplicates, "Invalid zone IDs: " + q.invalidZoneIds] },
    { title: "Valid records move on", text: `${n(r.silver)} records pass validation and continue to Gold.`, nodes: ["silver", "validated", "gold"], edges: ["silver-validated", "validated-gold"] },
    { title: "Invalid records to quarantine", text: `${r.quarantined} rows with drop-off earlier than pickup are held separately.`, nodes: ["silver", "quarantine"], edges: ["silver-quarantine", "quarantine-s3"], slots: ["quarantine"] },
    { title: "Gold datasets", text: `January window applied: ${n(r.goldTrips)} trips become three datasets.`, nodes: ["gold", "daily", "hourly", "zones"], edges: ["gold-daily", "gold-hourly", "gold-zones", "gold-s3"], slots: ["gold"] },
    { title: "Spark SQL analytics", text: "Gold datasets are queried for days, hours, zones, boroughs and averages.", nodes: ["daily", "hourly", "zones", "sql", "insights"], edges: ["daily-sql", "hourly-sql", "zones-sql", "sql-insights"] },
    { title: "Demonstration complete", text: "All stages walked through. Daily and zone totals match.", nodes: ["insights"], edges: [] }
  ];
  const STEP_MS = 2800;

  function create(ui) {
    let diagram, state = "idle", step = -1, elapsed = 0, speed = 1, last = 0, clock = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    function paint() {
      if (!diagram) return;
      const s = STEPS[step], done = state === "complete";
      const visited = new Set(), usedEdges = new Set(), slots = new Set();
      STEPS.slice(0, Math.max(step, 0)).forEach(p => { p.nodes.forEach(x => visited.add(x)); p.edges.forEach(x => usedEdges.add(x)); (p.slots || []).forEach(x => slots.add(x)); });
      Object.entries(diagram.nodes).forEach(([id, g]) => {
        const active = !done && s && s.nodes.includes(id);
        g.classList.toggle("active", !!active);
        g.classList.toggle("done", done || (visited.has(id) && !active));
      });
      Object.values(diagram.edges).forEach(e => {
        const active = !done && s && s.edges.includes(e.key);
        e.active = !!active;
        e.parts.concat(e.movers).forEach(p => { p.classList.toggle("active", !!active); p.classList.toggle("done", done || usedEdges.has(e.key)); });
      });
      diagram.svg.querySelectorAll("[data-slot]").forEach(x => {
        const id = x.dataset.slot;
        x.classList.toggle("active", !done && !!s && (s.slots || []).includes(id));
        x.classList.toggle("done", done || slots.has(id));
      });
      diagram.svg.classList.toggle("running", state !== "idle" && !done);
    }

    /* Keep the active stage on screen, unless the viewer is scrolling or has moved elsewhere. */
    let scrolledAt = -1e9;
    ["wheel", "touchmove"].forEach(ev => window.addEventListener(ev, () => scrolledAt = performance.now(), { passive: true }));
    function follow() {
      if (!diagram || state === "idle" || step < 1 || performance.now() - scrolledAt < 5000) return;
      const canvas = diagram.svg.parentElement.getBoundingClientRect();
      if (canvas.bottom < 0 || canvas.top > innerHeight) return;
      const ids = state === "complete" ? ["sql", "insights"] : STEPS[step].nodes;
      const boxes = ids.map(id => diagram.nodes[id].getBoundingClientRect());
      const top = document.querySelector(".top").offsetHeight + document.querySelector(".controls").offsetHeight + 12;
      const panel = document.querySelector(".console");
      const bottom = innerHeight - (window.matchMedia("(max-width: 1000px)").matches ? panel.offsetHeight + 20 : 12);
      let a = Math.min(...boxes.map(x => x.top)), b = Math.max(...boxes.map(x => x.bottom));
      if (b - a > bottom - top) { const x = boxes[boxes.length - 1]; a = x.top; b = x.bottom; }
      if (a >= top && b <= bottom) return;
      window.scrollBy({ top: (a + b) / 2 - (top + bottom) / 2, behavior: reduced.matches ? "instant" : "smooth" });
    }

    function render() {
      document.body.dataset.demo = state;
      const s = STEPS[step];
      ui.title.textContent = s ? s.title : "Ready to walk through the pipeline";
      ui.text.textContent = s ? s.text : "Select Run pipeline demo, or select any stage in the diagram for details.";
      ui.count.textContent = s ? `Step ${step + 1} of ${STEPS.length}` : `${STEPS.length} steps`;
      ui.checks.replaceChildren(...((s && s.checks) || []).map((c, i) => { const li = document.createElement("li"); li.textContent = c; li.style.setProperty("--i", i); return li; }));
      ui.steps.forEach((li, i) => {
        li.classList.toggle("current", i === step && state !== "complete");
        li.classList.toggle("past", i < step || state === "complete");
        if (i === step) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      ui.play.disabled = state === "running";
      ui.pause.disabled = state !== "running";
      ui.resume.disabled = state !== "paused";
      ui.restart.disabled = state === "idle";
      ui.reset.disabled = state === "idle";
      paint(); progress();
    }
    function progress() {
      const f = state === "complete" ? 1 : step < 0 ? 0 : (step + Math.min(elapsed / STEP_MS, 1)) / STEPS.length;
      ui.bar.style.transform = `scaleX(${f})`;
    }
    const go = (next) => { state = next; render(); };
    const start = () => { step = 0; elapsed = 0; clock = 0; go("running"); };
    const api = {
      run: start, restart: start,
      play: () => { if (state === "paused") go("running"); else if (state !== "running") start(); },
      pause: () => { if (state === "running") go("paused"); },
      resume: () => { if (state === "paused") go("running"); },
      reset: () => { step = -1; elapsed = 0; go("idle"); },
      jump: i => { step = i; elapsed = 0; go(i === STEPS.length - 1 ? "complete" : "paused"); scrolledAt = -1e9; follow(); },
      setSpeed: v => { speed = v; document.documentElement.style.setProperty("--speed", v); },
      attach: d => { diagram = d; render(); },
      get state() { return state; }, get step() { return step; }
    };

    function drawMovers() {
      if (!diagram) return;
      const idle = state === "idle" || state === "complete";
      Object.values(diagram.edges).forEach(e => {
        const show = !reduced.matches && (e.active || idle);
        const count = e.active ? 4 : 1;
        e.movers.forEach((mv, i) => {
          if (!show || i >= count || (idle && e.key.endsWith("-s3"))) { mv.style.display = "none"; return; }
          mv.style.display = "";
          const speedPx = e.active ? 150 : 45;
          let t = ((clock * speedPx / 1000) / Math.max(e.len, 90) + e.phase * (idle ? 1 : 0)) % 1;
          t = (t - (i === 0 ? 0 : i * 11 / e.len) + 1) % 1;
          const d = t * e.len, p = e.base.getPointAtLength(d), p2 = e.base.getPointAtLength(Math.min(d + 2, e.len)), p1 = e.base.getPointAtLength(Math.max(d - 2, 0));
          mv.setAttribute("transform", `translate(${p.x},${p.y}) rotate(${Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI})`);
        });
      });
    }
    function frame(now) {
      const dt = Math.min(now - (last || now), 100); last = now;
      if (state !== "paused") clock += dt * speed;
      if (state === "running") {
        elapsed += dt * speed;
        if (elapsed >= STEP_MS) {
          elapsed = 0; step++;
          if (step === STEPS.length - 1) state = "complete";
          render(); follow();
        } else progress();
      }
      drawMovers();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return api;
  }
  TAXI.demo = { create, STEPS };
})();
