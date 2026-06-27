/* Admin users: list, filter, create accounts, activate or deactivate. */
(function () {
  const content = window.renderAdminShell("users", "User management");
  if (!content) return;

  content.innerHTML = `
    <div class="row between" style="flex-wrap:wrap;gap:12px">
      <div class="row gap-2">
        <select class="input" id="roleFilter" style="width:auto">
          <option value="">All roles</option><option>PATIENT</option><option>PMV</option><option>DOCTOR</option><option>ADMIN</option>
        </select>
        <input class="input" id="search" placeholder="Search name or phone" />
        <button class="btn btn-solid" id="searchBtn">Search</button>
      </div>
      <button class="btn btn-primary" id="newBtn">+ Create user</button>
    </div>
    <div class="card card-pad-lg mt-4" id="list"><div class="skeleton" style="height:56px"></div></div>
    <div id="modal"></div>`;

  document.getElementById("searchBtn").onclick = load;
  document.getElementById("roleFilter").onchange = load;
  document.getElementById("search").addEventListener("keydown", e => { if (e.key === "Enter") load(); });
  document.getElementById("newBtn").onclick = openCreate;
  load();

  async function load() {
    const box = document.getElementById("list");
    box.innerHTML = `<div class="skeleton" style="height:56px"></div>`;
    const role = document.getElementById("roleFilter").value;
    const q = document.getElementById("search").value.trim();
    const params = new URLSearchParams(); if (role) params.set("role", role); if (q) params.set("search", q);
    try {
      const users = arr(await window.api.get("/admin/users" + (params.toString() ? "?" + params : "")));
      if (!users.length) { box.innerHTML = `<div class="empty">No users found.</div>`; return; }
      box.innerHTML = users.map(u => `
        <div class="list-row">
          <div class="row gap-3"><div class="dot">${window.UI.initials(u.firstName,u.lastName)}</div>
            <div><div style="font-weight:700">${esc(u.firstName)} ${esc(u.lastName)} <span class="badge badge-muted" style="margin-left:6px">${esc(u.role)}</span></div>
            <div class="small muted">${esc(u.email||u.phone||"")}</div></div></div>
          <div class="row gap-2">
            ${u.isActive === false ? `<span class="badge badge-warning">Inactive</span>` : `<span class="badge badge-success">Active</span>`}
            <button class="btn btn-ghost" style="padding:6px 12px" data-id="${u.id||u._id}" data-active="${u.isActive!==false}">
              ${u.isActive === false ? "Activate" : "Deactivate"}</button>
          </div></div>`).join("");
      box.querySelectorAll("button[data-id]").forEach(b => b.onclick = () => toggle(b.dataset.id, b.dataset.active === "true", b));
    } catch (e) { box.innerHTML = `<div class="empty">${esc(e.message||"Could not load users")}</div>`; }
  }

  async function toggle(id, currentlyActive, btn) {
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try { await window.api.patch("/admin/users/" + id + "/status", { isActive: !currentlyActive });
      window.UI.toast(!currentlyActive ? "Activated" : "Deactivated", "ok"); load(); }
    catch (e) { window.UI.toast(e.message || "Could not update", "err"); btn.disabled = false; }
  }

  function openCreate() {
    document.getElementById("modal").innerHTML = `
      <div class="overlay"><div class="sheet card card-pad-lg">
        <div class="card-title">Create a user</div>
        <div class="field mt-3"><label class="label">Role</label>
          <select class="input" id="cRole"><option>DOCTOR</option><option>PMV</option><option>ADMIN</option><option>PATIENT</option></select></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          ${inp("First name","cFirst")}${inp("Last name","cLast")}</div>
        ${inp("Phone","cPhone","tel")}${inp("Email","cEmail","email")}
        ${inp("Password (optional)","cPass","password")}
        <p class="small muted">Leave password blank to auto-generate a temporary one.</p>
        <div class="row gap-2 mt-2"><button class="btn btn-ghost" id="cCancel" style="flex:1">Cancel</button>
          <button class="btn btn-primary" id="cGo" style="flex:1">Create</button></div>
        <div id="cResult" class="mt-3"></div>
      </div></div>
      <style>.overlay{position:fixed;inset:0;background:rgba(13,43,85,.4);display:flex;align-items:center;justify-content:center;z-index:50;padding:18px}.sheet{width:100%;max-width:440px;max-height:90vh;overflow:auto}</style>`;
    document.getElementById("cCancel").onclick = () => document.getElementById("modal").innerHTML = "";
    document.getElementById("cGo").onclick = create;
  }

  async function create() {
    const body = { role: val("cRole"), firstName: val("cFirst"), lastName: val("cLast"),
      phone: val("cPhone"), email: val("cEmail") };
    const pass = val("cPass"); if (pass) body.password = pass;
    if (!body.firstName || !body.lastName || !body.phone || !body.email) return window.UI.toast("Fill name, phone, email", "err");
    const btn = document.getElementById("cGo"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const res = await window.api.post("/admin/users", body);
      const temp = res && res.temporaryPassword;
      document.getElementById("cResult").innerHTML =
        `<div class="card" style="background:#effbf7;border-color:#bfeee3"><b style="color:#047857">User created.</b>
         ${temp?`<div class="small mt-2">Temporary password: <b>${esc(temp)}</b></div>`:""}</div>`;
      window.UI.toast("User created", "ok"); load();
    } catch (e) { window.UI.toast(e.message || "Could not create", "err"); }
    finally { btn.disabled = false; btn.textContent = "Create"; }
  }

  function inp(label,id,type){ return `<div class="field"><label class="label">${label}</label><input class="input" id="${id}" type="${type||"text"}"/></div>`; }
  function val(id){ const e=document.getElementById(id); return e?e.value.trim():""; }
  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items||d.users))||[]; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
