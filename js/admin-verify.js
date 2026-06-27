/* Admin verification: review submitted documents and approve or reject. */
(function () {
  const content = window.renderAdminShell("verify", "Provider verification");
  if (!content) return;

  content.innerHTML = `<div class="card card-pad-lg">
    <div class="card-title">Submitted documents</div>
    <div id="list" class="mt-3"><div class="skeleton" style="height:56px"></div></div></div>`;

  load();
  async function load() {
    const box = document.getElementById("list");
    try {
      const docs = arr(await window.api.get("/verification/documents"));
      if (!docs.length) { box.innerHTML = `<div class="empty">No documents to review.</div>`; return; }
      box.innerHTML = docs.map(d => {
        const o = d.owner || d.user || {};
        const st = String(d.status||"PENDING").toUpperCase();
        return `<div class="card" style="margin-bottom:10px;padding:12px 14px">
          <div class="row between">
            <div class="row gap-3"><div class="dot">📄</div>
              <div><div style="font-weight:700">${esc(o.firstName)} ${esc(o.lastName)} ${o.role?`<span class="badge badge-muted">${esc(o.role)}</span>`:""}</div>
              <div class="small muted">${esc(window.UI.titleCase((d.type||"").replace(/_/g," ")))} · <a href="${esc(d.fileUrl||"#")}" target="_blank" rel="noopener">view document</a></div></div></div>
            ${window.UI.statusBadge(d.status||"PENDING")}</div>
          ${st==="PENDING" ? `<div class="row gap-2 mt-3">
            <button class="btn btn-solid" style="padding:8px 14px" data-id="${d._id||d.id}" data-s="APPROVED">Approve</button>
            <button class="btn btn-ghost" style="padding:8px 14px" data-id="${d._id||d.id}" data-s="REJECTED">Reject</button></div>` : ""}
        </div>`;
      }).join("");
      box.querySelectorAll("button[data-id]").forEach(b => b.onclick = () => review(b.dataset.id, b.dataset.s, b));
    } catch (e) { box.innerHTML = `<div class="empty">${esc(e.message||"Could not load documents")}</div>`; }
  }

  async function review(id, status, btn) {
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try { await window.api.patch("/verification/documents/" + id, { status });
      window.UI.toast(status === "APPROVED" ? "Approved" : "Rejected", "ok"); load(); }
    catch (e) { window.UI.toast(e.message || "Could not update", "err"); btn.disabled = false; }
  }
  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items||d.documents))||[]; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
