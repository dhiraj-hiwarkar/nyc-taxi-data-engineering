/* SVG architecture diagram: two hand-set layouts (wide and narrow) built from one graph. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const m = TAXI.metrics, r = m.records;
  const n = v => v.toLocaleString("en-US");
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const NODES = {
    tlc: ["NYC TLC trip data", "Parquet, " + m.period, "blue"],
    lookup: ["Taxi zone lookup", "CSV", "blue"],
    raw: ["Raw data", n(r.raw) + " records", "cyan"],
    bronze: ["Bronze layer", n(r.bronze) + " records", "bronze"],
    silver: ["Silver layer", "Validate, flag, enrich", "silver"],
    quarantine: ["Quarantine", r.quarantined + " records", "red"],
    validated: ["Validated data", n(r.silver) + " records", "teal"],
    gold: ["Gold layer", n(r.goldTrips) + " trips", "gold"],
    daily: ["Daily revenue", m.gold.dailyRows + " rows", "gold"],
    hourly: ["Hourly demand", m.gold.hourlyRows + " rows", "gold"],
    zones: ["Popular zones", m.gold.zoneRows + " rows", "gold"],
    sql: ["Spark SQL", "Queries on Gold", "violet"],
    insights: ["Business insights", "Demand, revenue, zones", "teal"]
  };
  const LAYOUTS = {
    wide: {
      view: [1000, 1070],
      pos: { tlc: [470, 50, 230], lookup: [790, 50, 210], raw: [590, 165, 270], bronze: [590, 280, 270], silver: [590, 395, 270],
        quarantine: [360, 525, 210], validated: [700, 525, 240], gold: [590, 660, 270], daily: [380, 785, 195], hourly: [590, 785, 195], zones: [800, 785, 195],
        sql: [590, 905, 270], insights: [590, 1015, 270] },
      lake: { x: 16, y: 120, w: 180, h: 590 },
      slots: { raw: 165, bronze: 280, silver: 395, quarantine: 525, gold: 660 },
      extra: {
        "lookup-silver": "M860 82 C 930 200, 860 380, 725 395",
        "raw-s3": "M455 165 L 180 165", "bronze-s3": "M455 280 L 180 280", "silver-s3": "M455 395 L 180 395",
        "quarantine-s3": "M255 525 L 180 525", "gold-s3": "M455 660 L 180 660"
      }
    },
    narrow: {
      view: [400, 1330],
      pos: { tlc: [102, 45, 184], lookup: [298, 45, 184], raw: [200, 160, 270], bronze: [200, 270, 270], silver: [200, 380, 270],
        quarantine: [102, 505, 184], validated: [298, 505, 184], gold: [200, 635, 270], daily: [69, 755, 126], hourly: [200, 755, 126], zones: [331, 755, 126],
        sql: [200, 875, 270], insights: [200, 985, 270] },
      lake: { x: 16, y: 1055, w: 368, h: 262 },
      slots: { raw: 1115, bronze: 1155, silver: 1195, quarantine: 1235, gold: 1275 },
      extra: { "lookup-silver": "M385 77 C 405 150, 398 340, 335 372" }
    }
  };
  const EDGES = [
    ["tlc", "raw"], ["lookup", "raw"], ["raw", "bronze"], ["bronze", "silver"], ["lookup", "silver", "lookup"],
    ["silver", "quarantine", "bad"], ["silver", "validated"], ["validated", "gold"],
    ["gold", "daily"], ["gold", "hourly"], ["gold", "zones"], ["daily", "sql"], ["hourly", "sql"], ["zones", "sql"], ["sql", "insights"],
    ["raw", "s3", "lake"], ["bronze", "s3", "lake"], ["silver", "s3", "lake"], ["quarantine", "s3", "lake"], ["gold", "s3", "lake"]
  ];
  const H = 64;

  function build(svg, narrow, onSelect) {
    const L = LAYOUTS[narrow ? "narrow" : "wide"];
    svg.replaceChildren();
    svg.setAttribute("viewBox", "0 0 " + L.view.join(" "));
    const gEdges = el("g", {}, svg), gFlow = el("g", { "aria-hidden": "true" }, svg), gNodes = el("g", {}, svg);
    const nodes = {}, edges = {};

    const interactive = (g, id, label) => {
      g.setAttribute("tabindex", "0"); g.setAttribute("role", "button");
      g.setAttribute("aria-label", label + ". Show details");
      g.dataset.id = id;
      g.addEventListener("click", e => { e.stopPropagation(); onSelect(id, g); });
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(id, g); } });
      nodes[id] = g;
    };

    /* S3 lake */
    const k = L.lake;
    const lake = el("g", { class: "node lake" }, gNodes);
    el("rect", { x: k.x, y: k.y, width: k.w, height: k.h, rx: 14, class: "box" }, lake);
    el("text", { x: k.x + k.w / 2, y: k.y - (narrow ? -22 : 28), class: "title" }, lake).textContent = "AWS S3 data lake";
    if (!narrow) el("text", { x: k.x + k.w / 2, y: k.y - 10, class: "sub" }, lake).textContent = "via Hadoop S3A";
    Object.entries(L.slots).forEach(([layer, y]) => {
      const s = el("g", { class: "slot", "data-slot": layer }, lake);
      el("rect", { x: k.x + 14, y: y - 16, width: k.w - 28, height: 32, rx: 7 }, s);
      el("text", { x: k.x + k.w / 2, y: y + 5 }, s).textContent = layer + "/";
    });
    interactive(lake, "s3", "AWS S3 data lake");

    Object.entries(NODES).forEach(([id, [title, sub, tone]]) => {
      const [cx, cy, w] = L.pos[id];
      const g = el("g", { class: "node tone-" + tone + (w < 150 ? " small" : "") }, gNodes);
      el("rect", { x: cx - w / 2, y: cy - H / 2, width: w, height: H, rx: 12, class: "box" }, g);
      el("rect", { x: cx - w / 2 + 8, y: cy - 18, width: 4, height: 36, rx: 2, class: "stripe" }, g);
      el("text", { x: cx + 4, y: cy - 4, class: "title" }, g).textContent = title;
      el("text", { x: cx + 4, y: cy + 17, class: "sub" }, g).textContent = sub;
      const tick = el("g", { class: "tick", transform: `translate(${cx + w / 2 - 4},${cy - H / 2 + 4})` }, g);
      el("circle", { r: 10 }, tick); el("path", { d: "M-4 0 L-1 3.5 L5 -3" }, tick);
      interactive(g, id, title + ", " + sub);
    });

    EDGES.forEach(([a, b, kind]) => {
      const key = a + "-" + b;
      let d = L.extra[key];
      if (!d) {
        if (b === "s3") return;
        const [x1, y1] = L.pos[a], [x2, y2] = L.pos[b];
        const sy = y1 + H / 2, ey = y2 - H / 2 - 3, mid = (sy + ey) / 2;
        const sx = a === "lookup" ? x1 - 40 : x1;
        const ex = b === "sql" ? x2 + (x1 - x2) * 0.35 : a === "lookup" ? x2 + 70 : a === "tlc" ? x2 - 40 : x2;
        d = `M${sx} ${sy} C ${sx} ${mid}, ${ex} ${mid}, ${ex} ${ey}`;
      }
      const cls = "edge" + (kind ? " " + kind : "");
      const base = el("path", { d, class: cls + " base" }, gEdges);
      const dash = el("path", { d, class: cls + " dash" }, gEdges);
      const len = base.getTotalLength();
      const tip = base.getPointAtLength(len), back = base.getPointAtLength(Math.max(0, len - 6));
      const ang = Math.atan2(tip.y - back.y, tip.x - back.x) * 180 / Math.PI;
      const head = el("path", { d: "M-8 -5 L2 0 L-8 5 Z", class: cls + " head", transform: `translate(${tip.x},${tip.y}) rotate(${ang})` }, gEdges);
      const movers = [0, 1, 2, 3].map(i => i === 0
        ? el("path", { d: "M-6 -6 L5 0 L-6 6 L-3 0 Z", class: cls + " mover chevron" }, gFlow)
        : el("circle", { r: 3.2 - i * 0.4, class: cls + " mover dot" }, gFlow));
      edges[key] = { key, base, parts: [base, dash, head], movers, len, phase: Math.random() };
    });
    return { nodes, edges, svg };
  }
  TAXI.diagram = { build };
})();
