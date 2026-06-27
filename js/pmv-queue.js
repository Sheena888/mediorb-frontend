/* PMV queue: the waiting list at this node. Refreshes on its own. */
(function () {
  const content = window.renderPmvShell("queue", "Node queue");
  if (!content) return;

  content.innerHTML = `
    <div class="card card-pad-lg">
      <div class="row between"><div class="card-title">Patients waiting</div>
        <button class="btn btn-ghost" id="refresh" style="padding:8px 14px">Refresh</button></div>
      <div id="list" class="mt-3"><div class="skeleton" style="height:56px"></div></div>
    </div>`;

  document.getElementById("refresh").onclick = load;
  load();
  const timer = setInterval(load, 8000);
  window.addEventListener("beforeunload", () => clearInterval(timer));

  async function load() {
    const box = document.getElementById("list");
    try {
      const items = arr(await window.api.get("/queue"));
      if (!items.length) { box.innerHTML = `<div class="empty">No one is waiting right now.</div>`; return; }
      box.innerHTML = items.map((q, i) => {
        const p = q.patient || {};
        return `<div class="list-row">
          <div class="row gap-3"><div class="dot">${q.queueNumber || ("#" + (q.position || i + 1))}</div>
            <div><div style="font-weight:700">${esc(p.firstName)} ${esc(p.lastName)}</div>
            <div class="small muted">${esc(p.phone || "")} · wait ~${q.estimatedWaitMinutes ?? (q.position||i+1) * 10} min</div></div></div>
          ${window.UI.statusBadge(q.status || "WAITING")}
        </div>`;
      }).join("");
    } catch (e) { box.innerHTML = `<div class="empty">Could not load the queue.</div>`; }
  }

  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items||d.queue))||[]; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
