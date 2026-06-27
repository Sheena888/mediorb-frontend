/* Patient booking flow: specialty -> language -> doctor -> date/time -> confirm.
   Wired to /catalog (specialties, doctors) and POST /appointments. */
(function () {
  const content = window.renderPatientShell("book", "Book a consultation");
  if (!content) return;

  const LANGS = ["ENGLISH", "HAUSA", "YORUBA", "IGBO", "PIDGIN"];
  const state = { step: 0, specialty: null, language: "ENGLISH", doctor: null, date: null, time: null, reason: "" };
  let specialties = [], doctors = [];

  content.innerHTML = `<div class="card card-pad-lg stepbox">
    <div class="steps">${[0,1,2,3,4].map(i=>`<div class="step-pip" id="pip${i}"></div>`).join("")}</div>
    <div id="stepBody"></div>
    <div class="navbtns">
      <button class="btn btn-ghost" id="backBtn">Back</button>
      <button class="btn btn-primary" id="nextBtn" style="flex:1">Continue</button>
    </div>
  </div>`;

  const body = document.getElementById("stepBody");
  const backBtn = document.getElementById("backBtn");
  const nextBtn = document.getElementById("nextBtn");
  backBtn.onclick = () => { if (state.step > 0) { state.step--; render(); } };
  nextBtn.onclick = onNext;

  loadCatalog();
  render();

  async function loadCatalog() {
    try {
      const [sp, dc] = await Promise.all([
        window.api.get("/catalog/specialties", { auth: false }).catch(() => []),
        window.api.get("/catalog/doctors", { auth: false }).catch(() => []),
      ]);
      specialties = asArray(sp); doctors = asArray(dc);
      if (state.step === 0 || state.step === 2) render();
    } catch (e) { window.UI.toast("Could not load options", "err"); }
  }
  function asArray(x){ return Array.isArray(x) ? x : (x && (x.data || x.items)) || []; }

  function render() {
    [0,1,2,3,4].forEach(i => document.getElementById("pip"+i).classList.toggle("done", i <= state.step));
    backBtn.style.visibility = state.step === 0 ? "hidden" : "visible";
    nextBtn.textContent = state.step === 4 ? "Confirm booking" : "Continue";

    if (state.step === 0) {
      body.innerHTML = `<div class="card-title mb">Choose a specialty</div>
        ${specialties.length ? specialties.map(s => opt(s.name, state.specialty && state.specialty._id === s._id)).join("")
          : `<div class="muted">Loading specialties...</div>`}`;
      bindOpts(specialties, (s) => { state.specialty = s; render(); });
    }
    else if (state.step === 1) {
      body.innerHTML = `<div class="card-title">Consultation language</div>
        <p class="muted small">The doctor will be matched to this language where possible.</p>
        ${LANGS.map(l => opt(title(l), state.language === l)).join("")}`;
      [...body.querySelectorAll(".opt")].forEach((el, i) => el.onclick = () => { state.language = LANGS[i]; render(); });
    }
    else if (state.step === 2) {
      body.innerHTML = `<div class="card-title">Choose a doctor</div>
        ${doctors.length ? doctors.map(d => opt(`Dr. ${d.firstName} ${d.lastName}`, state.doctor && state.doctor._id === d._id, docSub(d))).join("")
          : `<div class="muted">Loading doctors...</div>`}`;
      bindOpts(doctors, (d) => { state.doctor = d; render(); });
    }
    else if (state.step === 3) {
      body.innerHTML = `<div class="card-title">Pick a date and time</div>
        <div class="field mt-3"><label class="label">Date</label>
          <input class="input" type="date" id="dateIn" min="${todayISO()}" value="${state.date || todayISO()}" /></div>
        <label class="label">Available time</label>
        <div class="slots">${timeSlots().map(t => `<div class="slot ${state.time===t?"sel":""}" data-t="${t}">${t}</div>`).join("")}</div>`;
      document.getElementById("dateIn").onchange = (e) => state.date = e.target.value;
      state.date = state.date || todayISO();
      [...body.querySelectorAll(".slot")].forEach(el => el.onclick = () => { state.time = el.dataset.t; render(); });
    }
    else if (state.step === 4) {
      body.innerHTML = `<div class="card-title">Confirm your booking</div>
        <div class="mt-3">
          ${row("Specialty", state.specialty ? state.specialty.name : "Any")}
          ${row("Language", title(state.language))}
          ${row("Doctor", state.doctor ? `Dr. ${state.doctor.firstName} ${state.doctor.lastName}` : "First available")}
          ${row("When", `${state.date || todayISO()} at ${state.time || "—"}`)}
        </div>
        <div class="field mt-4"><label class="label">Reason (optional)</label>
          <input class="input" id="reasonIn" placeholder="e.g. Persistent headache" value="${window.UI.esc(state.reason)}" /></div>`;
      document.getElementById("reasonIn").oninput = (e) => state.reason = e.target.value;
    }
  }

  function onNext() {
    if (state.step === 0 && !state.specialty) return window.UI.toast("Pick a specialty", "err");
    if (state.step === 2 && !state.doctor) return window.UI.toast("Pick a doctor", "err");
    if (state.step === 3 && !state.time) return window.UI.toast("Pick a time", "err");
    if (state.step < 4) { state.step++; render(); return; }
    submit();
  }

  async function submit() {
    nextBtn.disabled = true; nextBtn.innerHTML = '<span class="spin"></span>';
    const scheduledAt = new Date(`${state.date}T${to24(state.time)}:00`).toISOString();
    try {
      const appt = await window.api.post("/appointments", {
        doctorId: state.doctor?._id,
        specialtyId: state.specialty?._id,
        channel: "APP",
        preferredLanguage: state.language,
        scheduledAt,
        reason: state.reason || undefined,
      });
      window.UI.toast("Appointment booked", "ok");
      const id = appt && (appt._id || appt.id || (appt.appointment && appt.appointment._id));
      setTimeout(() => { window.location.href = "/patient/queue.html" + (id ? "?appointment=" + id : ""); }, 600);
    } catch (e) {
      window.UI.toast(e.message || "Could not book", "err");
      nextBtn.disabled = false; nextBtn.textContent = "Confirm booking";
    }
  }

  // helpers
  function opt(name, sel, sub) {
    return `<div class="opt ${sel?"sel":""}"><div><div class="nm">${window.UI.esc(name)}</div>${sub?`<div class="small muted">${window.UI.esc(sub)}</div>`:""}</div><div>${sel?"✓":""}</div></div>`;
  }
  function bindOpts(items, pick) { [...body.querySelectorAll(".opt")].forEach((el, i) => el.onclick = () => pick(items[i])); }
  function docSub(d){ const dp=d.doctorProfile||{}; return dp.specialty || (Array.isArray(dp.specialties)?dp.specialties.join(", "):"") || "General practitioner"; }
  function row(k,v){ return `<div class="list-row"><span class="muted">${k}</span><span style="font-weight:700">${window.UI.esc(v)}</span></div>`; }
  function title(s){ return window.UI.titleCase(s); }
  function todayISO(){ return new Date().toISOString().slice(0,10); }
  function timeSlots(){ return ["09:00 AM","10:00 AM","11:00 AM","12:00 PM","01:00 PM","02:00 PM","03:00 PM","04:00 PM"]; }
  function to24(t){ if(!t) return "09:00"; const m=t.match(/(\d+):(\d+)\s*(AM|PM)/i); if(!m) return "09:00"; let h=+m[1]%12; if(/pm/i.test(m[3])) h+=12; return String(h).padStart(2,"0")+":"+m[2]; }
})();
