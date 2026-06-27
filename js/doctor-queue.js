/* Doctor queue: waiting patients. Start a consultation to open the room. */
(function () {
  const content = window.renderDoctorShell("queue", "Queue");
  if (!content) return;

  content.innerHTML = `<div class="card card-pad-lg">
    <div class="row between"><div class="card-title">Patients waiting</div>
      <button class="btn btn-ghost" id="refresh" style="padding:8px 14px">Refresh</button></div>
    <div id="list" class="mt-3"><div class="skeleton" style="height:56px"></div></div></div>`;

  document.getElementById("refresh").onclick = load;
  load();
  const timer = setInterval(load, 8000);
  window.addEventListener("beforeunload", () => clearInterval(timer));

  async function load() {
    const box = document.getElementById("list");
    try {
      const items = arr(await window.api.get("/queue"));
      if (!items.length) { box.innerHTML = `<div class="empty">No one is waiting right now.</div>`; return; }
      box.innerHTML = items.map((q, i) => {
        const p = q.patient || {};
        return `<div class="list-row">
          <div class="row gap-3"><div class="dot">${q.queueNumber || ("#" + (q.position || i + 1))}</div>
            <div><div style="font-weight:700">${esc(p.firstName)} ${esc(p.lastName)}</div>
            <div class="small muted">${esc(p.phone||"")} · ${window.UI.titleCase(q.status||"WAITING")}</div></div></div>
          <button class="btn btn-primary" style="padding:8px 14px" data-pid="${p._id||p.id||""}" data-qid="${q._id||q.id||""}">Start consultation</button>
        </div>`;
      }).join("");
      box.querySelectorAll("button[data-pid]").forEach(b => b.onclick = () => start(b.dataset.pid, b.dataset.qid, b));
    } catch (e) { box.innerHTML = `<div class="empty">Could not load the queue.</div>`; }
  }

  async function start(patientId, queueId, btn) {
    if (!patientId) return window.UI.toast("This entry has no patient id", "err");
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const c = await window.api.post("/consultations", { patientId });
      const id = c && (c._id || c.id || (c.consultation && c.consultation._id));
      if (queueId) { try { await window.api.patch("/queue/" + queueId, { status: "IN_CONSULTATION" }); } catch {} }
      window.location.href = "/doctor/consultation.html?id=" + id;
    } catch (e) { window.UI.toast(e.message || "Could not start", "err"); btn.disabled = false; btn.textContent = "Start consultation"; }
  }
  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items||d.queue))||[]; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
