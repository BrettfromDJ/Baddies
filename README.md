# Bloom Society

A small circle of people keeping four shared daily goals (eating, water, workout, reading) plus their own, and cheering each other on. It's a website that installs to a phone's home screen.

The name is set in `src/lib/config.ts` (and the fallback title in `public/sw.js`).

**Stack:** Next.js on Vercel, Supabase (sign-in, database, live updates), Tailwind, web push.

```bash
npm install
```

```bash
npm run dev
```

With no environment variables it runs as a **demo** with sample people, saved only on that device.

## Going live

1. Create a Supabase project and run `supabase/migrations/`.
2. Auth > Emails: set up an email sender (SMTP). Supabase's built-in one only reaches the project's own team. Put `{{ .Token }}` in both the **Magic Link** and **Confirm signup** templates, and set the code length to 6.
3. Run `supabase/schedule.sql` for notifications. It shows two values to copy.
4. Fill in the variables from `.env.example` in Vercel (`NEXT_PUBLIC_` ones as Config, the rest as Secret), then redeploy. New values only apply to new deployments.

## How it works

- A day is **closed** when all four shared goals are done. A missed day resets the streak, never the progress.
- A person is in one circle at a time. Personal goals are private unless shared.
- Privacy rules live in the database. `npm run test:db` checks them on a throwaway local Postgres; `npm test` covers dates, streaks and recaps.
- Check-offs save on the phone first and sync when online (`src/lib/store.ts`).

**Design:** a person is a flower and each shared goal is a petal (`src/components/flower.tsx`). Strong color belongs to people. Everything else is ink on white, with thin lines instead of boxes.
