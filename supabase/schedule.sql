-- Run once in the live project, after filling in the two values.
-- Calls the app every 15 minutes to send evening nudges and Sunday recaps.
-- (Vercel's free plan only runs schedules once a day, so the database does it.)
create extension if not exists pg_cron;
create extension if not exists pg_net;
select vault.create_secret('https://YOUR-DOMAIN/api/cron', 'baddies_cron_url');
select vault.create_secret('YOUR-CRON_SECRET', 'baddies_cron_secret');
select cron.schedule('baddies-nudges', '*/15 * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'baddies_cron_url'),
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'baddies_cron_secret')),
    body := '{}'::jsonb)
$$);
