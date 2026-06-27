/* Doctor appointments: confirm or decline, and start a consultation. */
(function () {
  const content = window.renderDoctorShell("appts", "Appointments");
  if (!content) return;

  content.innerHTML = `<div class="card card-pad-lg">
    <div class="card-title">Appointment requests</div>
    <div id="list" class="mt-3"><div class="skeleton" style="height:56px"></div></div></div>`;

  load();
  async function load() {
    const box = document.getElementById("list");
    try {
      const items = arr(await window.api.get("/appointments"));
      if (!items.length) { box.innerHTML = `<div class="empty">No appointments yet.</div>`; return; }
      box.innerHTML = items.map(a => {
        const p = a.patient || {}, st = String(a.status||"").toUpperCase();
        return `<div class="card" style="margin-bottom:10px;padding:12px 14px">
          <div class="row between">
            <div class="row gap-3"><div class="dot">${window.UI.initials(p.firstName,p.lastName)}</div>
              <div><div style="font-weight:700">${esc(p.firstName)} ${esc(p.lastName)}</div>
              <div class="small muted">${esc(a.reason||"Consultation")} · ${window.UI.fmtDay(a.scheduledAt)}</div></div></div>
            ${window.UI.statusBadge(a.status)}</div>
          <div class="row gap-2 mt-3">
            ${st==="PENDING" ? `<button class="btn btn-solid" style="padding:8px 12px" data-act="CONFIRMED" data-id="${a._id||a.id}">Confirm</button>
              <button class="btn btn-ghost" style="padding:8px 12px" data-act="CANCELLED" data-id="${a._id||a.id}">Decline</button>` : ""}
            <button class="btn btn-ghost" style="padding:8px 12px" data-start="${p._id||p.id||""}">Start consultation</button>
          </div></div>`;
      }).join("");
      box.querySelectorAll("button[data-act]").forEach(b => b.onclick = () => setStatus(b.dataset.id, b.dataset.act, b));
      box.querySelectorAll("button[data-start]").forEach(b => b.onclick = () => startConsult(b.dataset.start, b));
    } catch (e) { box.innerHTML = `<div class="empty">Could not load appointments.</div>`; }
  }

  async function setStatus(id, status, btn) {
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try { await window.api.patch("/appointments/" + id + "/status", { status });
      window.UI.toast(status === "CONFIRMED" ? "Confirmed" : "Declined", "ok"); load(); }
    catch (e) { window.UI.toast(e.message || "Could not update", "err"); btn.disabled = false; }
  }
  async function startConsult(patientId, btn) {
    if (!patientId) return window.UI.toast("No patient id on this request", "err");
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try { const c = await window.api.post("/consultations", { patientId });
      window.location.href = "/doctor/consultation.html?id=" + (c._id || c.id); }
    catch (e) { window.UI.toast(e.message || "Could not start", "err"); btn.disabled = false; btn.textContent = "Start consultation"; }
  }
  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items))||[]; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
