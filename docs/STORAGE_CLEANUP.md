# Daily storage cleanup (24-hour retention)

Supabase Storage was filling up with uploaded/rendered videos. A daily cron job
now deletes everything older than **24 hours**, keeping only the last day of
videos and their project rows.

## What it does

`GET /api/cron/cleanup-storage`:
1. Recursively walks the `videos` bucket (all user folders, `exports/`,
   `export-src/`).
2. Deletes every file whose `created_at` is more than 24 h ago (in batches).
3. Deletes `projects` rows older than 24 h so the DB stays in sync with storage.
4. Returns a JSON summary: `{ scannedFiles, deletedFiles, deletedProjects, retainedFiles, cutoff }`.

Files/records from the **last 24 h are kept**.

## Auth

The route requires `Authorization: Bearer ${CRON_SECRET}`. Set `CRON_SECRET`
(any long random string, e.g. `openssl rand -hex 32`) in your environment.

## Scheduling

### Vercel (automatic)
`vercel.json` declares the schedule:

```json
{ "crons": [{ "path": "/api/cron/cleanup-storage", "schedule": "0 3 * * *" }] }
```

Runs daily at **03:00 UTC**. Vercel automatically sends the
`Authorization: Bearer ${CRON_SECRET}` header when `CRON_SECRET` is set in the
project's Environment Variables — so just add `CRON_SECRET` in the Vercel
dashboard and deploy. (Hobby plan supports daily crons.)

### Docker / self-hosted
Vercel Cron doesn't apply. Add a daily system cron (or any scheduler) that hits
the endpoint with the secret, e.g. in the host crontab:

```
0 3 * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://YOUR_DOMAIN/api/cron/cleanup-storage >/dev/null
```

## Manual run / testing

```
curl -H "Authorization: Bearer $CRON_SECRET" https://YOUR_DOMAIN/api/cron/cleanup-storage
```
