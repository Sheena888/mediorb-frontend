/* PMV profile: shop details and hours (saved to pmvProfile), verification
   documents, and security. */
(function () {
  const content = window.renderPmvShell("profile", "Shop and settings");
  if (!content) return;
  let me = window.Auth.currentUser() || {};
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  content.innerHTML = `
    <div class="grid grid-2">
      <div class="card card-pad-lg">
        <div class="card-title">Shop information</div>
        <div class="mt-3">
          ${inp("Business name","bizName")}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            ${inp("Practice type","practiceType")}${inp("License number","license")}
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
            ${inp("State","state")}${inp("LGA","lga")}${inp("City / Community","city")}
          </div>
          ${inp("Shop address","address")}
        </div>
        <div class="card-title mt-4">Operating hours</div>
        <div class="mt-2" id="hours">
          ${DAYS.map(d => `<div class="row between" style="padding:6px 0">
            <label class="row gap-2"><input type="checkbox" class="day" data-d="${d}" checked/> ${d}</label>
            <div class="row gap-2"><input class="input hr" data-d="${d}" data-k="open" type="time" value="09:00" style="width:120px"/>
            <span class="muted">to</span><input class="input hr" data-d="${d}" data-k="close" type="time" value="17:00" style="width:120px"/></div>
          </div>`).join("")}
        </div>
        <button class="btn btn-primary btn-block mt-3" id="saveBtn">Save shop details</button>
      </div>

      <div>
        <div class="card card-pad-lg">
          <div class="card-title">Verification documents</div>
          <p class="muted small">Submit a document link for admin review.</p>
          <div class="field mt-2"><label class="label">Type</label>
            <select class="input" id="docType">
              <option value="PMV_LICENSE">PMV License</option><option value="NIN">NIN</option>
              <option value="MEDICAL_LICENSE">Medical License</option><option value="VOTERS_CARD">Voters Card</option><option value="OTHER">Other</option>
            </select></div>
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

  document.getElementById("saveBtn").onclick = saveProfile;
  document.getElementById("docBtn").onclick = submitDoc;
  document.getElementById("pwBtn").onclick = changePw;
  document.getElementById("logoutBtn").onclick = () => window.Auth.logout();

  loadMe(); loadDocs();

  async function loadMe() {
    try {
      me = await window.Auth.me();
      const p = me.pmvProfile || {};
      setVal("bizName", p.businessName); setVal("practiceType", p.practiceType);
      setVal("license", p.licenseNumber); setVal("address", p.address);
      const loc = p.location || {}; setVal("state", loc.state); setVal("lga", loc.lga); setVal("city", loc.city);
      if (p.operatingHours) applyHours(p.operatingHours);
    } catch {}
  }

  async function saveProfile() {
    const hours = {};
    document.querySelectorAll(".day").forEach(c => {
      const d = c.dataset.d;
      if (c.checked) {
        const open = document.querySelector(`.hr[data-d="${d}"][data-k="open"]`).value;
        const close = document.querySelector(`.hr[data-d="${d}"][data-k="close"]`).value;
        hours[d] = { open, close };
      }
    });
    const profile = {
      businessName: val("bizName"), practiceType: val("practiceType"), licenseNumber: val("license"),
      address: val("address"), location: { state: val("state"), lga: val("lga"), city: val("city") },
      operatingHours: hours,
    };
    const btn = document.getElementById("saveBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try { await window.api.patch("/users/me/profile", profile); window.UI.toast("Shop details saved", "ok"); }
    catch (e) { window.UI.toast(e.message || "Could not save", "err"); }
    finally { btn.disabled = false; btn.textContent = "Save shop details"; }
  }

  async function submitDoc() {
    const fileUrl = val("docUrl");
    if (!/^https?:\/\//.test(fileUrl)) return window.UI.toast("Enter a valid document URL", "err");
    const btn = document.getElementById("docBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      await window.api.post("/verification/documents", { type: val("docType"), fileUrl });
      window.UI.toast("Document submitted for review", "ok");
      document.getElementById("docUrl").value = ""; loadDocs();
    } catch (e) { window.UI.toast(e.message || "Could not submit", "err"); }
    finally { btn.disabled = false; btn.textContent = "Submit document"; }
  }

  async function loadDocs() {
    try {
      const docs = arr(await window.api.get("/verification/documents/mine"));
      const box = document.getElementById("docList");
      if (!docs.length) { box.innerHTML = `<div class="small muted">No documents submitted yet.</div>`; return; }
      box.innerHTML = docs.map(d => `<div class="row between" style="padding:8px 0;border-top:1px solid var(--border)">
        <span>${esc(window.UI.titleCase((d.type||"").replace(/_/g," ")))}</span>${window.UI.statusBadge(d.status||"PENDING")}</div>`).join("");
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

  function applyHours(h){ Object.keys(h).forEach(d => {
    const c = document.querySelector(`.day[data-d="${d}"]`); if (c) c.checked = true;
    if (h[d] && h[d].open) { const o=document.querySelector(`.hr[data-d="${d}"][data-k="open"]`); if(o)o.value=h[d].open; }
    if (h[d] && h[d].close){ const x=document.querySelector(`.hr[data-d="${d}"][data-k="close"]`); if(x)x.value=h[d].close; }
  }); }
  function inp(label,id,type){ return `<div class="field"><label class="label">${label}</label><input class="input" id="${id}" type="${type||"text"}"/></div>`; }
  function val(id){ const e=document.getElementById(id); return e?e.value.trim():""; }
  function setVal(id,v){ const e=document.getElementById(id); if(e&&v!=null) e.value=v; }
  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items||d.documents))||[]; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
