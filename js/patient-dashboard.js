/* Patient dashboard - a clinical workspace, not just stats. */
(function () {
  const content = window.renderPatientShell("home", "Dashboard");
  if (!content) return;
  const cached = window.Auth.currentUser() || {};

  content.innerHTML = `
    <div class="hero" id="hero">
      <div>
        <h2 id="greet">Hello${cached.firstName ? ", " + window.UI.esc(cached.firstName) : ""}</h2>
        <p>Here is your health at a glance today.</p>
      </div>
      <a class="btn" style="background:#fff;color:var(--primary)" href="/patient/book.html">+ Book a consultation</a>
    </div>

    <div class="grid grid-3 mt-6" id="stats">
      <div class="card stat"><div class="stat-num" id="st_nextAppt" style="font-size:22px">—</div><div class="stat-lbl">Next appointment</div></div>
      <div class="card stat"><div class="stat-num" id="st_activeRx" style="font-size:22px">—</div><div class="stat-lbl">Active prescriptions</div></div>
      <div class="card stat"><div class="stat-num" id="st_cardStatus" style="font-size:22px">—</div><div class="stat-lbl">Health card</div></div>
    </div>

    <div class="grid grid-2 mt-6">
      <div class="card card-pad-lg">
        <div class="row between"><div class="card-title">Upcoming appointments</div><a href="/patient/book.html" style="font-size:13px;font-weight:700">Book</a></div>
        <div id="apptList" class="mt-3"><div class="skeleton" style="height:56px"></div></div>
      </div>
      <div class="card card-pad-lg">
        <div class="row between"><div class="card-title">Today's medication</div><a href="/patient/records.html" style="font-size:13px;font-weight:700">All</a></div>
        <div id="medList" class="mt-3"><div class="skeleton" style="height:56px"></div></div>
      </div>
    </div>

    <div class="grid grid-2 mt-6">
      <div class="card card-pad-lg">
        <div class="card-title">Health snapshot</div>
        <div id="snapshot" class="mt-3"><div class="skeleton" style="height:80px"></div></div>
      </div>
      <div class="card card-pad-lg">
        <div class="row between"><div class="card-title">Health guide</div><a href="/patient/guide.html" style="font-size:13px;font-weight:700">Open</a></div>
        <div id="guideList" class="mt-3"><div class="skeleton" style="height:56px"></div></div>
      </div>
    </div>`;

  function set(id, v) { const e = document.getElementById("st_" + id); if (e) e.textContent = v; }

  loadProfile(); loadAppointments(); loadMeds(); loadRx(); loadCard(); loadGuide();

  async function loadProfile() {
    try {
      const me = await window.Auth.me();
      if (me && me.firstName) {
        document.getElementById("greet").textContent = "Hello, " + me.firstName;
        const av = document.querySelector(".avatar"); if (av) av.textContent = window.UI.initials(me.firstName, me.lastName);
      }
      const p = (me && me.patientProfile) || {};
      const ec = (p.emergencyContacts && p.emergencyContacts[0]) || null;
      document.getElementById("snapshot").innerHTML =
        snap("Blood group", p.bloodGroup || "Not set") +
        snap("Genotype", p.genotype || "Not set") +
        snap("Allergies", arr(p.allergies) || "None recorded") +
        snap("Emergency contact", ec ? (esc(ec.name) + " (" + esc(ec.phone) + ")") : "Not set");
    } catch (e) {
      if (e.status === 401) return window.Auth.logout();
      document.getElementById("snapshot").innerHTML = '<div class="empty">Could not load profile.</div>';
    }
  }
  function snap(k, v) { return '<div class="list-row"><span class="muted">' + k + '</span><span style="font-weight:700;text-align:right">' + v + '</span></div>'; }

  async function loadAppointments() {
    const box = document.getElementById("apptList");
    try {
      const list = arr2(await window.api.get("/appointments"));
      const upcoming = list.filter(function (a) { return ["COMPLETED", "CANCELLED"].indexOf(String(a.status || "").toUpperCase()) === -1; })
        .sort(function (a, b) { return new Date(a.scheduledAt || 0) - new Date(b.scheduledAt || 0); });
      set("nextAppt", upcoming[0] ? window.UI.fmtDay(upcoming[0].scheduledAt) : "None");
      if (!upcoming.length) { box.innerHTML = '<div class="empty">No upcoming appointments.</div>'; return; }
      box.innerHTML = upcoming.slice(0, 4).map(function (a) {
        var doc = a.doctor ? ("Dr. " + (a.doctor.firstName || "") + " " + (a.doctor.lastName || "")).trim() : "Doctor";
        return '<div class="list-row"><div class="row gap-3"><div class="dot">' + window.UI.initials(a.doctor && a.doctor.firstName, a.doctor && a.doctor.lastName) + '</div>' +
          '<div><div style="font-weight:700">' + esc(doc) + '</div><div class="small muted">' + esc(a.reason || "Consultation") + ' · ' + window.UI.fmtDay(a.scheduledAt) + '</div></div></div>' +
          window.UI.statusBadge(a.status) + '</div>';
      }).join("");
    } catch (e) { box.innerHTML = '<div class="empty">Could not load appointments.</div>'; }
  }

  async function loadMeds() {
    const box = document.getElementById("medList");
    try {
      var meds = [];
      try { meds = arr2(await window.api.get("/reminders")); } catch (e) {}
      if (!meds.length) {
        var rx = arr2(await window.api.get("/prescriptions"));
        var items = (rx[0] && (rx[0].items || rx[0].medications)) || [];
        meds = items.map(function (m) { return { drug: m.drugName || m.drug || m.name, frequency: m.frequency, dosage: m.dosage }; });
      }
      if (!meds.length) { box.innerHTML = '<div class="empty">No medication for today.</div>'; return; }
      box.innerHTML = meds.slice(0, 5).map(function (m) {
        return '<div class="list-row"><div class="row gap-3"><div class="dot">💊</div>' +
          '<div><div style="font-weight:700">' + esc(m.drug || m.title || "Medication") + '</div>' +
          '<div class="small muted">' + esc([m.dosage, m.frequency].filter(Boolean).join(" · ") || "As prescribed") + '</div></div></div></div>';
      }).join("");
    } catch (e) { box.innerHTML = '<div class="empty">No medication for today.</div>'; }
  }

  async function loadRx() {
    try {
      var rx = arr2(await window.api.get("/prescriptions"));
      var active = rx.filter(function (p) { return String(p.status || "ACTIVE").toUpperCase() !== "CANCELLED"; });
      set("activeRx", active.length || rx.length || 0);
    } catch (e) { set("activeRx", "0"); }
  }

  async function loadCard() {
    try { var c = await window.api.get("/health-card/" + (cached.id || "")); set("cardStatus", c ? "Issued" : "Not issued"); }
    catch (e) { set("cardStatus", "Not issued"); }
  }

  async function loadGuide() {
    const box = document.getElementById("guideList");
    try {
      var list = arr2(await window.api.get("/guide", { auth: false }));
      if (!list.length) { box.innerHTML = '<div class="empty">No guide articles yet.</div>'; return; }
      box.innerHTML = list.slice(0, 4).map(function (g) {
        return '<div class="list-row"><div class="row gap-3"><div class="dot">📖</div>' +
          '<div><div style="font-weight:700">' + esc(g.title || "Health guide") + '</div>' +
          '<div class="small muted">' + esc(g.condition || g.period || g.language || "General") + '</div></div></div></div>';
      }).join("");
    } catch (e) { box.innerHTML = '<div class="empty">Could not load the guide.</div>'; }
  }

  function arr(a) { return Array.isArray(a) ? a.join(", ") : (a || ""); }
  function arr2(d) { return Array.isArray(d) ? d : (d && (d.data || d.items)) || []; }
  function esc(s) { return window.UI.esc(s == null ? "" : s); }
})();
