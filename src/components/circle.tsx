"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { addDays, startOfWeek, timeAgo } from "@/lib/dates";
import { shareInvite } from "@/lib/device";
import { coreDone } from "@/lib/goals";
import { api, useApp } from "@/lib/store";
import type { Member } from "@/lib/types";
import { Avatar, Bouquet, colorOf, dayOf, Flower, petalsOf } from "./flower";
import { CircleForm, MemberSheet, plural } from "./sheets";
import { Button, cx, rowClass, Sheet, TextButton, useAction } from "./ui";

/** Everyone as a stem for the bouquet. */
export function useStems() {
  const { me, circle, members, entries, today } = useApp();
  return members.map((m) => ({ id: m.id, name: m.id === me!.id ? "You" : m.name, tone: colorOf(m.color), petals: petalsOf(entries, m.id, today, circle!), label: `${m.id === me!.id ? "You" : m.name}, ${coreDone(entries, m.id, today)} of 4 done today` }));
}

export function CircleTab({ openRecap }: { openRecap: () => void }) {
  const { me, circle, members, entries, cheers, today, updateCircle, say, setTab, setDay } = useApp();
  const [member, setMember] = useState<Member | null>(null);
  const [editing, setEditing] = useState(false);
  const { busy, run } = useAction();
  const stems = useStems();
  const c = circle!;
  const owner = members.find((m) => m.id === me!.id)?.role === "owner";
  const others = members.filter((m) => m.id !== me!.id);
  const nameOf = (id: string, start = false) => (id === me!.id ? (start ? "You" : "you") : members.find((m) => m.id === id)?.name ?? "Someone");
  const lastWeek = addDays(startOfWeek(today), -7);
  const hasLastWeek = addDays(lastWeek, 6) >= c.start_date;

  return (
    <div className="scroll-area h-full pb-8">
      <div className="overflow-hidden bg-leafy">
        <header className="under-bar flex items-start justify-between gap-4 px-6">
          <h1 className="display title min-w-0 break-words pt-1.5">{c.name}</h1>
          <div className="flex gap-5">
            {owner && <TextButton onClick={() => setEditing(true)} aria-label="Circle settings">Edit</TextButton>}
            <TextButton onClick={() => void shareInvite()} aria-label="Invite someone">Invite</TextButton>
          </div>
        </header>
        <Bouquet people={stems} onPick={(id) => { if (id === me!.id) { setDay(today); setTab("today"); } else setMember(members.find((m) => m.id === id) ?? null); }} />
      </div>

      <section className="px-6 pt-2" aria-label="Members">
        {!others.length && <div className="pt-5"><h2 className="display title">A bunch needs more than one</h2><p className="mb-4 mt-1 text-soft">Send your invite, and everyone who joins shows up here as a flower.</p><Button onClick={() => void shareInvite()}>Invite someone</Button></div>}
        <ul>
          {others.map((m, i) => (
            <li key={m.id} className={cx(rowClass, i === 0 && "!border-t-0")}>
              <Flower petals={petalsOf(entries, m.id, today, c)} tone={colorOf(m.color)} size={34} />
              <span className="min-w-0 flex-1 break-words py-2 leading-snug">{dayOf(m.name, coreDone(entries, m.id, today))}</span>
              <TextButton onClick={() => setMember(m)} aria-label={`Cheer ${m.name}`} className="self-stretch pl-3">Cheer</TextButton>
            </li>
          ))}
        </ul>
      </section>

      <section className="px-6 pt-8" aria-label="Recent cheers">
        <h2 className="display title mb-4">Flowers sent</h2>
        {!cheers.length && <p className="mb-4 text-soft">None yet. Yours could be the first.</p>}
        <ul>
          {cheers.slice(0, 12).map((x) => {
            const from = members.find((m) => m.id === x.from_user);
            return (
              <li key={x.id} className={cx(rowClass, "py-3")}>
                <Avatar name={from?.name ?? "?"} color={from?.color ?? "olive"} size={38} />
                <div className="min-w-0 flex-1 break-words">{x.note && <p className="leading-snug">{x.note}</p>}<p className={cx(x.note && "text-[15px] text-soft")}>{nameOf(x.from_user, true)} to {nameOf(x.to_user)}</p></div>
                <span className="text-[15px] text-soft">{timeAgo(x.created_at)}</span>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={openRecap} className={cx(rowClass, "press w-full justify-between border-b font-semibold")}>{hasLastWeek ? "Last week in review" : "Your week so far"}<ChevronRight size={22} strokeWidth={1.8} /></button>
      </section>

      <MemberSheet member={member} onClose={() => setMember(null)} />
      <Sheet open={editing} onClose={() => setEditing(false)} title="Your circle">
        <CircleForm initial={(({ id: _i, invite_code: _c, ...rest }) => rest)(c)} today={today} submit="Save changes" busy={busy}
          onSubmit={(d) => void run(async () => { await updateCircle(d); setEditing(false); say("Saved for everyone"); })} />
        <p className="mt-3 text-center text-[15px] text-soft">New goals start today. Past days don’t change.</p>
        {members.length > 1 && <Members busy={busy} run={run} />}
      </Sheet>
    </div>
  );
}

function Members({ busy, run }: Pick<ReturnType<typeof useAction>, "busy" | "run">) {
  const { members, me, refresh, say } = useApp();
  const [sure, setSure] = useState("");
  return (
    <div className="mt-8"><h3 className="mb-2 text-[15px] font-semibold">{plural(members.length, "person", "people")}</h3>
      {members.filter((m) => m.id !== me!.id).map((m) => (
        <div key={m.id} className={rowClass}><Avatar name={m.name} color={m.color} size={34} /><span className="flex-1 truncate">{m.name}</span>
          <TextButton disabled={busy} className="!text-danger" onClick={() => {
            if (sure !== m.id) return setSure(m.id);
            void run(async () => { await api().removeMember(m.id); await refresh(); say(`${m.name} was removed`); });
          }}>{sure === m.id ? `Yes, remove ${m.name}` : "Remove"}</TextButton></div>
      ))}
    </div>
  );
}
