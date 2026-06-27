/* Patient health card: shows the signed card and verifies its signature. */
(function () {
  const content = window.renderPatientShell("card", "Health card");
  if (!content) return;
  const me = window.Auth.currentUser() || {};
  let cardData = null;

  content.innerHTML = `
    <div class="grid grid-2">
      <div>
        <div class="hcard" id="hcard">
          <div class="hcard-top">
            <div class="hcard-brand">MediOrb</div>
            <div class="hcard-chip">HEALTH CARD</div>
          </div>
          <div class="hcard-name" id="hName">Loading...</div>
          <div class="hcard-meta" id="hMeta"></div>
          <div class="hcard-grid" id="hGrid"></div>
          <div class="hcard-sig" id="hSig">Signature: loading…</div>
        </div>
        <div id="verifyState" class="mt-4"></div>
      </div>
      <div class="card card-pad-lg">
        <div class="card-title">About this card</div>
        <p class="muted" style="margin-top:8px">This card carries your essential details with a cryptographic signature. Anyone can confirm it is authentic, even offline, by verifying the signature against MediOrb's public key.</p>
        <button class="btn btn-primary btn-block mt-3" id="verifyBtn">Verify signature</button>
        <button class="btn btn-ghost btn-block mt-3" id="shareBtn">Share card</button>
      </div>
    </div>
    <style>
      .hcard { background:var(--grad-primary); color:#fff; border-radius:20px; padding:24px; box-shadow:var(--shadow-lg); min-height:230px; position:relative; overflow:hidden; }
      .hcard::after{content:"";position:absolute;width:240px;height:240px;border-radius:50%;background:rgba(255,255,255,.12);right:-80px;top:-90px}
      .hcard-top{display:flex;justify-content:space-between;align-items:center}
      .hcard-brand{font-weight:800;font-size:18px}
      .hcard-chip{font-size:11px;font-weight:800;letter-spacing:.12em;background:rgba(255,255,255,.2);padding:4px 10px;border-radius:99px}
      .hcard-name{font-size:24px;font-weight:800;margin-top:26px}
      .hcard-meta{opacity:.9;font-size:13px;margin-top:2px}
      .hcard-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 16px;margin-top:18px}
      .hcard-grid .k{font-size:10px;letter-spacing:.08em;text-transform:uppercase;opacity:.8}
      .hcard-grid .v{font-weight:700;font-size:14px}
      .hcard-sig{margin-top:16px;font-size:11px;opacity:.85;font-family:monospace;word-break:break-all}
    </style>`;

  document.getElementById("verifyBtn").onclick = verify;
  document.getElementById("shareBtn").onclick = () => window.UI.toast("A shareable QR arrives in a later batch");
  load();

  async function load() {
    try {
      const data = await window.api.get("/health-card/" + me.id);
      cardData = data && (data.card || data);
      const payload = (cardData && (cardData.payload || cardData.data)) || {};
      document.getElementById("hName").textContent =
        payload.name || `${me.firstName || ""} ${me.lastName || ""}`.trim() || "Patient";
      document.getElementById("hMeta").textContent =
        [payload.gender, payload.bloodGroup && ("Blood " + payload.bloodGroup)].filter(Boolean).join("  ·  ") || "MediOrb patient";
      document.getElementById("hGrid").innerHTML = grid(payload);
      const sig = cardData && (cardData.signature || cardData.sig);
      document.getElementById("hSig").textContent = sig ? "Signature: " + String(sig).slice(0, 44) + "…" : "No signature on file";
    } catch (e) {
      document.getElementById("hName").textContent = "No card yet";
      document.getElementById("hMeta").textContent = "Your health card has not been issued.";
      document.getElementById("hSig").textContent = "";
    }
  }

  function grid(p) {
    const items = [
      ["Blood group", p.bloodGroup], ["Genotype", p.genotype],
      ["Allergies", arr(p.allergies)], ["Conditions", arr(p.conditions)],
      ["Emergency", emergency(p.emergencyContacts)], ["Issued", p.issuedAt ? new Date(p.issuedAt).toLocaleDateString() : ""],
    ].filter(([, v]) => v);
    if (!items.length) return `<div class="v" style="grid-column:1/-1;opacity:.85">Card details will appear once issued.</div>`;
    return items.map(([k, v]) => `<div><div class="k">${k}</div><div class="v">${window.UI.esc(v)}</div></div>`).join("");
  }
  function arr(a){ return Array.isArray(a) ? a.join(", ") : (a || ""); }
  function emergency(c){ if(!c||!c.length) return ""; const x=c[0]; return `${x.name||""}${x.phone?" ("+x.phone+")":""}`.trim(); }

  async function verify() {
    const btn = document.getElementById("verifyBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    const box = document.getElementById("verifyState");
    try {
      if (!cardData || !cardData.signature) throw new Error("There is no card to verify yet.");
      const res = await window.api.post("/health-card/verify", {
        payload: cardData.payload || cardData.data, signature: cardData.signature,
      }, { auth: false });
      const ok = res && (res.valid === true || res.verified === true);
      box.innerHTML = ok
        ? `<div class="card" style="border-color:#bfeee3;background:#effbf7"><b style="color:#047857">✓ Signature verified.</b> This card is authentic and unaltered.</div>`
        : `<div class="card" style="border-color:#f6cfcf;background:#fdf0f0"><b style="color:#b42318">Could not verify.</b> The signature did not match.</div>`;
      if (ok) document.getElementById("hcard").style.outline = "3px solid #34d399";
    } catch (e) {
      box.innerHTML = `<div class="card" style="border-color:#f6cfcf;background:#fdf0f0">${window.UI.esc(e.message || "Verification failed")}</div>`;
    } finally { btn.disabled = false; btn.textContent = "Verify signature"; }
  }
})();
