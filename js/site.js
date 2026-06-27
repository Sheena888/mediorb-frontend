/* MediOrb public site: injects the shared header and footer, handles the mobile
   menu, makes the call-to-action auth-aware, and runs the home hero slider. */
(function () {
  const PAGE = document.body.getAttribute("data-page") || "";
  const authed = window.Auth && window.Auth.isAuthed && window.Auth.isAuthed();
  const user = authed ? window.Auth.currentUser() : null;
  const dashHref = authed && user ? window.Auth.homeFor(user.role) : "/login.html";

  const links = [
    { key: "home", label: "Home", href: "/index.html" },
    { key: "services", label: "Services", href: "/services.html" },
    { key: "about", label: "About", href: "/about.html" },
    { key: "contact", label: "Contact", href: "/contact.html" },
  ];
  const navLinks = links.map(l => `<a href="${l.href}" class="${l.key === PAGE ? "active" : ""}">${l.label}</a>`).join("");
  const ctaButtons = authed
    ? `<a class="btn btn-primary" href="${dashHref}">My dashboard</a>`
    : `<a class="btn btn-ghost" href="/login.html">Sign in</a><a class="btn btn-primary" href="/signup.html">Get started</a>`;

  // Header
  const header = document.getElementById("site-header");
  if (header) {
    header.className = "site-header";
    header.innerHTML = `
      <div class="nav" id="navBar">
        <a class="nav-brand" href="/index.html"><img class="nav-logo" src="/assets/mediorb-icon.png" alt="MediOrb" /> MediOrb</a>
        <nav class="nav-links">${navLinks}</nav>
        <div class="nav-cta">${ctaButtons}</div>
        <button class="nav-toggle" id="navToggle" aria-label="Menu">☰</button>
      </div>
      <div class="mobile-menu" id="mobileMenu">
        ${links.map(l => `<a href="${l.href}">${l.label}</a>`).join("")}
        ${authed ? `<a class="btn btn-primary" href="${dashHref}">My dashboard</a>`
          : `<a class="btn btn-ghost" href="/login.html">Sign in</a><a class="btn btn-primary" href="/signup.html">Get started</a>`}
      </div>`;
    const toggle = document.getElementById("navToggle");
    const menu = document.getElementById("mobileMenu");
    toggle.onclick = () => { menu.style.display = menu.style.display === "flex" ? "none" : "flex"; };
  }

  // Footer
  const footer = document.getElementById("site-footer");
  if (footer) {
    footer.className = "site-footer";
    footer.innerHTML = `
      <div class="footer-inner">
        <div>
          <div class="footer-brand"><img class="nav-logo" src="/assets/mediorb-icon.png" alt="MediOrb" /> MediOrb</div>
          <p style="max-width:34ch">Quality care from the chemist nearest you. Telemedicine built for real conditions across Nigeria.</p>
        </div>
        <div class="footer-col"><h4>Product</h4>
          <a href="/services.html">Services</a><a href="/about.html">About us</a>
          <a href="/login.html">Sign in</a><a href="/signup.html">Create account</a></div>
        <div class="footer-col"><h4>For</h4>
          <a href="/login.html">Patients</a><a href="/login.html">Chemists (PMV)</a>
          <a href="/login.html">Doctors</a><a href="/login.html">Administrators</a></div>
        <div class="footer-col"><h4>Contact</h4>
          <p>[PLACEHOLDER_EMAIL]</p><p>[PLACEHOLDER_PHONE]</p><p>[PLACEHOLDER_ADDRESS]</p></div>
      </div>
      <div class="footer-bottom">© ${new Date().getFullYear()} MediOrb. All rights reserved. &middot; [PLACEHOLDER_RC_NUMBER]</div>`;
  }

  // Home hero slider
  const slider = document.getElementById("heroSlider");
  if (slider) {
    const slides = [...slider.querySelectorAll(".slide")];
    const dotWrap = document.getElementById("sliderDots");
    let i = 0;
    if (dotWrap) dotWrap.innerHTML = slides.map((_, n) => `<button class="dot-btn ${n === 0 ? "active" : ""}" data-n="${n}"></button>`).join("");
    const dots = dotWrap ? [...dotWrap.querySelectorAll(".dot-btn")] : [];
    function go(n) {
      slides[i].classList.remove("active"); if (dots[i]) dots[i].classList.remove("active");
      i = (n + slides.length) % slides.length;
      slides[i].classList.add("active"); if (dots[i]) dots[i].classList.add("active");
    }
    dots.forEach(d => d.onclick = () => { go(+d.dataset.n); reset(); });
    let timer = setInterval(() => go(i + 1), 5500);
    function reset() { clearInterval(timer); timer = setInterval(() => go(i + 1), 5500); }
  }
})();
