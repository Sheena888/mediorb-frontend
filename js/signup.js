/* Patient sign-up. Registers, then shows the OTP on screen (free tiers may not
   deliver SMS/email reliably; the backend returns the code in dev mode). */
(function () {
  const $ = (id) => document.getElementById(id);
  let phone = null;

  setTimeout(function(){ window.UI.attachStrengthMeter && UI.attachStrengthMeter("password"); }, 60);
  $("createBtn").onclick = create;
  $("verifyBtn").onclick = verify;
  $("otp").addEventListener("keydown", (e) => { if (e.key === "Enter") verify(); });

  async function create() {
    const payload = {
      role: "PATIENT",
      firstName: $("firstName").value.trim(),
      lastName: $("lastName").value.trim(),
      phone: $("phone").value.trim(),
      email: $("email").value.trim(),
      password: $("password").value,
      preferredLanguage: $("language").value,
    };
    if (!payload.firstName || !payload.lastName || !payload.phone || !payload.email || payload.password.length < 6) {
      return window.UI.toast("Fill all fields (password 6+ characters)", "err");
    }
    const btn = $("createBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const res = await window.api.post("/auth/register", payload, { auth: false });
      phone = payload.phone;
      // Show the code on screen for the demo. The backend returns devOtp in dev mode.
      const code = res && (res.devOtp || res.otp);
      showOtp(code);
      $("step-form").classList.add("hidden");
      $("step-otp").classList.remove("hidden");
      $("otp").focus();
    } catch (e) {
      window.UI.toast(e.message || "Could not create account", "err");
    } finally { btn.disabled = false; btn.textContent = "Create account"; }
  }

  function showOtp(code) {
    const banner = $("otpBanner");
    if (code) {
      banner.innerHTML = `Demo code (shown on screen for the presentation): <b>${code}</b>`;
      $("otp").value = code; // autofill so the demo is fast
    } else {
      banner.innerHTML = `A code was sent to your phone and email. Enter it below.`;
    }
  }

  async function verify() {
    const code = $("otp").value.trim();
    if (code.length !== 6) return window.UI.toast("Enter the 6-digit code", "err");
    const btn = $("verifyBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const user = await window.Auth.verifyOtp(phone, code);
      window.UI.toast("Welcome to MediOrb", "ok");
      window.Auth.redirectToHome(user.role);
    } catch (e) {
      window.UI.toast(e.message || "Verification failed", "err");
    } finally { btn.disabled = false; btn.textContent = "Verify and continue"; }
  }
})();
