/* Doctor profile: availability and specialties, verification documents, security. */
(function () {
  const content = window.renderDoctorShell("profile", "Profile and availability");
  if (!content) return;
  let me = window.Auth.currentUser() || {};
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  content.innerHTML = `
    <div class="grid grid-2">
      <div class="card card-pad-lg">
        <div class="card-title">Professional details</div>
        <div class="mt-3">
          ${inp("Specialty","specialty")}
          ${inp("Medical license number","license")}
          ${inp("Years of experience","years","number")}
          <div class="field"><label class="label">Consultation languages</label>
            <input class="input" id="langs" placeholder="e.g. English, Hausa" /></div>
        </div>
        <div class="card-title mt-4">Availability</div>
        <div class="mt-2" id="avail">
          ${DAYS.map(d => `<div class="row between" style="padding:6px 0">
            <label class="row gap-2"><input type="checkbox" class="day" data-d="${d}"/> ${d}</label>
            <div class="row gap-2"><input class="input hr" data-d="${d}" data-k="open" type="time" value="09:00" style="width:120px"/>
            <span class="muted">to</span><input class="input hr" data-d="${d}" data-k="close" type="time" value="16:00" style="width:120px"/></div></div>`).join("")}
        </div>
        <button class="btn btn-primary btn-block mt-3" id="saveBtn">Save profile</button>
      </div>

      <div>
        <div class="card card-pad-lg">
          <div class="card-title">Verification documents</div>
          <div class="field mt-2"><label class="label">Type</label>
            <select class="input" id="docType"><option value="MEDICAL_LICENSE">Medical License</option><option value="NIN">NIN</option><option value="OTHER">Other</option></select></div>
          ${inp("Document link (URL)","docUrl","url")}
          <button class="btn btn-ghost btn-block" id="docBtn">Submit document</button>
          <div id="docList" class="mt-3"></div>
        </div>
        <div class="card card-pad-lg mt-4">
          <div class="card-title">Security</div>
          ${inp("Current password","cur","password")}${inp("New password","nw","password")}
          <button class="btn btn-ghost btn-block" id="pwBtn">Update password</button>
        </div>
        <button class="btn btn-ghost btn-block mt-4" id="logoutBtn" style="color:var(--error);border-color:#f3c9c9">Sign out</button>
      </div>
    </div>`;

  document.getElementById("saveBtn").onclick = save;
  document.getElementById("docBtn").onclick = submitDoc;
  document.getElementById("pwBtn").onclick = changePw;
  document.getElementById("logoutBtn").onclick = () => window.Auth.logout();
  loadMe(); loadDocs();

  async function loadMe() {
    try {
      me = await window.Auth.me();
      const p = me.doctorProfile || {};
      setVal("specialty", p.specialty); setVal("license", p.licenseNumber); setVal("years", p.yearsOfExperience);
      if (Array.isArray(p.consultationLanguages)) document.getElementById("langs").value = p.consultationLanguages.join(", ");
      if (p.availability) Object.keys(p.availability).forEach(d => {
        const c = document.querySelector(`.day[data-d="${d}"]`); if (c) c.checked = true;
        const a = p.availability[d] || {};
        const o = document.querySelector(`.hr[data-d="${d}"][data-k="open"]`); if (o && a.open) o.value = a.open;
        const x = document.querySelector(`.hr[data-d="${d}"][data-k="close"]`); if (x && a.close) x.value = a.close;
      });
    } catch {}
  }

  async function save() {
    const availability = {};
    document.querySelectorAll(".day").forEach(c => { if (c.checked) {
      const d = c.dataset.d;
      availability[d] = { open: document.querySelector(`.hr[data-d="${d}"][data-k="open"]`).value,
                          close: document.querySelector(`.hr[data-d="${d}"][data-k="close"]`).value };
    }});
    const profile = {
      specialty: val("specialty"), licenseNumber: val("license"),
      yearsOfExperience: val("years") ? Number(val("years")) : undefined,
      consultationLanguages: val("langs") ? val("langs").split(",").map(s => s.trim()).filter(Boolean) : [],
      availability,
    };
    const btn = document.getElementById("saveBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try { await window.api.patch("/users/me/profile", profile); window.UI.toast("Profile saved", "ok"); }
    catch (e) { window.UI.toast(e.message || "Could not save", "err"); }
    finally { btn.disabled = false; btn.textContent = "Save profile"; }
  }

  async function submitDoc() {
    const fileUrl = val("docUrl");
    if (!/^https?:\/\//.test(fileUrl)) return window.UI.toast("Enter a valid document URL", "err");
    const btn = document.getElementById("docBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try { await window.api.post("/verification/documents", { type: val("docType"), fileUrl });
      window.UI.toast("Submitted for review", "ok"); document.getElementById("docUrl").value=""; loadDocs(); }
    catch (e) { window.UI.toast(e.message || "Could not submit", "err"); }
    finally { btn.disabled = false; btn.textContent = "Submit document"; }
  }
  async function loadDocs() {
    try { const docs = arr(await window.api.get("/verification/documents/mine"));
      const box = document.getElementById("docList");
      box.innerHTML = docs.length ? docs.map(d => `<div class="row between" style="padding:8px 0;border-top:1px solid var(--border)">
        <span>${esc(window.UI.titleCase((d.type||"").replace(/_/g," ")))}</span>${window.UI.statusBadge(d.status||"PENDING")}</div>`).join("")
        : `<div class="small muted">No documents yet.</div>`;
    } catch {}
  }
  async function changePw() {
    const cur = val("cur"), nw = val("nw");
    if (!cur || nw.length < 6) return window.UI.toast("New password must be 6+ characters", "err");
    const btn = document.getElementById("pwBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try { await window.api.post("/auth/change-password", { currentPassword: cur, newPassword: nw });
      window.UI.toast("Password updated", "ok"); document.getElementById("cur").value=""; document.getElementById("nw").value=""; }
    catch (e) { window.UI.toast(e.message || "Could not update", "err"); }
    finally { btn.disabled = false; btn.textContent = "Update password"; }
  }
  function inp(label,id,type){ return `<div class="field"><label class="label">${label}</label><input class="input" id="${id}" type="${type||"text"}"/></div>`; }
  function val(id){ const e=document.getElementById(id); return e?e.value.trim():""; }
  function setVal(id,v){ const e=document.getElementById(id); if(e&&v!=null) e.value=v; }
  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items||d.documents))||[]; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
