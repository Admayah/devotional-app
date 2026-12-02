# Deployment guide (free tier)

| Service | Platform | URL pattern |
|---------|----------|-------------|
| API | Render (free) | `https://daily-word-api.onrender.com` |
| PWA | Vercel | `https://daily-word.vercel.app` |
| Backoffice | Vercel (separate project) | `https://daily-word-admin.vercel.app` |
| Database | Neon | (connection string from dashboard) |
| Redis | Upstash | (connection string from dashboard) |

> **Free tier note:** Render spins down after 15 min of inactivity. The first request after idle takes ~30 s. Acceptable for development; upgrade to Render Starter ($7/mo) for production.

---

## 1. Database — Neon

1. Create account at [neon.tech](https://neon.tech)
2. Create a new project → copy the **Connection string** (pooled)
3. Keep it handy — you'll paste it into Render as `DATABASE_URL`

---

## 2. Redis — Upstash

1. Create account at [upstash.com](https://upstash.com)
2. Create a Redis database → copy the **Redis URL** (`rediss://...`)
3. Keep it handy — you'll paste it into Render as `REDIS_URL`

---

## 3. API — Render

1. Push this repo to GitHub (already done)
2. Go to [render.com](https://render.com) → **New → Blueprint**
3. Connect your GitHub repo — Render picks up `render.yaml` automatically
4. Fill in the four `sync: false` env vars:

   | Key | Value |
   |-----|-------|
   | `DATABASE_URL` | From Neon (pooled connection string) |
   | `REDIS_URL` | From Upstash |
   | `PHONE_ENCRYPTION_KEY` | Run `openssl rand -hex 16` → must be 32 chars |
   | `PUBLIC_URL` | Your Vercel PWA URL (set after step 4, then redeploy) |

5. Deploy → wait for health check at `/health` to pass
6. Copy the Render service URL (e.g. `https://daily-word-api.onrender.com`)

---

## 4. PWA — Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import the GitHub repo
3. Set **Root Directory** → `apps/pwa`
4. Add environment variable:

   | Key | Value |
   |-----|-------|
   | `API_URL` | Your Render URL (no trailing slash), e.g. `https://daily-word-api.onrender.com` |

5. Deploy

---

## 5. Backoffice — Vercel (separate project)

Same as the PWA but with **Root Directory** → `apps/backoffice` and the same `API_URL` env var.

---

## 6. Final wiring

After both Vercel projects deploy:

1. Copy the PWA's Vercel URL
2. Go to Render → your service → **Environment** → set `PUBLIC_URL` to the PWA URL
3. Click **Save Changes** → Render redeploys automatically

That's it — the full stack is live.
