/* Shared Admin shell. renderAdminShell(activeKey, title). */
(function () {
  const NAV = [
    { key: "home",   label: "Overview",     icon: "▦", href: "/admin/dashboard.html" },
    { key: "users",  label: "Users",        icon: "👥", href: "/admin/users.html" },
    { key: "verify", label: "Verify",       icon: "✔", href: "/admin/verify.html" },
    { key: "guides", label: "Guides",       icon: "📖", href: "/admin/guides.html" },
    { key: "appts",  label: "Appointments", icon: "📅", href: "/admin/appointments.html" },
  ];
  window.renderAdminShell = function (activeKey, title) {
    if (!window.Auth.requireAuth()) return null;
    const user = window.Auth.currentUser() || {};
    return window.UI.renderShell({ mount: "#app", user, nav: NAV, activeKey, title });
  };
})();
