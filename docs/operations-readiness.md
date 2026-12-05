# JobiVerse operations readiness

## Automatic deployment

Render must keep **Auto-Deploy = On Commit** for the `main` branch. `render.yaml` also declares `autoDeployTrigger: commit`. After every push, confirm the new commit appears in Render Deploys.

## Error monitoring

Client runtime errors are sent to `/api/monitoring/client-error` and stored in `client_error_events`. Apply migration `20261205150000_client_error_monitoring.sql` before enabling production review. The table is service-role only.

## Daily database backups

The GitHub Actions workflow runs daily at 02:00 IST and retains private repository artifacts for 14 days. Add repository secret `SUPABASE_DB_URL` using the Supabase direct or session-pooler PostgreSQL connection string. Run the workflow manually once and restore-test the generated dump with `pg_restore --list`.

## Search indexing

Set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` in Render, verify `https://jobiverse.in` in Google Search Console and submit `https://jobiverse.in/sitemap.xml`. Monitor indexing for job, city, role and sector pages.

## Mobile release checklist

- Test homepage and navigation at 360×800 and 390×844.
- Complete signup/login for every role.
- Submit a candidate application and employer requirement.
- Open creator service creation, checkout and account pages.
- Confirm every tap target is reachable and no horizontal page overflow appears.
