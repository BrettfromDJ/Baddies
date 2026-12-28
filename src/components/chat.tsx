"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { formatDay, toDay } from "@/lib/dates";
import { markChatRead, useApp } from "@/lib/store";
import { useSkin } from "@/lib/skin";
import { burst } from "./charm/fx";
import { Avatar, cx } from "./ui";

const REACTIONS = ["❤️", "😂", "👏", "💪", "🔥", "😮"];
/** A message that is only a few emoji. The Charm look shows these large, without a bubble. */
const onlyEmoji = (s: string) => /^(?=.*\p{Extended_Pictographic})[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\s]+$/u.test(s) && [...new Intl.Segmenter().segment(s.replace(/\s/g, ""))].length <= 4;
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

export function Chat({ active }: { active: boolean }) {
  const { me, circle, members, messages, reactions, today, send, react } = useApp();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const atEnd = useRef(true);
  const height = useRef(0);

  const toEnd = () => { const el = list.current; if (el && atEnd.current) el.scrollTop = el.scrollHeight; };
  useLayoutEffect(toEnd, [messages, active]);
  // When the keyboard opens or closes, keep the same messages just above the text box.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const o = new ResizeObserver(() => {
      const before = height.current;
      height.current = el.clientHeight;
      if (atEnd.current) toEnd();
      else if (before && el.clientHeight) el.scrollTop += before - el.clientHeight;
    });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => { if (active && !document.hidden) markChatRead(); }, [active, messages]);

  const submit = async () => {
    const body = text.trim();
    if (!body) return;
    setText("");
    atEnd.current = true;
    if (box.current) { box.current.style.height = ""; box.current.focus(); }
    if (!(await send(body))) setText((t) => t || body);
  };

  const now = messages.length ? Date.now() : 0; // eslint-disable-line react-hooks/purity
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-line px-4 pb-3 pt-3">
        <h1 className="display title min-w-0 truncate pb-0.5">{circle!.name}</h1>
        <span className="flex shrink-0 -space-x-2">{members.slice(0, 5).map((m) => <span key={m.id} className="rounded-full ring-2 ring-paper"><Avatar id={m.id} name={m.name} color={m.color} size={30} /></span>)}</span>
      </header>
      <div ref={list} className="scroll-area flex-1 px-4 py-4" onScroll={(e) => { const t = e.currentTarget; if (t.clientHeight !== height.current) return; /* the keyboard moved it, not a person */ atEnd.current = t.scrollHeight - t.scrollTop - t.clientHeight < 60; }}>
        {/* Short chats sit at the bottom, next to the text box. */}
        <div className="flex min-h-full flex-col justify-end">
        {!messages.length && <div className="grid flex-1 place-items-center text-center"><div><p className="display title">Say hello</p><p className="mt-2 text-soft">Only the people in your circle can read this.</p></div></div>}
        {messages.map((m, i) => {
          const prev = messages[i - 1], mine = m.user_id === me!.id;
          const day = toDay(new Date(m.created_at)), newDay = !prev || toDay(new Date(prev.created_at)) !== day;
          const first = newDay || prev.user_id !== m.user_id;
          const who = members.find((x) => x.id === m.user_id);
          const rs = reactions.filter((r) => r.message_id === m.id);
          const kinds = [...new Set(rs.map((r) => r.emoji))];
          const open = picked === m.id;
          return (
            <div key={m.id}>
              {newDay && <p className="pb-0 pt-5 text-center text-xs text-soft">{day === today ? "Today" : formatDay(day, { weekday: "long", month: "short", day: "numeric" })}</p>}
              <div data-mine={mine || undefined} data-new={now - Date.parse(m.created_at) < 6000 || undefined} className={cx("said flex items-end gap-2", mine && "justify-end", first ? "mt-3" : "mt-1")}>
                {!mine && <span className="w-8 shrink-0">{first && <Avatar id={who?.id} name={who?.name ?? "?"} color={who?.color ?? "olive"} size={32} />}</span>}
                <div className={cx("flex max-w-[78%] flex-col", mine ? "items-end" : "items-start")}>
                  {first && !mine && <span className="mb-1 ml-1 text-[13px] font-semibold">{who?.name ?? "Former member"}</span>}
                  {open && (
                    <div className="mb-1.5 flex gap-0.5 rounded-full bg-white p-1 shadow-[0_2px_12px_rgb(40_30_25/0.12)]">
                      {REACTIONS.map((e) => <button key={e} type="button" aria-label={`React ${e}`} onClick={(ev) => { react(m.id, e); if (useSkin.getState().skin === "charm") burst(ev.currentTarget, { emoji: e, count: 8, power: 0.8 }); setPicked(""); }} className={cx("press grid size-10 place-items-center rounded-full text-xl", rs.some((r) => r.user_id === me!.id && r.emoji === e) && "bg-cream-2")}>{e}</button>)}
                    </div>
                  )}
                  <button type="button" onClick={() => setPicked(open ? "" : m.id)} data-mine={mine || undefined} data-emoji={onlyEmoji(m.body) || undefined} aria-label={`${m.body}. Tap to react`} className={cx("bubble whitespace-pre-wrap break-words rounded-[20px] px-4 py-2.5 text-left [overflow-wrap:anywhere]", mine ? "bg-pink" : "bg-white shadow-[inset_0_0_0_1px_var(--line)]")}>{m.body}</button>
                  {kinds.length > 0 && <span className={cx("relative -mt-1.5 flex gap-1", mine ? "mr-2" : "ml-2")}>{kinds.map((k) => <span key={k} className="rounded-full bg-white px-1.5 py-0.5 text-xs shadow-[0_0_0_1px_var(--line)]">{k}{rs.filter((r) => r.emoji === k).length > 1 && ` ${rs.filter((r) => r.emoji === k).length}`}</span>)}</span>}
                  {open && <span className="mt-1 px-1 text-xs text-soft">{clock(m.created_at)}</span>}
                </div>
              </div>
            </div>
          );
        })}
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="flex items-end gap-2 border-t border-line px-4 py-2.5">
        <textarea ref={box} rows={1} value={text} maxLength={1000} placeholder="Message your circle" aria-label="Message" enterKeyHint="send"
          onTouchEnd={(e) => { if (document.activeElement !== e.currentTarget) { e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); } }}
          onChange={(e) => { setText(e.target.value); e.target.style.height = "0"; e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`; }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void submit(); } }}
          className="h-11 min-h-11 flex-1 resize-none rounded-[24px] bg-white px-4 py-2.5 leading-6 shadow-[inset_0_0_0_1px_var(--line)] outline-none placeholder:text-soft/70" />
        <button type="submit" aria-label="Send" disabled={!text.trim()} onPointerDown={(e) => e.preventDefault()} className="press grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white"><ArrowUp size={20} /></button>
      </form>
    </div>
  );
}
