/* Patient queue: shows the live gauge (position, people ahead, wait) and polls. */
(function () {
  const content = window.renderPatientShell("queue", "Your queue");
  if (!content) return;
  const me = window.Auth.currentUser() || {};
  let timer = null;

  content.innerHTML = `
    <div class="grid grid-2">
      <div class="card card-pad-lg center">
        <div id="gaugeWrap">${gauge(0)}</div>
        <div class="section-title mt-4" id="qNum">Joining the queue...</div>
        <div class="muted small" id="qStatus">Checking your position</div>
      </div>
      <div class="card card-pad-lg">
        <div class="card-title">Live status</div>
        <div class="mt-3">
          ${stat("ahead", "—", "People ahead of you")}
          ${stat("wait", "—", "Estimated wait")}
          ${stat("pos", "—", "Your position")}
        </div>
        <button class="btn btn-primary btn-block mt-4" id="readyBtn" disabled>Waiting for your turn</button>
        <button class="btn btn-ghost btn-block mt-3" id="joinBtn">Join the queue now</button>
      </div>
    </div>`;

  document.getElementById("joinBtn").onclick = join;
  document.getElementById("readyBtn").onclick = () => { window.UI.toast("The consultation room opens in the next batch"); };

  refresh();
  timer = setInterval(refresh, 6000);
  window.addEventListener("beforeunload", () => clearInterval(timer));

  async function refresh() {
    try {
      const list = await window.api.get("/queue");
      const items = Array.isArray(list) ? list : (list && list.queue) || [];
      const mine = items.find((q) => sameId(q.patient, me.id)) || items[0];
      if (!mine) { setEmpty(); return; }
      paint(mine);
    } catch (e) { /* keep last view */ }
  }

  async function join() {
    const params = new URLSearchParams(location.search);
    const appointmentId = params.get("appointment") || undefined;
    const btn = document.getElementById("joinBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const entry = await window.api.post("/queue/join", appointmentId ? { appointmentId } : {});
      window.UI.toast("You are in the queue", "ok");
      paint(entry.queueEntry || entry);
    } catch (e) {
      window.UI.toast(e.message || "Could not join", "err");
    } finally { btn.disabled = false; btn.textContent = "Join the queue now"; }
  }

  function paint(q) {
    const pos = q.position ?? q.queuePosition ?? 0;
    const ahead = Math.max(0, (q.peopleAhead != null ? q.peopleAhead : pos - 1));
    const wait = q.estimatedWaitMinutes != null ? q.estimatedWaitMinutes : ahead * 10;
    const num = q.queueNumber || ("Q" + String(pos).padStart(3, "0"));
    // gauge fills as you approach the front (fewer ahead = fuller)
    const denom = Math.max(pos, ahead + 1, 1);
    const pct = Math.round(((denom - ahead) / denom) * 100);
    document.getElementById("gaugeWrap").innerHTML = gauge(pct, num);
    document.getElementById("qNum").textContent = "Queue number " + num;
    document.getElementById("qStatus").textContent = window.UI.titleCase(q.status || "WAITING");
    setStat("ahead", ahead);
    setStat("wait", wait + " min");
    setStat("pos", "#" + pos);
    const ready = ahead === 0;
    const rb = document.getElementById("readyBtn");
    rb.disabled = !ready; rb.textContent = ready ? "You are next — enter consultation" : "Waiting for your turn";
  }

  function setEmpty() {
    document.getElementById("qNum").textContent = "You are not in a queue";
    document.getElementById("qStatus").textContent = "Join below or book a consultation";
    document.getElementById("gaugeWrap").innerHTML = gauge(0);
  }

  function gauge(pct, label) {
    const R = 66, C = 2 * Math.PI * R, off = C * (1 - pct / 100);
    return `<svg width="180" height="180" viewBox="0 0 160 160">
      <circle cx="80" cy="80" r="${R}" fill="none" stroke="#e7eef2" stroke-width="14"/>
      <circle cx="80" cy="80" r="${R}" fill="none" stroke="url(#g)" stroke-width="14" stroke-linecap="round"
        stroke-dasharray="${C}" stroke-dashoffset="${off}" transform="rotate(-90 80 80)"
        style="transition:stroke-dashoffset .8s ease"/>
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#0077B6"/><stop offset="1" stop-color="#00A89C"/></linearGradient></defs>
      <text x="80" y="74" text-anchor="middle" font-size="30" font-weight="800" fill="#111827">${pct}%</text>
      <text x="80" y="98" text-anchor="middle" font-size="12" fill="#6B7280">${label || "queue"}</text>
    </svg>`;
  }
  function stat(id, val, lbl){ return `<div class="list-row"><span class="muted">${lbl}</span><span id="st_${id}" style="font-weight:800;font-size:18px">${val}</span></div>`; }
  function setStat(id, v){ const e = document.getElementById("st_"+id); if (e) e.textContent = v; }
  function sameId(a, b){ if (!a||!b) return false; return String(a._id || a) === String(b); }
})();
