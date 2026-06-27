/* Admin overview: platform statistics. */
(function () {
  const content = window.renderAdminShell("home", "Platform overview");
  if (!content) return;

  content.innerHTML = `
    <div class="grid grid-3" id="topStats">
      ${stat("—","Total users")}${stat("—","Appointments")}${stat("—","Consultations")}
    </div>
    <div class="card-title mt-6">By role</div>
    <div class="grid grid-3 mt-3" id="roleStats">
      ${stat("—","Patients")}${stat("—","PMVs")}${stat("—","Doctors")}
    </div>
    <div class="card-title mt-6">Live activity</div>
    <div class="grid grid-3 mt-3" id="liveStats">
      ${stat("—","Waiting in queue")}${stat("—","In consultation")}${stat("—","Prescriptions")}
    </div>
    <div class="grid grid-2 mt-6">
      <a class="card card-pad-lg" href="/admin/verify.html" style="text-decoration:none;color:inherit">
        <div class="card-title">Provider verification</div><p class="muted mt-2">Review and approve PMV and doctor documents.</p></a>
      <a class="card card-pad-lg" href="/admin/users.html" style="text-decoration:none;color:inherit">
        <div class="card-title">User management</div><p class="muted mt-2">Create accounts and manage access.</p></a>
    </div>`;

  load();
  async function load() {
    try {
      const s = await window.api.get("/admin/stats");
      const u = s.users || {};
      set("topStats", 0, u.total); set("topStats", 1, s.appointments); set("topStats", 2, s.consultations);
      set("roleStats", 0, u.patients); set("roleStats", 1, u.pmvs); set("roleStats", 2, u.doctors);
      set("liveStats", 0, s.waiting); set("liveStats", 1, s.inConsultation); set("liveStats", 2, s.prescriptions);
    } catch (e) { window.UI.toast(e.message || "Could not load stats", "err"); }
  }
  function stat(n,l){ return `<div class="card stat"><div class="stat-num">${n}</div><div class="stat-lbl">${l}</div></div>`; }
  function set(group,i,v){ const e=document.querySelectorAll("#"+group+" .stat-num")[i]; if(e) e.textContent = (v==null?"0":v); }
})();
