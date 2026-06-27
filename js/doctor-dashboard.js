/* Doctor dashboard: day summary and the next patient. */
(function () {
  const content = window.renderDoctorShell("home", "Doctor dashboard");
  if (!content) return;
  const me = window.Auth.currentUser() || {};

  content.innerHTML = `
    <div class="hero"><div><h2>Hello, Dr. ${esc(me.lastName) || esc(me.firstName) || ""}</h2>
      <p>Here is your day. Pick the next patient when you are ready.</p></div>
      <a class="btn" style="background:#fff;color:var(--primary)" href="/doctor/queue.html">Go to queue</a></div>
    <div class="grid grid-3 mt-6" id="stats">
      ${stat("—","Waiting in queue")}${stat("—","Appointments")}${stat("—","Consultations")}
    </div>
    <div class="grid grid-2 mt-6">
      <div class="card card-pad-lg"><div class="card-title">Next in queue</div>
        <div id="next" class="mt-3"><div class="skeleton" style="height:54px"></div></div></div>
      <div class="card card-pad-lg"><div class="card-title">Pending appointment requests</div>
        <div id="pending" class="mt-3"><div class="skeleton" style="height:54px"></div></div></div>
    </div>`;

  load();
  async function load() {
    let queue = [], appts = [], cons = [];
    try { queue = arr(await window.api.get("/queue")); } catch {}
    try { appts = arr(await window.api.get("/appointments")); } catch {}
    try { cons = arr(await window.api.get("/consultations")); } catch {}
    setStat(0, queue.length); setStat(1, appts.length); setStat(2, cons.length);

    const next = queue[0];
    document.getElementById("next").innerHTML = next
      ? `<div class="list-row"><div class="row gap-3"><div class="dot">${next.queueNumber||"#1"}</div>
          <div><div style="font-weight:700">${esc(next.patient?.firstName)} ${esc(next.patient?.lastName)}</div>
          <div class="small muted">${esc(next.patient?.phone||"")}</div></div></div>
          <a class="btn btn-primary" style="padding:8px 14px" href="/doctor/queue.html">See patient</a></div>`
      : `<div class="empty">No one is waiting.</div>`;

    const pending = appts.filter(a => String(a.status||"").toUpperCase() === "PENDING");
    document.getElementById("pending").innerHTML = pending.length
      ? pending.slice(0,5).map(a => `<div class="list-row"><div class="row gap-3"><div class="dot">📅</div>
          <div><div style="font-weight:700">${esc(a.patient?.firstName)} ${esc(a.patient?.lastName)}</div>
          <div class="small muted">${esc(a.reason||"Consultation")} · ${window.UI.fmtDay(a.scheduledAt)}</div></div></div>
          ${window.UI.statusBadge(a.status)}</div>`).join("")
      : `<div class="empty">No pending requests.</div>`;
  }
  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items||d.queue))||[]; }
  function stat(n,l){ return `<div class="card stat"><div class="stat-num">${n}</div><div class="stat-lbl">${l}</div></div>`; }
  function setStat(i,v){ const e=document.querySelectorAll("#stats .stat-num")[i]; if(e) e.textContent=v; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
