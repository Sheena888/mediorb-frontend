/* Admin guides: create, edit, delete health and fasting guide content. */
(function () {
  const content = window.renderAdminShell("guides", "Health guides");
  if (!content) return;
  let editing = null;

  content.innerHTML = `
    <div class="grid grid-2">
      <div class="card card-pad-lg">
        <div class="row between"><div class="card-title">Guides</div>
          <button class="btn btn-ghost" style="padding:8px 14px" id="newBtn">+ New</button></div>
        <div id="list" class="mt-3"><div class="skeleton" style="height:50px"></div></div>
      </div>
      <div class="card card-pad-lg">
        <div class="card-title" id="formTitle">New guide</div>
        <div class="field mt-3"><label class="label">Title</label><input class="input" id="gTitle" /></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div class="field"><label class="label">Condition</label>
            <select class="input" id="gCondition"><option value="">—</option><option>GENERAL</option><option>DIABETES</option><option>HYPERTENSION</option><option>OTHER</option></select></div>
          <div class="field"><label class="label">Period</label>
            <select class="input" id="gPeriod"><option value="">—</option><option>RAMADAN</option><option>LENT</option><option>OTHER</option></select></div>
        </div>
        <div class="field"><label class="label">Language</label>
          <select class="input" id="gLang"><option>ENGLISH</option><option>HAUSA</option><option>YORUBA</option><option>IGBO</option><option>PIDGIN</option></select></div>
        <div class="field"><label class="label">Body</label><textarea class="input" id="gBody" rows="7"></textarea></div>
        <div class="row gap-2">
          <button class="btn btn-ghost" id="clearBtn" style="flex:1">Clear</button>
          <button class="btn btn-primary" id="saveBtn" style="flex:1">Save guide</button>
        </div>
      </div>
    </div>`;

  document.getElementById("newBtn").onclick = clearForm;
  document.getElementById("clearBtn").onclick = clearForm;
  document.getElementById("saveBtn").onclick = save;
  load();

  async function load() {
    const box = document.getElementById("list");
    try {
      const guides = arr(await window.api.get("/guide", { auth: false }));
      if (!guides.length) { box.innerHTML = `<div class="empty">No guides yet. Create one.</div>`; return; }
      box.innerHTML = guides.map(g => `
        <div class="list-row">
          <div style="cursor:pointer" data-edit='${esc(JSON.stringify(g))}'>
            <div style="font-weight:700">${esc(g.title)}</div>
            <div class="small muted">${esc(g.condition||g.period||g.language||"General")}</div></div>
          <button class="btn btn-ghost" style="padding:6px 10px;color:var(--error)" data-del="${g._id||g.id}">Delete</button>
        </div>`).join("");
      box.querySelectorAll("[data-edit]").forEach(el => el.onclick = () => edit(JSON.parse(el.dataset.edit)));
      box.querySelectorAll("[data-del]").forEach(b => b.onclick = () => del(b.dataset.del, b));
    } catch (e) { box.innerHTML = `<div class="empty">Could not load guides.</div>`; }
  }

  function edit(g) {
    editing = g._id || g.id;
    document.getElementById("formTitle").textContent = "Edit guide";
    set("gTitle", g.title); set("gCondition", g.condition); set("gPeriod", g.period);
    set("gLang", g.language || "ENGLISH"); set("gBody", g.body);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function clearForm() {
    editing = null; document.getElementById("formTitle").textContent = "New guide";
    ["gTitle","gBody"].forEach(id => document.getElementById(id).value = "");
    document.getElementById("gCondition").value = ""; document.getElementById("gPeriod").value = ""; document.getElementById("gLang").value = "ENGLISH";
  }

  async function save() {
    const body = {
      title: val("gTitle"), body: val("gBody"),
      condition: val("gCondition") || undefined, period: val("gPeriod") || undefined, language: val("gLang") || undefined,
    };
    if (!body.title || !body.body) return window.UI.toast("Title and body are required", "err");
    const btn = document.getElementById("saveBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      if (editing) await window.api.patch("/guide/" + editing, body);
      else await window.api.post("/guide", body);
      window.UI.toast("Guide saved", "ok"); clearForm(); load();
    } catch (e) { window.UI.toast(e.message || "Could not save", "err"); }
    finally { btn.disabled = false; btn.textContent = "Save guide"; }
  }

  async function del(id, btn) {
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try { await window.api.del("/guide/" + id); window.UI.toast("Guide deleted", "ok"); load(); }
    catch (e) { window.UI.toast(e.message || "Could not delete", "err"); btn.disabled = false; btn.textContent = "Delete"; }
  }

  function val(id){ const e=document.getElementById(id); return e?e.value.trim():""; }
  function set(id,v){ const e=document.getElementById(id); if(e) e.value = v||""; }
  function arr(d){ return Array.isArray(d) ? d : (d && (d.data||d.items||d.guides))||[]; }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
