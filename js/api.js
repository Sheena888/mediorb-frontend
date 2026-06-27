/* MediOrb Web - API client
   Talks to the live backend. Handles tokens, auto-refresh on 401, and auth.
   Token contract (from backend):
     POST /auth/login {email,password}
        -> {user, accessToken, refreshToken}  OR  {requires2fa:true, phone, devOtp?}
     POST /auth/verify-otp {phone, code} -> {user, accessToken, refreshToken}
     POST /auth/refresh {refreshToken}   -> {accessToken}
     GET  /users/me (Bearer)             -> full user (with role profile)
*/
(function () {
  const BASE = window.MEDIORB.BASE_URL;
  const K = { access: "mediorb_access", refresh: "mediorb_refresh", user: "mediorb_user" };

  const Tokens = {
    access: () => localStorage.getItem(K.access),
    refresh: () => localStorage.getItem(K.refresh),
    user: () => { try { return JSON.parse(localStorage.getItem(K.user) || "null"); } catch { return null; } },
    save: (access, refresh, user) => {
      if (access) localStorage.setItem(K.access, access);
      if (refresh) localStorage.setItem(K.refresh, refresh);
      if (user) localStorage.setItem(K.user, JSON.stringify(user));
    },
    saveAccess: (access) => access && localStorage.setItem(K.access, access),
    clear: () => { Object.values(K).forEach((k) => localStorage.removeItem(k)); },
  };

  async function tryRefresh() {
    const refreshToken = Tokens.refresh();
    if (!refreshToken) return null;
    try {
      const res = await fetch(`${BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.accessToken) { Tokens.saveAccess(data.accessToken); return data.accessToken; }
      return null;
    } catch { return null; }
  }

  // Core request. path starts with "/". Set auth:false for public endpoints.
  async function request(path, { method = "GET", body, auth = true, retry = true } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (auth && Tokens.access()) headers["Authorization"] = `Bearer ${Tokens.access()}`;

    let res;
    try {
      res = await fetch(`${BASE}${path}`, {
        method, headers, body: body ? JSON.stringify(body) : undefined,
      });
    } catch (e) {
      throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
    }

    if (res.status === 401 && auth && retry) {
      const fresh = await tryRefresh();
      if (fresh) return request(path, { method, body, auth, retry: false });
      Tokens.clear();
      throw new ApiError(401, "Your session has expired. Please sign in again.");
    }

    const text = await res.text();
    const data = text ? safeJson(text) : null;
    if (!res.ok) {
      const msg = (data && (data.message || data.error)) || `Request failed (${res.status})`;
      throw new ApiError(res.status, msg, data);
    }
    return data;
  }

  function safeJson(t) { try { return JSON.parse(t); } catch { return { message: t }; } }
  class ApiError extends Error {
    constructor(status, message, data) { super(message); this.status = status; this.data = data; }
  }

  const Auth = {
    isAuthed: () => !!Tokens.access(),
    currentUser: () => Tokens.user(),

    // Returns {twoFactor:true, phone} when a code is required, else {user}.
    async login(email, password) {
      const data = await request("/auth/login", { method: "POST", auth: false, body: { email, password } });
      if (data && data.requires2fa) return { twoFactor: true, phone: data.phone, devOtp: data.devOtp };
      Tokens.save(data.accessToken, data.refreshToken, data.user);
      return { twoFactor: false, user: data.user };
    },

    async verifyOtp(phone, code) {
      const data = await request("/auth/verify-otp", { method: "POST", auth: false, body: { phone, code } });
      Tokens.save(data.accessToken, data.refreshToken, data.user);
      return data.user;
    },

    async me() {
      const user = await request("/users/me", { method: "GET" });
      if (user) localStorage.setItem(K.user, JSON.stringify(user));
      return user;
    },

    logout() { Tokens.clear(); window.location.href = "/login.html"; },

    // Send a not-signed-in visitor to login; send a signed-in visitor to their home.
    requireAuth() {
      if (!Tokens.access()) { window.location.href = "/login.html"; return false; }
      return true;
    },
    homeFor(role) { return window.MEDIORB.HOME_FOR_ROLE[role] || "/login.html"; },
    redirectToHome(role) { window.location.href = Auth.homeFor(role); },
  };

  // Public helpers for screens
  window.api = {
    get: (p, opts) => request(p, { ...opts, method: "GET" }),
    post: (p, body, opts) => request(p, { ...opts, method: "POST", body }),
    patch: (p, body, opts) => request(p, { ...opts, method: "PATCH", body }),
    del: (p, opts) => request(p, { ...opts, method: "DELETE" }),
    request, ApiError,
  };
  window.Auth = Auth;
  window.Tokens = Tokens;
})();
