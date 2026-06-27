/* PMV dashboard: node summary, quick actions, recent activity. */
(function () {
  const content = window.renderPmvShell("home", "Chemist dashboard");
  if (!content) return;
  const me = window.Auth.currentUser() || {};

  content.innerHTML = `
    <div class="hero">
      <div><h2>Hello, ${esc(me.firstName) || "Vendor"}</h2><p>Register patients, queue them, and connect them to a doctor.</p></div>
      <a class="btn" style="background:#fff;color:var(--primary)" href="/pmv/patients.html">+ Register a patient</a>
    </div>
    <div class="grid grid-3 mt-6" id="stats">
      ${stat("—","Patients in queue")}${stat("—","Consultations")}${stat("—","Registered by you")}
    </div>
    <div class="grid grid-2 mt-6">
      <div class="card card-pad-lg">
        <div class="card-title">Quick actions</div>
        <div class="mt-3 grid gap-3">
          <a class="btn btn-ghost btn-block" href="/pmv/patients.html">Find or register a patient</a>
          <a class="btn btn-ghost btn-block" href="/pmv/queue.html">Manage the queue</a>
          <a class="btn btn-ghost btn-block" href="/pmv/consultations.html">View consultations</a>
        </div>
      </div>
      <div class="card card-pad-lg">
        <div class="card-title">Recent activity</div>
        <div id="activity" class="mt-3"><div class="skeleton" style="height:54px"></div></div>
      </div>
    </div>`;

  loadQueue(); loadConsults(); loadActivity();

  async function loadQueue() {
    try { const q = arr(await window.api.get("/queue")); setStat(0, q.length); } catch {}
  }
  async function loadConsults() {
    try { const c = arr(await window.api.get("/consultations")); setStat(1, c.length); } catch {}
  }
  async function loadActivity() {
    const box = document.getElementById("activity");
    try {
      const a = arr(await window.api.get("/pmv/activity"));
      setStat(2, a.length);
      if (!a.length) { box.innerHTML = `<div class="empty">No activity yet. Register your first patient.</div>`; return; }
      box.innerHTML = a.slice(0, 6).map(x => `
        <div class="list-row"><div class="row gap-3"><div class="dot">•</div>
          <div><div style="font-weight:700">${esc(x.title || x.action || x.type || "Activity")}</div>
          <div class="small muted">${esc(x.description || x.detail || "")} ${window.UI.fmtDay(x.createdAt)}</div></div></div></div>`).join("");
    } catch (e) { box.innerHTML = `<div class="empty">No activity yet.</div>`; }
  }

  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items||d.queue))||[]; }
  function stat(n,l){ return `<div class="card stat"><div class="stat-num">${n}</div><div class="stat-lbl">${l}</div></div>`; }
  function setStat(i,v){ const e=document.querySelectorAll("#stats .stat-num")[i]; if(e) e.textContent=v; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
