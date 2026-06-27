/* MediOrb Web - shared UI helpers (toast, formatting, the responsive app shell). */
(function () {
  function toast(msg, kind = "") {
    let t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
    t.className = ""; t.textContent = msg; if (kind) t.classList.add(kind);
    requestAnimationFrame(() => t.classList.add("show"));
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 3200);
  }

  function initials(first = "", last = "") {
    return ((first[0] || "") + (last[0] || "")).toUpperCase() || "U";
  }

  function fmtDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d)) return "";
    return d.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }
  function fmtDay(iso) {
    if (!iso) return "";
    const d = new Date(iso); if (isNaN(d)) return "";
    const today = new Date(); const same = d.toDateString() === today.toDateString();
    return same ? "Today" : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }

  function statusBadge(status) {
    const s = String(status || "").toUpperCase();
    const map = {
      CONFIRMED: ["badge-success", "Confirmed"], COMPLETED: ["badge-muted", "Completed"],
      PENDING: ["badge-warning", "Pending"], SCHEDULED: ["badge-info", "Scheduled"],
      CANCELLED: ["badge-muted", "Cancelled"], IN_PROGRESS: ["badge-primary", "In progress"],
      WAITING: ["badge-warning", "Waiting"],
    };
    const [cls, label] = map[s] || ["badge-muted", titleCase(s)];
    return `<span class="badge ${cls}">${label}</span>`;
  }
  function titleCase(s) { return String(s || "").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()); }
  function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  /* Responsive shell: desktop = navy sidebar, mobile = top bar + bottom nav.
     nav = [{label, href, icon, key}]. activeKey marks the current page. */
  function renderShell({ mount, user, nav, activeKey, title }) {
    const root = typeof mount === "string" ? document.querySelector(mount) : mount;
    const name = `${user?.firstName || ""} ${user?.lastName || ""}`.trim() || "MediOrb user";
    const sidebarLinks = nav.map((n) => `
      <a class="nav-link ${n.key === activeKey ? "active" : ""}" href="${n.href}">
        <span class="nav-ico">${n.icon || "•"}</span><span>${esc(n.label)}</span>
      </a>`).join("");
    const bottomLinks = nav.slice(0, 5).map((n) => `
      <a class="tab ${n.key === activeKey ? "active" : ""}" href="${n.href}">
        <span class="tab-ico">${n.icon || "•"}</span><span class="tab-lbl">${esc(n.label)}</span>
      </a>`).join("");

    root.innerHTML = `
      <div class="shell">
        <aside class="sidebar">
          <div class="brand"><img class="brand-logo" src="/assets/mediorb-icon.png" alt="MediOrb" /> MediOrb</div>
          <nav class="nav">${sidebarLinks}</nav>
          <button class="nav-link logout" id="shellLogout"><span class="nav-ico">⎋</span><span>Sign out</span></button>
        </aside>
        <div class="main">
          <header class="topbar">
            <h1 class="topbar-title">${esc(title || "")}</h1>
            <div class="row gap-3">
              <button class="icon-btn" id="shellBell" title="Notifications">🔔</button>
              <div class="avatar" title="${esc(name)}">${initials(user?.firstName, user?.lastName)}</div>
            </div>
          </header>
          <main class="content" id="content"></main>
        </div>
        <nav class="bottomnav">${bottomLinks}</nav>
      </div>`;

    const lo = document.getElementById("shellLogout");
    if (lo) lo.onclick = () => window.Auth.logout();

    // Links to pages not built yet (href="#") give feedback instead of 404.
    root.querySelectorAll('a[href="#"]').forEach((a) => {
      a.addEventListener("click", (e) => { e.preventDefault(); toast("That section arrives in the next batch"); });
    });
    return document.getElementById("content");
  }

  window.UI = { toast, initials, fmtDate, fmtDay, statusBadge, titleCase, esc, renderShell };

  /* Password show/hide: adds an eye toggle to every password field, including
     ones rendered later. Runs now and watches for new inputs. */
  function enhancePassword(input) {
    if (!input || input.dataset.pwEnhanced) return;
    input.dataset.pwEnhanced = "1";
    const wrap = document.createElement("span");
    wrap.style.cssText = "position:relative;display:block";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    input.style.paddingRight = "44px";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("aria-label", "Show password");
    btn.textContent = "👁";
    btn.style.cssText = "position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;font-size:17px;opacity:.55;padding:6px;line-height:1";
    btn.onclick = () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.style.opacity = show ? "1" : ".55";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    };
    wrap.appendChild(btn);
  }
  function enhanceAllPasswords(root) {
    (root || document).querySelectorAll('input[type="password"]:not([data-pw-enhanced])').forEach(enhancePassword);
  }
  if (document.readyState !== "loading") enhanceAllPasswords();
  else document.addEventListener("DOMContentLoaded", () => enhanceAllPasswords());
  // Catch password fields added by later JS (profile, modals, etc.)
  if (window.MutationObserver) {
    new MutationObserver(() => enhanceAllPasswords()).observe(document.documentElement, { childList: true, subtree: true });
  }
  window.UI.enhancePasswords = enhanceAllPasswords;

  /* Password strength meter. Attach to a password input id. */
  function passwordScore(v) {
    v = v || ""; let s = 0;
    if (v.length >= 6) s++; if (v.length >= 10) s++;
    if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
    if (/\d/.test(v)) s++; if (/[^A-Za-z0-9]/.test(v)) s++;
    return Math.min(s, 4);
  }
  function attachStrengthMeter(inputId) {
    const input = document.getElementById(inputId);
    if (!input || input.dataset.meter) return;
    input.dataset.meter = "1";
    const meter = document.createElement("div");
    meter.style.cssText = "margin:8px 0 2px";
    meter.innerHTML = `<div style="display:flex;gap:4px">${[0,1,2,3].map(()=>'<span style="flex:1;height:5px;border-radius:99px;background:#e5e7eb"></span>').join("")}</div>
      <div class="small" style="margin-top:5px;color:var(--text-muted)"></div>`;
    const host = input.closest(".field") || input.parentNode;
    host.parentNode.insertBefore(meter, host.nextSibling);
    const bars = [...meter.querySelectorAll("span")];
    const label = meter.querySelector("div.small");
    const COLORS = ["#D63031", "#E08A00", "#0077B6", "#00BB94"];
    const WORDS = ["Too weak", "Weak", "Good", "Strong"];
    input.addEventListener("input", () => {
      const v = input.value, score = passwordScore(v);
      const lvl = v ? Math.max(1, score) : 0;
      bars.forEach((b, i) => b.style.background = i < lvl ? COLORS[Math.min(lvl - 1, 3)] : "#e5e7eb");
      label.textContent = v ? WORDS[Math.min(lvl - 1, 3)] : "";
      label.style.color = v ? COLORS[Math.min(lvl - 1, 3)] : "var(--text-muted)";
    });
  }
  window.UI.passwordScore = passwordScore;
  window.UI.attachStrengthMeter = attachStrengthMeter;
})();
