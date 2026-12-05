/* Small dependency-free charts. Every value comes from metrics.js or the Gold export. */
(function () {
  const m = TAXI.metrics;
  const n = v => v.toLocaleString("en-US");
  const usd = v => "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

  function columns(host, items, max, ticks, fmtTick) {
    host.replaceChildren();
    const readout = h("p", "readout"); readout.setAttribute("aria-live", "polite");
    const wrap = h("div", "plot"), axis = h("div", "yaxis"), cols = h("div", "cols");
    ticks.forEach(t => { const s = h("span", "", fmtTick(t)); s.style.bottom = (t / max * 100) + "%"; axis.appendChild(s); const g = h("i", "grid"); g.style.bottom = s.style.bottom; cols.appendChild(g); });
    const initial = items.find(i => i.peak) || items[0];
    readout.textContent = initial.tip;
    items.forEach(it => {
      const b = h("button", "col" + (it.value == null ? " missing" : "") + (it.peak ? " peak" : ""));
      b.type = "button"; b.setAttribute("aria-label", it.tip); b.title = it.tip;
      const bar = h("span", "bar"); bar.style.height = it.value == null ? "100%" : (it.value / max * 100) + "%";
      b.append(bar, h("em", "", it.label));
      ["mouseenter", "focus", "click"].forEach(ev => b.addEventListener(ev, () => readout.textContent = it.tip));
      cols.appendChild(b);
    });
    wrap.append(axis, cols); host.append(readout, wrap);
  }
  function rows(host, items) {
    const max = Math.max(...items.map(i => i.value));
    host.replaceChildren(...items.map(i => {
      const r = h("div", "hrow" + (i.hi ? " hi" : ""));
      const track = h("span", "track"), fill = h("span", "fill"); fill.style.width = Math.max(i.value / max * 100, i.value ? 0.6 : 0) + "%"; track.appendChild(fill);
      r.append(h("span", "name", i.label), track, h("span", "val", i.text));
      return r;
    }));
  }
  function daily() {
    const x = TAXI.goldExport;
    const full = x && x.daily && x.daily.length === m.gold.dailyRows;
    const data = new Map((full ? x.daily : m.dailyCaptured).map(d => [d[0], d]));
    const items = Array.from({ length: 31 }, (_, i) => {
      const day = i + 1, d = data.get(day);
      return { label: day % 5 === 1 || day === 16 || day === 31 ? String(day) : "", value: d ? d[2] : null, peak: day === 16,
        tip: d ? `${day} January: ${usd(d[2])} from ${n(d[1])} trips` : `${day} January: value not saved in the repository` };
    });
    columns(document.querySelector("#chart-daily"), items, 4e6, [0, 1e6, 2e6, 3e6, 4e6], v => v ? "$" + v / 1e6 + "M" : "0");
    document.querySelector("#daily-note").textContent = full
      ? "All 31 days, loaded from the Gold export."
      : `${data.size} of 31 days are saved in the repository (1–9 and 16 January). Hatched columns are not estimated. Run tools/export_metrics.py to fill them.`;
  }
  function hourly() {
    const items = m.hourly.map((v, i) => ({ label: i % 3 === 0 ? String(i).padStart(2, "0") : "", value: v, peak: i === m.gold.peakHour, tip: `${String(i).padStart(2, "0")}:00 hour: ${n(v)} trips` }));
    columns(document.querySelector("#chart-hourly"), items, 3e5, [0, 1e5, 2e5, 3e5], v => v ? v / 1e3 + "k" : "0");
  }
  function zones(metric) {
    const list = [...m.topZones].sort((a, b) => b[metric] - a[metric]);
    rows(document.querySelector("#chart-zones"), list.map(z => ({ label: z.zone + ", " + z.borough, value: z[metric], text: metric === "trips" ? n(z.trips) : usd(z.revenue), hi: z.zone === "JFK Airport" })));
  }
  function boroughs() {
    const host = document.querySelector("#chart-borough"), x = TAXI.goldExport;
    if (x && x.boroughs && x.boroughs.length) {
      rows(host, x.boroughs.map(b => ({ label: b.borough, value: b.revenue, text: usd(b.revenue) })));
      return;
    }
    const e = h("div", "empty");
    e.append(h("strong", "", "Borough totals are not saved in the repository yet"),
      h("p", "", "The query exists in src/sql_analytics.py, but its output was not committed. Export your Gold data to draw this chart:"),
      h("code", "", "python visualization/tools/export_metrics.py --gold /data/gold"));
    host.replaceChildren(e);
  }
  function payments() {
    rows(document.querySelector("#chart-payments"), m.paymentTypes.map(p => ({ label: `${p.code} ${p.label}`, value: p.negative, text: `${n(p.negative)} of ${n(p.total)}` })));
  }
  TAXI.charts = { draw() { daily(); hourly(); zones("trips"); boroughs(); payments(); }, zones };
})();
