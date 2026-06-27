/* Doctor consultations list. Open one to resume the room. */
(function () {
  const content = window.renderDoctorShell("consults", "Consultations");
  if (!content) return;
  content.innerHTML = `<div class="card card-pad-lg"><div class="card-title">Consultations</div>
    <div id="list" class="mt-3"><div class="skeleton" style="height:56px"></div></div></div>`;
  load();
  async function load() {
    const box = document.getElementById("list");
    try {
      const items = arr(await window.api.get("/consultations"));
      if (!items.length) { box.innerHTML = `<div class="empty">No consultations yet.</div>`; return; }
      box.innerHTML = items.map(c => {
        const p = c.patient || {};
        return `<div class="list-row" style="cursor:pointer" onclick="location.href='/doctor/consultation.html?id=${c._id||c.id}'">
          <div class="row gap-3"><div class="dot">🩺</div>
            <div><div style="font-weight:700">${esc(p.firstName)} ${esc(p.lastName)}</div>
            <div class="small muted">${esc(c.language||"")} · ${window.UI.fmtDay(c.startedAt||c.createdAt)}</div></div></div>
          ${window.UI.statusBadge(c.status)}</div>`;
      }).join("");
    } catch (e) { box.innerHTML = `<div class="empty">Could not load consultations.</div>`; }
  }
  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items))||[]; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
