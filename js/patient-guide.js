/* Patient health guide: list and read, with on-device "Hear it" playback. */
(function () {
  const content = window.renderPatientShell("guide", "Health guide");
  if (!content) return;

  content.innerHTML = `
    <div class="grid grid-2">
      <div class="card card-pad-lg">
        <div class="card-title">Guides</div>
        <div id="guideList" class="mt-3"><div class="skeleton" style="height:50px"></div><div class="skeleton mt-3" style="height:50px"></div></div>
      </div>
      <div class="card card-pad-lg" id="reader">
        <div class="empty">Select a guide to read it.</div>
      </div>
    </div>`;

  let guides = [];
  load();

  async function load() {
    try {
      const data = await window.api.get("/guide", { auth: false });
      guides = Array.isArray(data) ? data : (data && (data.guides || data.data)) || [];
      const box = document.getElementById("guideList");
      if (!guides.length) { box.innerHTML = `<div class="empty">No guides published yet.</div>`; return; }
      box.innerHTML = guides.map((g, i) => `
        <div class="list-row" style="cursor:pointer" data-i="${i}">
          <div class="row gap-3"><div class="dot">📖</div>
            <div><div style="font-weight:700">${esc(g.title||"Guide")}</div>
            <div class="small muted">${esc(g.condition||g.period||g.language||"General")}</div></div></div>
          <span>›</span></div>`).join("");
      [...box.querySelectorAll(".list-row")].forEach(el => el.onclick = () => open(guides[+el.dataset.i]));
      open(guides[0]);
    } catch (e) {
      document.getElementById("guideList").innerHTML = `<div class="empty">Could not load guides.</div>`;
    }
  }

  function open(g) {
    if (!g) return;
    const reader = document.getElementById("reader");
    const text = g.body || g.content || "No content available for this guide yet.";
    reader.innerHTML = `
      <div class="row between"><div class="card-title">${esc(g.title||"Guide")}</div>
        <button class="btn btn-ghost" id="hearBtn" style="padding:8px 14px">🔊 Hear it</button></div>
      <div class="row gap-2 mt-2">
        ${g.condition?`<span class="badge badge-primary">${esc(g.condition)}</span>`:""}
        ${g.period?`<span class="badge badge-info">${esc(g.period)}</span>`:""}
        ${g.language?`<span class="badge badge-muted">${esc(window.UI.titleCase(g.language))}</span>`:""}
      </div>
      <div class="body-lg mt-4" style="white-space:pre-wrap;line-height:1.7">${esc(text)}</div>`;
    document.getElementById("hearBtn").onclick = () => speak(`${g.title}. ${text}`, g.language);
  }

  function speak(text, lang) {
    if (!("speechSynthesis" in window)) { window.UI.toast("Voice is not supported on this browser"); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = ({ HAUSA: "ha", YORUBA: "yo", IGBO: "ig" }[String(lang||"").toUpperCase()]) || "en-NG";
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
    window.UI.toast("Reading aloud");
  }
  function esc(s){ return window.UI.esc(s ?? ""); }
})();
