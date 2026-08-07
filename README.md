# QC Tracker

A daily QC task tracker. Each team member checks off their own tasks (and the
9-point QA checklist under each one) from their own device. Includes a Team
board overview, weekly/monthly Trends, and a 0%-completion alert.

This is a real, standalone web app — not a Claude artifact — so it needs a
tiny bit of setup to deploy, mainly so everyone's check-offs are stored
somewhere shared instead of just on one device.

## 1. Deploy to Vercel

**Option A — Vercel CLI (fastest)**

```bash
npm install -g vercel
cd qc-tracker
vercel
```

Follow the prompts (log in, pick a project name, accept the defaults).

**Option B — GitHub + Vercel dashboard**

1. Push this folder to a new GitHub repo.
2. Go to [vercel.com/new](https://vercel.com/new), import that repo, and click Deploy.

Either way, the first deploy will succeed but the app won't be able to save
data yet — that's step 2.

## 2. Add a Redis database (for shared storage)

Everyone's roster, tasks, and daily check-offs need to live somewhere all
devices can read and write to. Vercel's free Redis (Upstash) integration
handles this with zero code changes:

1. In your Vercel project, go to the **Storage** tab.
2. Click **Create Database** → choose **Redis** (powered by Upstash) → pick
   the free tier.
3. Click **Connect** to your project. Vercel automatically adds the
   `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` environment
   variables for you — no manual copying needed.
4. Go to **Deployments** and **redeploy** the latest deployment so it picks
   up the new environment variables.

That's it — the app is now live and shared across every device that opens
the link.

## 3. Share the link with your team

Send everyone the `*.vercel.app` URL Vercel gives you (shown on your project
dashboard, or printed by the CLI after deploy). Each person opens it on
their own phone or laptop, picks their name once under "My tasks", and
checks off their checklist from then on — it's remembered on that device.

## Local development (optional)

```bash
npm install
cp .env.example .env.local   # then fill in the Upstash values from Vercel's Storage tab
npm run dev
```

Open http://localhost:3000.

## Notes

- The "Manage roster" section under Team board is where you add/remove
  employees and daily tasks — no code edits needed for day-to-day changes.
- Everyone who has the link can view and edit the tracker; there's no login.
  Treat the link like you would any internal tool link.
- Tasks reset automatically each day; task-level history is preserved for
  the Trends tab.
