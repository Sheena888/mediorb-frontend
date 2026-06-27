# MediOrb Web

Responsive web client for the MediOrb platform. Plain HTML, CSS, and vanilla JavaScript, styled to the MediOrb Design System, wired to the live backend.

## What is in this batch (Batch 1: foundation)

- **Design system** in `css/theme.css` (Primary Teal #0A9B8C, Trust Blue #0077B6, the #0077B6 to #00A89C gradient, Mulish type scale, 8px spacing). This is the single source of truth every later screen reuses.
- **Responsive app shell** in `css/shell.css` and `js/ui.js`: navy sidebar on desktop, bottom tab bar on mobile.
- **API client** in `js/api.js`: stores tokens, refreshes them automatically on expiry, and exposes `api.get/post/patch` plus `Auth.login / verifyOtp / me / logout`.
- **Login** (`login.html` + `js/login.js`): wired to the real backend, including the two-factor code step when an account has 2FA on. Redirects each role to its home.
- **Patient dashboard** (`patient/dashboard.html` + `js/patient-dashboard.js`): pulls the live profile, appointments, and health guide and renders them.

The PMV, Doctor, and Admin folders are placeholders for the next batches. Their nav links currently show a short "next batch" message instead of a dead link.

## The backend URL

Set in one place: `js/config.js`.

```
BASE_URL: "https://mediorb-backend-production-5964.up.railway.app/api"
```

If the backend address ever changes, change it there only.

## Run it locally

It is a static site, so it needs to be served over http (not opened as a file), because it uses absolute paths like `/js/api.js`.

Easiest with Node:

```
npx serve .
```

Or with Python:

```
python -m http.server 5500
```

Then open the address it prints (for example http://localhost:3000 or http://localhost:5500) and you land on the login page.

## Test the login

Use a demo account, password `Password123`:

- amina@mediorb.test (patient, lands on the patient dashboard)
- admin@mediorb.test, pmv@mediorb.test, doctor@mediorb.test (these roles' dashboards arrive in later batches)

If a login returns a code step, the account has two-factor on; enter the 6-digit code.

## Deploy (Netlify, drag and drop)

1. Go to netlify.com, sign in.
2. Drag this whole folder onto the "deploy" area, or connect the GitHub repo.
3. No build command is needed. Publish directory is the project root.
4. Open the Netlify URL.

Because the backend already allows any origin, the deployed site talks to it with no extra setup.

## Structure

```
mediorb-web/
  index.html              entry router (sends you to login or your home)
  login.html              sign in (+ 2FA)
  css/theme.css           design tokens + components
  css/shell.css           responsive sidebar / bottom-nav shell
  js/config.js            backend URL + role homes
  js/api.js               tokens, auto-refresh, auth, fetch helpers
  js/ui.js                toast, formatting, the app shell
  js/login.js             login page logic
  patient/dashboard.html  patient home
  js/patient-dashboard.js patient home logic
  pmv/ doctor/ admin/     reserved for later batches
```
