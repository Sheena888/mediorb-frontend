/* Shared patient shell. Every patient page calls renderPatientShell(activeKey, title). */
(function () {
  const NAV = [
    { key: "home",    label: "Home",        icon: "⌂", href: "/patient/dashboard.html" },
    { key: "book",    label: "Book",        icon: "＋", href: "/patient/book.html" },
    { key: "queue",   label: "Queue",       icon: "⏱", href: "/patient/queue.html" },
    { key: "card",    label: "Health Card", icon: "🪪", href: "/patient/health-card.html" },
    { key: "records", label: "Records",     icon: "🗂", href: "/patient/records.html" },
    { key: "guide",   label: "Guide",       icon: "📖", href: "/patient/guide.html" },
    { key: "profile", label: "Profile",     icon: "☺", href: "/patient/profile.html" },
  ];

  window.renderPatientShell = function (activeKey, title) {
    if (!window.Auth.requireAuth()) return null;
    const user = window.Auth.currentUser() || {};
    return window.UI.renderShell({ mount: "#app", user, nav: NAV, activeKey, title });
  };
  window.PATIENT_NAV = NAV;
})();
