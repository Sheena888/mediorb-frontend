/* Shared Doctor shell. renderDoctorShell(activeKey, title). */
(function () {
  const NAV = [
    { key: "home",     label: "Home",          icon: "⌂", href: "/doctor/dashboard.html" },
    { key: "queue",    label: "Queue",         icon: "⏱", href: "/doctor/queue.html" },
    { key: "appts",    label: "Appointments",  icon: "📅", href: "/doctor/appointments.html" },
    { key: "consults", label: "Consultations", icon: "🩺", href: "/doctor/consultations.html" },
    { key: "profile",  label: "Profile",       icon: "☺", href: "/doctor/profile.html" },
  ];
  window.renderDoctorShell = function (activeKey, title) {
    if (!window.Auth.requireAuth()) return null;
    const user = window.Auth.currentUser() || {};
    return window.UI.renderShell({ mount: "#app", user, nav: NAV, activeKey, title });
  };
})();
