/* Login flow logic. */
(function () {
  // Already signed in? Go straight to the right home.
  if (window.Auth.isAuthed()) {
    const u = window.Auth.currentUser();
    if (u && u.role) { window.location.replace(window.Auth.homeFor(u.role)); return; }
  }

  const $ = (id) => document.getElementById(id);
  const stepLogin = $("step-login"), stepOtp = $("step-otp");
  let pendingPhone = null;

  function busy(btn, on, label) {
    btn.disabled = on;
    btn.innerHTML = on ? '<span class="spin"></span>' : label;
  }

  async function doLogin() {
    const email = $("email").value.trim();
    const password = $("password").value;
    if (!email || !password) { UI.toast("Enter your email and password", "err"); return; }
    busy($("loginBtn"), true, "Sign in");
    try {
      const res = await window.Auth.login(email, password);
      if (res.twoFactor) {
        pendingPhone = res.phone;
        $("otpPhone").textContent = maskPhone(res.phone);
        const banner = $("otpBanner");
        if (res.devOtp) {
          banner.innerHTML = `Demo code (shown on screen for the presentation): <b style="font-size:20px;letter-spacing:3px">${res.devOtp}</b>`;
          banner.classList.remove("hidden");
          $("otp").value = res.devOtp; // autofill for a fast demo
        }
        stepLogin.classList.add("hidden"); stepOtp.classList.remove("hidden");
        $("otp").focus();
      } else {
        UI.toast("Welcome back", "ok");
        window.Auth.redirectToHome(res.user.role);
      }
    } catch (e) {
      UI.toast(e.message || "Sign in failed", "err");
    } finally {
      busy($("loginBtn"), false, "Sign in");
    }
  }

  async function doVerify() {
    const code = $("otp").value.trim();
    if (code.length !== 6) { UI.toast("Enter the 6-digit code", "err"); return; }
    busy($("otpBtn"), true, "Verify and continue");
    try {
      const user = await window.Auth.verifyOtp(pendingPhone, code);
      UI.toast("Verified", "ok");
      window.Auth.redirectToHome(user.role);
    } catch (e) {
      UI.toast(e.message || "Verification failed", "err");
    } finally {
      busy($("otpBtn"), false, "Verify and continue");
    }
  }

  function maskPhone(p) { if (!p) return "your phone"; return p.replace(/.(?=.{3})/g, "•"); }

  $("loginBtn").onclick = doLogin;
  $("otpBtn").onclick = doVerify;
  $("otpBack").onclick = () => { stepOtp.classList.add("hidden"); stepLogin.classList.remove("hidden"); };
  $("password").addEventListener("keydown", (e) => { if (e.key === "Enter") doLogin(); });
  $("otp").addEventListener("keydown", (e) => { if (e.key === "Enter") doVerify(); });
})();
