# Deployment Guide — Pal Medical Store Website

This guide covers deploying the upgraded **Pal Medical Store** full-stack Next.js 16 application (public site, Pharmacy Compliance portal, live MongoDB-backed Medicine Availability, and Admin Dashboard) to **Vercel** and **Render**.

> **Architecture Note:** All backend APIs (`src/app/api/*`), authentication (`src/proxy.ts` + JWT `HttpOnly` cookies), and frontend pages live inside this **single Next.js 16 App Router project**. You do **not** need a separate Express backend service to deploy on either Vercel or Render.

---

## 📋 Pre-Deployment Checklist

1. **MongoDB Atlas Ready:**
   - Create a cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
   - Create a database user with read/write access.
   - Under **Network Access**, allow connections from `0.0.0.0/0` (required for Vercel serverless IPs and Render dynamic egress IPs, or restrict to Render static outbound IPs if on a paid plan).
   - Copy the `mongodb+srv://...` connection string (include your database name, e.g. `/pal_medical_store?retryWrites=true&w=majority`).
2. **Generate a Strong `JWT_SECRET` (32+ chars):**
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
3. **Verify Local Production Build:**
   - On Linux / macOS / CI:
     ```bash
     npm run build
     ```
   - On Windows (if Turbopack hits a junction-point error on `mongoose`):
     ```bash
     npx next build --webpack
     ```
4. **Type-check & Lint:**
   ```bash
   npx tsc --noEmit
   ```
5. **Commit & Push Latest Changes:**
   ```bash
   git status
   git add .
   git commit -m "Upgrade Pal Medical Store with compliance & admin dashboard"
   git push origin main
   ```
   *(Double-check `.env.local` is ignored by `.gitignore` and never committed.)*

---

## 🔑 Required Environment Variables (Vercel & Render)

| Variable | Required | Example / Notes |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_GOOGLE_PLACE_ID` | Yes (reviews API) | `ChIJr5DU5cFnkDkRiTqkfG2dvTQ` |
| `GOOGLE_PLACES_API_KEY` | Yes (reviews API) | Your Google Places API key |
| `MONGODB_URI` | Yes (inventory/admin) | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/pal_medical_store?retryWrites=true&w=majority` |
| `JWT_SECRET` | Yes (admin auth) | Random 32+ character hex string (never commit) |
| `NEXT_PUBLIC_SITE_URL` | Yes (QR code) | Vercel: `https://pal-medical-store.vercel.app` <br> Render: `https://<your-service>.onrender.com` (or custom domain) |
| `ALLOWED_ORIGIN` | Optional (CORS) | Same value as `NEXT_PUBLIC_SITE_URL` (no trailing slash) |

> **Security:** Do **NOT** add `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, or `SEED_ADMIN_PASSWORD` to Vercel or Render environment variables. Use them only once from your local terminal to seed the initial `SUPERADMIN` account (see Step below).

---

## ⚡ Option 1: Deploy on Vercel (Recommended)

Vercel provides native Next.js 16 support, automatic HTTPS, global CDN, and instant previews.

### Method A: Vercel Web Dashboard
1. Go to **[vercel.com](https://vercel.com/)** and sign in with GitHub.
2. Click **"Add New..."** → **"Project"** and import **`vaibhavpal7549/Pal-Medical-Store`**.
3. Keep default build settings:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `./`
   - **Build Command:** `next build`
   - **Output Directory:** `.next`
4. Open **Environment Variables** and add all variables listed in the table above (set `NEXT_PUBLIC_SITE_URL` and `ALLOWED_ORIGIN` to `https://pal-medical-store.vercel.app` or your custom domain).
5. Click **"Deploy"**.
6. *(If updating an existing Vercel project)* Go to **Project → Settings → Environment Variables**, add the new variables (`MONGODB_URI`, `JWT_SECRET`, `NEXT_PUBLIC_SITE_URL`, `ALLOWED_ORIGIN`), and click **Redeploy**.

### Method B: Vercel CLI
```bash
npm install -g vercel
vercel
vercel --prod
```

### Custom Domain on Vercel
1. Open **Settings → Domains** in your Vercel project.
2. Add your domain and configure the DNS **A** (`76.76.21.21`) or **CNAME** (`cname.vercel-dns.com`) record.
3. Update `NEXT_PUBLIC_SITE_URL` and `ALLOWED_ORIGIN` to your custom domain and redeploy.

---

## 🚀 Option 2: Deploy on Render (Web Service)

Render runs this unified Next.js 16 app as a persistent Node.js **Web Service** (ideal if you want a dedicated always-on server or alternative host to Vercel).

