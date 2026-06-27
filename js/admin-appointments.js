/* Admin appointments: oversight of all appointments across the platform. */
(function () {
  const content = window.renderAdminShell("appts", "All appointments");
  if (!content) return;
  content.innerHTML = `<div class="card card-pad-lg"><div class="card-title">Appointments</div>
    <div id="list" class="mt-3"><div class="skeleton" style="height:56px"></div></div></div>`;
  load();
  async function load() {
    const box = document.getElementById("list");
    try {
      const items = arr(await window.api.get("/admin/appointments"));
      if (!items.length) { box.innerHTML = `<div class="empty">No appointments yet.</div>`; return; }
      box.innerHTML = items.map(a => {
        const p = a.patient || {}, d = a.doctor || {};
        return `<div class="list-row">
          <div class="row gap-3"><div class="dot">📅</div>
            <div><div style="font-weight:700">${esc(p.firstName)} ${esc(p.lastName)} ${d.firstName?("→ Dr. "+esc(d.firstName)+" "+esc(d.lastName)):""}</div>
            <div class="small muted">${esc(a.reason||"Consultation")} · ${esc(a.channel||"APP")} · ${window.UI.fmtDay(a.scheduledAt)}</div></div></div>
          ${window.UI.statusBadge(a.status)}</div>`;
      }).join("");
    } catch (e) { box.innerHTML = `<div class="empty">${esc(e.message||"Could not load appointments")}</div>`; }
  }
  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items))||[]; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
