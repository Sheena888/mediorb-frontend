/* Shared PMV shell. Every PMV page calls renderPmvShell(activeKey, title). */
(function () {
  const NAV = [
    { key: "home",     label: "Home",          icon: "⌂", href: "/pmv/dashboard.html" },
    { key: "patients", label: "Patients",      icon: "👤", href: "/pmv/patients.html" },
    { key: "queue",    label: "Queue",         icon: "⏱", href: "/pmv/queue.html" },
    { key: "consults", label: "Consultations", icon: "🩺", href: "/pmv/consultations.html" },
    { key: "profile",  label: "Profile",       icon: "🏪", href: "/pmv/profile.html" },
  ];
  window.renderPmvShell = function (activeKey, title) {
    if (!window.Auth.requireAuth()) return null;
    const user = window.Auth.currentUser() || {};
    return window.UI.renderShell({ mount: "#app", user, nav: NAV, activeKey, title });
  };
})();