### Step 1: Create a New Web Service
1. Go to **[dashboard.render.com](https://dashboard.render.com/)** and sign in with GitHub.
2. Click **"New +"** → **"Web Service"**.
3. Connect the repository **`vaibhavpal7549/Pal-Medical-Store`** (`main` branch).

### Step 2: Configure Build & Start Settings
| Setting | Value |
| :--- | :--- |
| **Language / Runtime** | `Node` |
| **Branch** | `main` |
| **Root Directory** | *(leave blank / `./`)* |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm run start` |
| **Instance Type** | Free (sleeps on idle) or Starter+ (always on) |

> **Important Note on Node Version:** Set environment variable `NODE_VERSION=20` (or `22`) if Render defaults to an older Node.js version. Next.js 16 requires Node.js `>= 20.9`.

### Step 3: Add Environment Variables on Render
In the Render Web Service under **Environment**, add:
- `NODE_VERSION` = `20`
- `NODE_ENV` = `production`
- `NEXT_PUBLIC_GOOGLE_PLACE_ID` = `ChIJr5DU5cFnkDkRiTqkfG2dvTQ`
- `GOOGLE_PLACES_API_KEY` = `your_google_places_api_key`
- `MONGODB_URI` = `your_mongodb_atlas_connection_string`
- `JWT_SECRET` = `your_32_plus_char_random_secret`
- `NEXT_PUBLIC_SITE_URL` = `https://<your-render-service>.onrender.com` (or your custom domain)
- `ALLOWED_ORIGIN` = `https://<your-render-service>.onrender.com`

*(Render automatically injects `PORT`; `next start` listens on it automatically.)*

### Step 4: Deploy & Custom Domain
1. Click **"Create Web Service"**. Render will install dependencies, build Next.js, and start the production server.
2. Once live, open `https://<your-render-service>.onrender.com`.
3. Optional custom domain: Go to **Settings → Custom Domains**, add your domain, update DNS as prompted, then update `NEXT_PUBLIC_SITE_URL` and `ALLOWED_ORIGIN` and trigger a manual redeploy.

> **Important Note on Vercel vs Render Simultaneous Use:** If both Vercel and Render point to the same MongoDB Atlas cluster, keep `MONGODB_URI` identical so inventory, pharmacist, and licence updates stay synchronized. Generate a strong `JWT_SECRET` on each environment (or share the same one if desired) and set `NEXT_PUBLIC_SITE_URL` to the domain you want encoded in the counter **QR Code**.

---

## 👤 One-Time Admin Account Bootstrap (`SUPERADMIN`)

If your MongoDB Atlas database does not yet have a `SUPERADMIN` user, run this once from your local machine (pointing `MONGODB_URI` to your production Atlas database):

**Windows (PowerShell):**
```powershell
$env:MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/pal_medical_store?retryWrites=true&w=majority"
$env:SEED_ADMIN_NAME="Pal Medical Owner"
$env:SEED_ADMIN_EMAIL="owner@yourdomain.com"
$env:SEED_ADMIN_PASSWORD="YourStrongPassword!123"
node scripts/seed-admin.mjs
```

**macOS / Linux / Bash:**
```bash
MONGODB_URI="mongodb+srv://..." \
SEED_ADMIN_NAME="Pal Medical Owner" \
SEED_ADMIN_EMAIL="owner@yourdomain.com" \
SEED_ADMIN_PASSWORD="YourStrongPassword!123" \
node scripts/seed-admin.mjs
```

After confirming login at `/admin/login`, create additional `INVENTORY_MANAGER` or `CONTENT_MANAGER` users inside **Admin → Admin Users**.

---

## ✅ Post-Deployment Verification Checklist

Test these routes after deploying on Vercel / Render:

- `/` — Homepage, Hero buttons (`Call Now`, `WhatsApp Us`, `Review Us`, `Website`, `Get Directions`), Gallery, Reviews, Contact form, FAQ, Footer (`© 2027`).
- `/compliance` — Store info, verified Drug Licences, Registered Pharmacist, Medicine disclosure, Weekly Stock status, QR code download & A4 poster print.
- `/products` — Live medicine search, category/availability filters, pagination, availability notice.
- `/pharmacist` — Registered Pharmacist profile (only shows verified & active records).
- `/privacy-policy`, `/terms`, `/disclaimer` — Legal pages.
- `/admin/login` — Sign in with seeded `SUPERADMIN`, verify redirect to `/admin/dashboard`.
- `/admin/dashboard` — KPIs, charts, claims checklist, recent activity.
- `/admin/medicines` & `/admin/inventory` — Add/edit medicine, download `.xlsx` template, test bulk upload preview & import.
- `/admin/stock-history` — Publish weekly update and verify status updates on `/compliance`.
- `/admin/licences` — Add licence, upload private PDF/image, verify as `SUPERADMIN`, confirm unauthenticated users **cannot** access `/api/admin/licences/<id>/document`.
- `/admin/pharmacist`, `/admin/store-settings`, `/admin/qr-code`, `/admin/users`, `/admin/audit-logs`.
- **Security check:** Visiting `GET /api/admin/dashboard` while logged out must return HTTP **`401`**.

---

## 🛠️ Troubleshooting

### 1. `querySrv ECONNREFUSED` on local Windows
- `src/lib/db.ts` and `scripts/seed-admin.mjs` include an automatic DNS fallback to `8.8.8.8` / `1.1.1.1` when `querySrv` fails with `ECONNREFUSED`. On Vercel/Render (Linux), native DNS is used directly.

### 2. `503 Database is not configured`
- Verify `MONGODB_URI` is set in Vercel / Render environment variables and that you redeployed after adding it.

### 3. `Authentication service misconfigured (check JWT_SECRET)`
- Ensure `JWT_SECRET` is at least 32 characters long.

### 4. MongoDB Atlas Connection Timeout on Vercel / Render
- Confirm MongoDB Atlas → **Network Access** allows `0.0.0.0/0` (or the host's outbound IPs) and that special characters in the DB password are URL-encoded.

### 5. Render Build Runs Out of Memory / Slow Cold Start
- Ensure `NODE_VERSION=20` (or `22`). On the free Render tier, the first request after inactivity can take 30–60s to wake up; upgrading to Starter removes sleep.

### 6. Private Uploads & Ephemeral Filesystem
- Pharmacist photos (≤ 1 MB) and private licence documents (≤ 2 MB) are stored safely inside MongoDB rather than the local container filesystem, so they persist across both Vercel serverless invocations and Render container restarts.

---

## 🔄 Updating Live Deployments

Push your changes to the `main` branch on GitHub:
```bash
git add .
git commit -m "Describe your update"
git push origin main
```
Both **Vercel** and **Render** automatically rebuild and redeploy from `main` (if Auto-Deploy is enabled).
