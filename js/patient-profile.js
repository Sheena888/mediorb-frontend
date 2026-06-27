/* Patient profile: details, change password, two-factor toggle. */
(function () {
  const content = window.renderPatientShell("profile", "Profile and settings");
  if (!content) return;
  let me = window.Auth.currentUser() || {};

  content.innerHTML = `
    <div class="grid grid-2">
      <div class="card card-pad-lg">
        <div class="row gap-3">
          <div class="avatar" style="width:56px;height:56px;font-size:18px" id="pAvatar">${window.UI.initials(me.firstName, me.lastName)}</div>
          <div><div class="card-title" id="pName">${esc(me.firstName)} ${esc(me.lastName)}</div>
          <div class="muted small" id="pRole">${esc(window.UI.titleCase(me.role||"Patient"))}</div></div>
        </div>
        <div class="mt-4">
          ${field("First name","firstName",me.firstName)}
          ${field("Last name","lastName",me.lastName)}
          ${field("Email","email",me.email,"email",true)}
          ${field("Phone","phone",me.phone,"tel",true)}
        </div>
        <button class="btn btn-primary btn-block mt-3" id="saveBtn">Save changes</button>
      </div>

      <div>
        <div class="card card-pad-lg">
          <div class="card-title">Security</div>
          <div class="row between mt-3">
            <div><div style="font-weight:700">Two-factor by code</div><div class="small muted">Ask for a one-time code at sign in</div></div>
            <label class="switch"><input type="checkbox" id="tfa" ${me.twoFactorEnabled?"checked":""}/><span class="track"></span></label>
          </div>
        </div>
        <div class="card card-pad-lg mt-4">
          <div class="card-title">Change password</div>
          ${field("Current password","cur","","password")}
          ${field("New password","nw","","password")}
          <button class="btn btn-ghost btn-block mt-2" id="pwBtn">Update password</button>
        </div>
        <button class="btn btn-ghost btn-block mt-4" id="logoutBtn" style="color:var(--error);border-color:#f3c9c9">Sign out</button>
      </div>
    </div>
    <style>
      .switch{position:relative;display:inline-block;width:48px;height:28px}
      .switch input{display:none}
      .track{position:absolute;inset:0;background:#cfd6dd;border-radius:99px;transition:.2s}
      .track::before{content:"";position:absolute;width:22px;height:22px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.2)}
      .switch input:checked + .track{background:var(--primary)}
      .switch input:checked + .track::before{transform:translateX(20px)}
    </style>`;

  document.getElementById("saveBtn").onclick = save;
  document.getElementById("pwBtn").onclick = changePw;
  document.getElementById("tfa").onchange = toggle2fa;
  document.getElementById("logoutBtn").onclick = () => window.Auth.logout();

  // refresh from server
  window.Auth.me().then(u => { me = u; }).catch(()=>{});

  async function save() {
    const btn = document.getElementById("saveBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const u = await window.api.patch("/users/me", {
        firstName: val("firstName"), lastName: val("lastName"),
      });
      window.UI.toast("Profile saved", "ok");
      document.getElementById("pName").textContent = `${val("firstName")} ${val("lastName")}`;
      document.getElementById("pAvatar").textContent = window.UI.initials(val("firstName"), val("lastName"));
    } catch (e) { window.UI.toast(e.message || "Could not save", "err"); }
    finally { btn.disabled = false; btn.textContent = "Save changes"; }
  }

  async function changePw() {
    const cur = val("cur"), nw = val("nw");
    if (!cur || nw.length < 6) return window.UI.toast("New password must be at least 6 characters", "err");
    const btn = document.getElementById("pwBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      await window.api.post("/auth/change-password", { currentPassword: cur, newPassword: nw });
      window.UI.toast("Password updated", "ok");
      document.getElementById("cur").value = ""; document.getElementById("nw").value = "";
    } catch (e) { window.UI.toast(e.message || "Could not update", "err"); }
    finally { btn.disabled = false; btn.textContent = "Update password"; }
  }

  async function toggle2fa(e) {
    const enabled = e.target.checked;
    try {
      await window.api.patch("/users/me/2fa", { enabled });
      const u = window.Auth.currentUser() || {}; u.twoFactorEnabled = enabled;
      localStorage.setItem("mediorb_user", JSON.stringify(u));
      window.UI.toast(enabled ? "Two-factor on. You will get a code at sign in." : "Two-factor off", "ok");
    } catch (err) { e.target.checked = !enabled; window.UI.toast(err.message || "Could not change", "err"); }
  }

  function field(label, id, value, type, ro) {
    return `<div class="field"><label class="label">${label}</label>
      <input class="input" id="${id}" type="${type||"text"}" value="${window.UI.esc(value||"")}" ${ro?"disabled":""}/></div>`;
  }
  function val(id){ const e = document.getElementById(id); return e ? e.value.trim() : ""; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
