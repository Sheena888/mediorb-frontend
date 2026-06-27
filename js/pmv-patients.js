/* PMV patients: look up existing patients or register a walk-in, then act on them
   (add to queue, issue a health card, or book a consultation). */
(function () {
  const content = window.renderPmvShell("patients", "Patients");
  if (!content) return;
  let doctors = [];

  content.innerHTML = `
    <div class="grid grid-2">
      <div class="card card-pad-lg">
        <div class="card-title">Find a patient</div>
        <div class="row gap-2 mt-3">
          <input class="input" id="search" placeholder="Search by name or phone" />
          <button class="btn btn-solid" id="searchBtn">Search</button>
        </div>
        <div id="results" class="mt-3"><div class="empty">Search to find a patient, or register a new one.</div></div>
      </div>

      <div class="card card-pad-lg">
        <div class="card-title">Register a walk-in</div>
        <p class="muted small">You vouch for this patient, so their phone is marked verified.</p>
        <div class="two mt-3" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          ${inp("First name","wFirst")}${inp("Last name","wLast")}
        </div>
        ${inp("Phone","wPhone","tel")}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div class="field"><label class="label">Gender</label>
            <select class="input" id="wGender"><option value="">—</option><option>MALE</option><option>FEMALE</option><option>OTHER</option></select></div>
          <div class="field"><label class="label">Language</label>
            <select class="input" id="wLang"><option>ENGLISH</option><option>HAUSA</option><option>YORUBA</option><option>IGBO</option><option>PIDGIN</option></select></div>
        </div>
        ${inp("Blood group (optional)","wBlood")}
        <button class="btn btn-primary btn-block mt-2" id="regBtn">Register patient</button>
        <div id="regResult" class="mt-3"></div>
      </div>
    </div>
    <div id="modal"></div>`;

  document.getElementById("searchBtn").onclick = search;
  document.getElementById("search").addEventListener("keydown", e => { if (e.key === "Enter") search(); });
  document.getElementById("regBtn").onclick = register;
  window.api.get("/catalog/doctors", { auth: false }).then(d => doctors = arr(d)).catch(()=>{});

  async function search() {
    const q = document.getElementById("search").value.trim();
    const box = document.getElementById("results");
    box.innerHTML = `<div class="skeleton" style="height:54px"></div>`;
    try {
      const list = arr(await window.api.get("/pmv/patients" + (q ? "?search=" + encodeURIComponent(q) : "")));
      renderResults(list);
    } catch (e) { box.innerHTML = `<div class="empty">${esc(e.message || "Search failed")}</div>`; }
  }

  function renderResults(list) {
    const box = document.getElementById("results");
    if (!list.length) { box.innerHTML = `<div class="empty">No patients found.</div>`; return; }
    box.innerHTML = list.map(p => `
      <div class="card" style="margin-bottom:10px;padding:12px 14px">
        <div class="row between">
          <div class="row gap-3"><div class="dot">${window.UI.initials(p.firstName,p.lastName)}</div>
            <div><div style="font-weight:700">${esc(p.firstName)} ${esc(p.lastName)}</div>
            <div class="small muted">${esc(p.phone||"")}</div></div></div>
        </div>
        <div class="row gap-2 mt-3">
          <button class="btn btn-ghost" style="padding:8px 12px" data-act="queue" data-id="${p.id||p._id}">Add to queue</button>
          <button class="btn btn-ghost" style="padding:8px 12px" data-act="card" data-id="${p.id||p._id}">Issue card</button>
          <button class="btn btn-ghost" style="padding:8px 12px" data-act="book" data-id="${p.id||p._id}">Book</button>
        </div>
      </div>`).join("");
    box.querySelectorAll("button[data-act]").forEach(b => b.onclick = () => act(b.dataset.act, b.dataset.id, b));
  }

  async function act(kind, patientId, btn) {
    const old = btn.textContent; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      if (kind === "queue") { await window.api.post("/queue/join", { patientId }); window.UI.toast("Added to the queue", "ok"); }
      else if (kind === "card") { await window.api.post(`/health-card/${patientId}/issue`, {}); window.UI.toast("Health card issued", "ok"); }
      else if (kind === "book") { return openBook(patientId, btn, old); }
    } catch (e) { window.UI.toast(e.message || "Action failed", "err"); }
    finally { if (kind !== "book") { btn.disabled = false; btn.textContent = old; } }
  }

  function openBook(patientId, btn, old) {
    btn.disabled = false; btn.textContent = old;
    const docOpts = doctors.map(d => `<option value="${d._id}">Dr. ${esc(d.firstName)} ${esc(d.lastName)}</option>`).join("");
    document.getElementById("modal").innerHTML = `
      <div class="overlay"><div class="sheet card card-pad-lg">
        <div class="card-title">Book a consultation</div>
        <div class="field mt-3"><label class="label">Doctor</label><select class="input" id="bDoc">${docOpts||"<option>First available</option>"}</select></div>
        <div class="field"><label class="label">Date and time</label><input class="input" id="bWhen" type="datetime-local" /></div>
        <div class="field"><label class="label">Reason</label><input class="input" id="bReason" placeholder="Reason for visit" /></div>
        <div class="row gap-2"><button class="btn btn-ghost" id="bCancel" style="flex:1">Cancel</button>
          <button class="btn btn-primary" id="bGo" style="flex:1">Book</button></div>
      </div></div>
      <style>.overlay{position:fixed;inset:0;background:rgba(13,43,85,.4);display:flex;align-items:center;justify-content:center;z-index:50;padding:18px}.sheet{width:100%;max-width:420px}</style>`;
    document.getElementById("bCancel").onclick = () => document.getElementById("modal").innerHTML = "";
    document.getElementById("bGo").onclick = async () => {
      const when = document.getElementById("bWhen").value;
      const body = { patientId, channel: "PMV", doctorId: document.getElementById("bDoc").value || undefined,
        scheduledAt: when ? new Date(when).toISOString() : new Date().toISOString(),
        reason: document.getElementById("bReason").value || undefined };
      try { await window.api.post("/appointments", body); window.UI.toast("Appointment booked", "ok"); document.getElementById("modal").innerHTML = ""; }
      catch (e) { window.UI.toast(e.message || "Could not book", "err"); }
    };
  }

  async function register() {
    const body = {
      firstName: val("wFirst"), lastName: val("wLast"), phone: val("wPhone"),
      gender: val("wGender") || undefined, preferredLanguage: val("wLang"),
      bloodGroup: val("wBlood") || undefined,
    };
    if (!body.firstName || !body.lastName || !body.phone) return window.UI.toast("Name and phone are required", "err");
    const btn = document.getElementById("regBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const res = await window.api.post("/pmv/patients", body);
      const temp = res && res.temporaryPassword;
      document.getElementById("regResult").innerHTML =
        `<div class="card" style="background:#effbf7;border-color:#bfeee3">
          <b style="color:#047857">Patient registered.</b>
          ${temp ? `<div class="small mt-2">Temporary password for them: <b>${esc(temp)}</b> (give it to the patient)</div>` : ""}
         </div>`;
      window.UI.toast("Patient registered", "ok");
      ["wFirst","wLast","wPhone","wBlood"].forEach(id => document.getElementById(id).value = "");
    } catch (e) { window.UI.toast(e.message || "Could not register", "err"); }
    finally { btn.disabled = false; btn.textContent = "Register patient"; }
  }

  function inp(label,id,type){ return `<div class="field"><label class="label">${label}</label><input class="input" id="${id}" type="${type||"text"}"/></div>`; }
  function val(id){ const e=document.getElementById(id); return e?e.value.trim():""; }
  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items||d.patients))||[]; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
