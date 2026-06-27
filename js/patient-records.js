/* Patient records: consultations, prescriptions, and medical records in tabs. */
(function () {
  const content = window.renderPatientShell("records", "Medical records");
  if (!content) return;
  const me = window.Auth.currentUser() || {};

  content.innerHTML = `
    <div class="tabs">
      <button class="tabbtn active" data-tab="consultations">Consultations</button>
      <button class="tabbtn" data-tab="prescriptions">Prescriptions</button>
      <button class="tabbtn" data-tab="records">Records</button>
    </div>
    <div class="card card-pad-lg mt-4" id="tabBody"><div class="skeleton" style="height:60px"></div></div>
    <style>
      .tabs{display:flex;gap:8px;border-bottom:1px solid var(--border)}
      .tabbtn{padding:10px 16px;border:none;background:none;font:inherit;font-weight:700;color:var(--text-muted);cursor:pointer;border-bottom:2px solid transparent}
      .tabbtn.active{color:var(--primary);border-bottom-color:var(--primary)}
      .rx{border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:10px}
      .rx-h{font-weight:700}.rx-i{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed var(--border)}
      .rx-i:last-child{border-bottom:none}
    </style>`;

  const cache = {};
  document.querySelectorAll(".tabbtn").forEach(b => b.onclick = () => {
    document.querySelectorAll(".tabbtn").forEach(x => x.classList.remove("active"));
    b.classList.add("active"); show(b.dataset.tab);
  });
  show("consultations");

  async function show(tab) {
    const box = document.getElementById("tabBody");
    box.innerHTML = `<div class="skeleton" style="height:60px"></div>`;
    try {
      if (!cache[tab]) cache[tab] = await fetchTab(tab);
      box.innerHTML = render(tab, cache[tab]);
    } catch (e) {
      box.innerHTML = `<div class="empty">Could not load ${tab}.<br><span class="small">${window.UI.esc(e.message||"")}</span></div>`;
    }
  }

  function fetchTab(tab) {
    if (tab === "consultations") return window.api.get("/consultations").then(list);
    if (tab === "prescriptions") return window.api.get("/prescriptions").then(list);
    return window.api.get("/records/" + me.id).then(list);
  }
  function list(d){ return Array.isArray(d) ? d : (d && (d.data || d.items)) || []; }

  function render(tab, items) {
    if (!items.length) return `<div class="empty">Nothing here yet.</div>`;
    if (tab === "consultations") return items.map(c => `
      <div class="list-row"><div class="row gap-3"><div class="dot">🩺</div>
        <div><div style="font-weight:700">${c.doctor ? "Dr. "+esc(c.doctor.firstName)+" "+esc(c.doctor.lastName) : "Consultation"}</div>
        <div class="small muted">${esc(c.notes ? trunc(c.notes) : (c.language||"")) } · ${window.UI.fmtDay(c.startedAt||c.createdAt)}</div></div></div>
        ${window.UI.statusBadge(c.status)}</div>`).join("");
    if (tab === "prescriptions") return items.map(p => `
      <div class="rx"><div class="rx-h">${window.UI.fmtDay(p.issuedAt||p.createdAt)} · ${p.doctor?"Dr. "+esc(p.doctor.firstName)+" "+esc(p.doctor.lastName):"Prescription"}</div>
        ${(p.items||p.medications||[]).map(m => `<div class="rx-i"><span>${esc(m.drug||m.name||"Medication")}</span><span class="muted">${esc(m.dosage||"")} ${esc(m.frequency||"")}</span></div>`).join("") || `<div class="small muted mt-2">No items listed</div>`}
      </div>`).join("");
    return items.map(r => `
      <div class="list-row"><div class="row gap-3"><div class="dot">🗂</div>
        <div><div style="font-weight:700">${esc(window.UI.titleCase(r.type||"Record"))}</div>
        <div class="small muted">${r.author?("by "+esc(r.author.firstName)+" "+esc(r.author.lastName)):""} · ${window.UI.fmtDay(r.createdAt)}</div></div></div></div>`).join("");
  }
  function esc(s){ return window.UI.esc(s ?? ""); }
  function trunc(s){ s=String(s); return s.length>60?s.slice(0,60)+"…":s; }
})();
