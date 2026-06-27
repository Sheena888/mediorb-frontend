/* MediOrb Web - configuration
   The single place the backend URL is set. Change here if the URL ever changes. */
window.MEDIORB = {
  // Live MediOrb backend (Railway). Includes the /api prefix.
  BASE_URL: "https://mediorb-backend-production-5964.up.railway.app/api",

  // Where each role lands after sign in.
  HOME_FOR_ROLE: {
    PATIENT: "/patient/dashboard.html",
    PMV: "/pmv/dashboard.html",
    DOCTOR: "/doctor/dashboard.html",
    ADMIN: "/admin/dashboard.html",
  },
};
