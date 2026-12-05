/* Stage inspector drawer. */
(function () {
  const $ = s => document.querySelector(s);
  let opener = null;
  const h = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
  const list = (items, cls) => { const u = h("ul", undefined, cls); items.forEach(i => u.appendChild(h("li", i))); return u; };
  function open(id, from) {
    const s = TAXI.stages[id]; if (!s) return;
    opener = from || document.activeElement;
    $("#panel-title").textContent = s.name;
    const body = $("#panel-body"); body.replaceChildren();
    const block = (label, node) => { body.appendChild(h("h4", label)); body.appendChild(node); };
    block("Purpose", h("p", s.purpose));
    block("Input dataset", h("p", s.input));
    block("Processing logic", list(s.logic));
    block("Output dataset", h("p", s.output, "path"));
    const dl = h("dl", undefined, "counts");
    s.counts.forEach(([k, v]) => { const d = h("div"); d.append(h("dt", k), h("dd", String(v))); dl.appendChild(d); });
    block("Record counts", dl);
    block("Technologies", list(s.tech, "chips"));
    block("Data quality checks", list(s.checks, "checks-list"));
    $("#panel").classList.add("open"); $("#panel").removeAttribute("inert"); $("#scrim").hidden = false;
    body.scrollTop = 0; $("#panel-close").focus();
  }
  function close() {
    if (!$("#panel").classList.contains("open")) return;
    $("#panel").classList.remove("open"); $("#panel").setAttribute("inert", ""); $("#scrim").hidden = true;
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  document.addEventListener("DOMContentLoaded", () => { $("#panel-close").onclick = close; $("#scrim").onclick = close; });
  TAXI.panel = { open, close };
})();
