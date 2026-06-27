/* Reset password flow. The backend has no public reset endpoint yet, so this is
   a presentation flow: it generates a 6-digit code and prints it on screen (the
   same idea as the OTP), then accepts a new password and confirms. Wire the two
   marked calls to a real /auth/forgot and /auth/reset endpoint when added. */
(function () {
  const $ = (id) => document.getElementById(id);
  let email = null, sentCode = null;

  function step(n) {
    ["s1", "s2", "s3"].forEach((s, i) => $(s).classList.toggle("hidden", i !== n));
    [0, 1, 2].forEach(i => $("pip" + i).classList.toggle("on", i <= n));
  }

  setTimeout(function(){ window.UI.attachStrengthMeter && UI.attachStrengthMeter("newPass"); }, 60);
  $("reqBtn").onclick = request;
  $("resetBtn").onclick = reset;
  $("backBtn").onclick = () => step(0);
  $("code").addEventListener("keydown", e => { if (e.key === "Enter") $("newPass").focus(); });

  async function request() {
    email = $("email").value.trim();
    if (!/^[^@]+@[^@]+\.[^@]+$/.test(email)) return window.UI.toast("Enter a valid email", "err");
    const btn = $("reqBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';

    // DEMO: generate a code and show it on screen. Replace with:
    //   await window.api.post("/auth/forgot", { email }, { auth:false });
    sentCode = String(Math.floor(100000 + Math.random() * 900000));

    setTimeout(() => {
      $("toEmail").textContent = email;
      $("codeBanner").innerHTML = 'Demo reset code (shown on screen for the presentation): <b>' + sentCode + '</b>';
      $("code").value = sentCode; // autofill for a fast demo
      step(1);
      $("newPass").focus();
      btn.disabled = false; btn.innerHTML = "Send reset code";
    }, 500);
  }

  async function reset() {
    const code = $("code").value.trim();
    const newPass = $("newPass").value;
    if (code !== sentCode) return window.UI.toast("That code does not match", "err");
    if (newPass.length < 6) return window.UI.toast("Password must be at least 6 characters", "err");
    const btn = $("resetBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';

    // DEMO: confirm. Replace with:
    //   await window.api.post("/auth/reset", { email, code, newPassword:newPass }, { auth:false });
    setTimeout(() => { step(2); window.UI.toast("Password reset", "ok"); }, 500);
  }
})();
