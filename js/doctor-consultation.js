/* Doctor consultation room: video, chat, notes, prescription, record, complete. */
(function () {
  const content = window.renderDoctorShell("consults", "Consultation");
  if (!content) return;
  const id = new URLSearchParams(location.search).get("id");
  if (!id) { content.innerHTML = `<div class="card card-pad-lg empty">No consultation selected. Open one from the queue.</div>`; return; }

  let consult = null, patientId = null, lastMsgCount = 0;

  content.innerHTML = `
    <div class="row between" style="margin-bottom:14px">
      <a href="/doctor/queue.html" class="muted" style="font-weight:700">‹ Back to queue</a>
      <button class="btn btn-solid" id="completeBtn">Complete consultation</button>
    </div>
    <div class="croom">
      <div class="left">
        <div class="card" style="padding:0;overflow:hidden">
          <div id="video" style="aspect-ratio:16/9;background:#0d2b55"></div>
        </div>
        <div class="card card-pad-lg mt-4">
          <div class="card-title">Chat</div>
          <div id="chat" class="chat mt-3"></div>
          <div class="row gap-2 mt-3">
            <input class="input" id="msg" placeholder="Type a message" />
            <button class="btn btn-solid" id="sendBtn">Send</button>
          </div>
        </div>
      </div>
      <div class="right">
        <div class="card card-pad-lg" id="patientCard"><div class="skeleton" style="height:48px"></div></div>
        <div class="card card-pad-lg mt-4">
          <div class="tabs">
            <button class="tabbtn active" data-t="notes">Notes</button>
            <button class="tabbtn" data-t="rx">Prescribe</button>
            <button class="tabbtn" data-t="rec">Record</button>
          </div>
          <div id="tabBody" class="mt-3"></div>
        </div>
      </div>
    </div>
    <style>
      .croom{display:grid;grid-template-columns:1.3fr 1fr;gap:16px;align-items:start}
      .chat{height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding-right:4px}
      .bubble{max-width:80%;padding:9px 12px;border-radius:12px;font-size:14px}
      .bubble.me{align-self:flex-end;background:var(--primary);color:#fff}
      .bubble.them{align-self:flex-start;background:#eef2f6;color:var(--text-primary)}
      .tabs{display:flex;gap:8px;border-bottom:1px solid var(--border)}
      .tabbtn{padding:9px 14px;border:none;background:none;font:inherit;font-weight:700;color:var(--text-muted);cursor:pointer;border-bottom:2px solid transparent}
      .tabbtn.active{color:var(--primary);border-bottom-color:var(--primary)}
      .rx-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;border:1px solid var(--border);border-radius:10px;padding:10px;margin-bottom:8px}
      @media(max-width:900px){.croom{grid-template-columns:1fr}}
    </style>`;

  document.getElementById("sendBtn").onclick = send;
  document.getElementById("msg").addEventListener("keydown", e => { if (e.key === "Enter") send(); });
  document.getElementById("completeBtn").onclick = complete;
  document.querySelectorAll(".tabbtn").forEach(b => b.onclick = () => {
    document.querySelectorAll(".tabbtn").forEach(x => x.classList.remove("active"));
    b.classList.add("active"); renderTab(b.dataset.t);
  });

  load();
  const poll = setInterval(refreshChat, 5000);
  window.addEventListener("beforeunload", () => clearInterval(poll));

  async function load() {
    try {
      consult = await window.api.get("/consultations/" + id);
      const p = consult.patient || {};
      patientId = p._id || p.id || consult.patientId;
      document.getElementById("patientCard").innerHTML = `
        <div class="row gap-3"><div class="avatar" style="width:48px;height:48px">${window.UI.initials(p.firstName,p.lastName)}</div>
          <div><div class="card-title">${esc(p.firstName)} ${esc(p.lastName)}</div>
          <div class="small muted">${esc(p.phone||"")} · ${window.UI.titleCase(consult.status||"ACTIVE")}</div></div></div>
        ${consult.chiefComplaint?`<div class="mt-3 small"><b>Chief complaint:</b> ${esc(consult.chiefComplaint)}</div>`:""}`;
      mountVideo();
      renderChat(consult.messages || []);
      renderTab("notes");
    } catch (e) {
      content.innerHTML = `<div class="card card-pad-lg empty">Could not load this consultation.<br><span class="small">${esc(e.message||"")}</span></div>`;
    }
  }

  function mountVideo() {
    const room = consult.videoRoomName || ("MediOrb-" + id);
    const me = window.Auth.currentUser() || {};
    const name = encodeURIComponent(`Dr. ${me.lastName || me.firstName || "Doctor"}`);
    document.getElementById("video").innerHTML =
      `<iframe allow="camera; microphone; fullscreen; display-capture; autoplay"
        src="https://meet.jit.si/${encodeURIComponent(room)}#userInfo.displayName=%22${name}%22&config.prejoinPageEnabled=false"
        style="width:100%;height:100%;border:0"></iframe>`;
  }

  function renderChat(msgs) {
    const me = window.Auth.currentUser() || {};
    const box = document.getElementById("chat");
    lastMsgCount = msgs.length;
    box.innerHTML = msgs.length ? msgs.map(m => {
      const mine = sameId(m.sender || m.senderId || m.from, me.id);
      return `<div class="bubble ${mine?"me":"them"}">${esc(m.body || m.text || "")}</div>`;
    }).join("") : `<div class="empty small">No messages yet. Say hello.</div>`;
    box.scrollTop = box.scrollHeight;
  }

  async function refreshChat() {
    try {
      const c = await window.api.get("/consultations/" + id);
      const msgs = c.messages || [];
      if (msgs.length !== lastMsgCount) renderChat(msgs);
    } catch {}
  }

  async function send() {
    const input = document.getElementById("msg"); const body = input.value.trim();
    if (!body) return;
    input.value = "";
    try { await window.api.post(`/consultations/${id}/messages`, { body }); refreshChat(); }
    catch (e) { window.UI.toast(e.message || "Could not send", "err"); }
  }

  function renderTab(t) {
    const box = document.getElementById("tabBody");
    if (t === "notes") {
      box.innerHTML = `<textarea class="input" id="notes" rows="7" placeholder="Clinical notes...">${esc(consult.notes||"")}</textarea>
        <button class="btn btn-primary btn-block mt-3" id="saveNotes">Save notes</button>`;
      document.getElementById("saveNotes").onclick = async (e) => {
        const btn = e.target; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
        try { await window.api.patch("/consultations/" + id, { notes: document.getElementById("notes").value });
          window.UI.toast("Notes saved", "ok"); } catch (err) { window.UI.toast(err.message||"Failed","err"); }
        finally { btn.disabled = false; btn.textContent = "Save notes"; }
      };
    }
    else if (t === "rx") {
      box.innerHTML = `<div id="rxItems"></div>
        <button class="btn btn-ghost btn-block" id="addItem">+ Add medication</button>
        <textarea class="input mt-3" id="rxNotes" rows="2" placeholder="Prescription notes (optional)"></textarea>
        <button class="btn btn-primary btn-block mt-2" id="submitRx">Submit prescription</button>`;
      addRxRow();
      document.getElementById("addItem").onclick = addRxRow;
      document.getElementById("submitRx").onclick = submitRx;
    }
    else {
      box.innerHTML = `<div class="field"><label class="label">Record type</label>
        <input class="input" id="recType" placeholder="e.g. Diagnosis, Lab result" /></div>
        <div class="field"><label class="label">Summary</label><textarea class="input" id="recSummary" rows="4"></textarea></div>
        <button class="btn btn-primary btn-block" id="saveRec">Add to records</button>`;
      document.getElementById("saveRec").onclick = saveRecord;
    }
  }

  function addRxRow() {
    const wrap = document.getElementById("rxItems");
    const div = document.createElement("div"); div.className = "rx-row";
    div.innerHTML = `
      <input class="input rx-drug" placeholder="Drug name" />
      <input class="input rx-dose" placeholder="Dosage e.g. 500mg" />
      <input class="input rx-freq" placeholder="Frequency e.g. 2x daily" />
      <input class="input rx-dur" type="number" min="1" placeholder="Days" />
      <input class="input rx-ins" placeholder="Instructions" style="grid-column:1/-1" />`;
    wrap.appendChild(div);
  }

  async function submitRx() {
    const items = [...document.querySelectorAll(".rx-row")].map(r => ({
      drugName: r.querySelector(".rx-drug").value.trim(),
      dosage: r.querySelector(".rx-dose").value.trim() || undefined,
      frequency: r.querySelector(".rx-freq").value.trim() || undefined,
      durationDays: r.querySelector(".rx-dur").value ? parseInt(r.querySelector(".rx-dur").value, 10) : undefined,
      instructions: r.querySelector(".rx-ins").value.trim() || undefined,
    })).filter(i => i.drugName);
    if (!items.length) return window.UI.toast("Add at least one medication", "err");
    const btn = document.getElementById("submitRx"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      await window.api.post("/prescriptions", { patientId, consultationId: id, notes: document.getElementById("rxNotes").value || undefined, items });
      window.UI.toast("Prescription issued", "ok");
      document.getElementById("rxItems").innerHTML = ""; addRxRow(); document.getElementById("rxNotes").value = "";
    } catch (e) { window.UI.toast(e.message || "Could not issue", "err"); }
    finally { btn.disabled = false; btn.textContent = "Submit prescription"; }
  }

  async function saveRecord() {
    const type = document.getElementById("recType").value.trim();
    const summary = document.getElementById("recSummary").value.trim();
    if (!type) return window.UI.toast("Enter a record type", "err");
    const btn = document.getElementById("saveRec"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try { await window.api.post("/records", { patientId, type, summary: summary || undefined });
      window.UI.toast("Added to records", "ok"); document.getElementById("recType").value=""; document.getElementById("recSummary").value=""; }
    catch (e) { window.UI.toast(e.message || "Could not add", "err"); }
    finally { btn.disabled = false; btn.textContent = "Add to records"; }
  }

  async function complete() {
    const btn = document.getElementById("completeBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try { await window.api.patch("/consultations/" + id, { status: "COMPLETED" });
      window.UI.toast("Consultation completed", "ok"); setTimeout(() => location.href = "/doctor/queue.html", 700); }
    catch (e) { window.UI.toast(e.message || "Could not complete", "err"); btn.disabled = false; btn.textContent = "Complete consultation"; }
  }

  function sameId(a, b){ if(!a||!b) return false; return String(a._id||a) === String(b); }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
