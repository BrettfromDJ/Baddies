-- Turns on notifications. Paste into Supabase's SQL Editor and press Run. Safe to run again.
-- It creates two private values, starts a schedule that calls the app every 15 minutes
-- (evening nudges and Sunday recaps), and shows the two values to copy into Vercel.
create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'bloom_cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'bloom_cron_secret');
  end if;
  -- A web push signing key is 32 random bytes. The app works out its public half when it builds.
  if not exists (select 1 from vault.secrets where name = 'bloom_push_key') then
    perform vault.create_secret(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/=', '-_'), 'bloom_push_key');
  end if;
end $$;

select cron.schedule('bloom-nudges', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://www.bloomsociety.app/api/cron',
    headers := jsonb_build_object('Authorization', 'Bearer ' ||
      (select decrypted_secret from vault.decrypted_secrets where name = 'bloom_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000)
$$);

select case name when 'bloom_push_key' then 'VAPID_PRIVATE_KEY' else 'CRON_SECRET' end as key, decrypted_secret as value
from vault.decrypted_secrets where name in ('bloom_push_key', 'bloom_cron_secret') order by 1;
