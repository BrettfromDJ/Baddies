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

- The app's design is the **Charm** look: `src/components/charm/` and `src/app/skins/charm.css`. Its 3D charms and beads come from `blender/`. The earlier looks stay available in You > App look.
- A day is **closed** when all four shared goals are done. A missed day resets the streak, never the progress.
- A person is in one circle at a time. Personal goals are private unless shared.
- Privacy rules live in the database. `npm run test:db` checks them on a throwaway local Postgres; `npm test` covers dates, streaks and recaps.
- Check-offs save on the phone first and sync when online (`src/lib/store.ts`).

The photos in `src/photos` are AI-generated for this app (made in Canva). Colors live at the top of `src/app/globals.css`.
- Photos of the day live in a private storage folder and open only through expiring links, for the person's circle (`src/app/api/moment/`).
- The garden isn't stored. `src/lib/garden.ts` works it out from finished goals, and `src/components/garden/` draws it. Its flowers come from `blender/garden.py`.
- Charms and what earns them are listed in `src/lib/awards.ts`. Their pictures come from `blender/awards.py`.
- Photos and saved charms need the second migration. Until it has run, photos stay hidden and charms are kept on the phone.
