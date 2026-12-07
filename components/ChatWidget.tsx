"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
const CobaltSprite = dynamic(() => import("./effects/CobaltSprite"), { ssr: false });
import { GREETING, SUGGESTED_PROMPTS, getReply, type ChatMessage } from "@/lib/chat";
import { profile } from "@/lib/data";

const NUDGE_KEY = "chat-nudge-dismissed";

function safeGet(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage can be blocked — the nudge just shows again next visit */
  }
}

let idCounter = 0;
const nextId = () => `m${Date.now().toString(36)}${idCounter++}`;

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [nudge, setNudge] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  // one-time nudge bubble a few seconds after load
  useEffect(() => {
    if (safeGet(NUDGE_KEY)) return;
    const t = setTimeout(() => setNudge(true), 4500);
    return () => clearTimeout(t);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    launcherRef.current?.focus();
  }, []);

  const toggle = () => {
    setNudge(false);
    safeSet(NUDGE_KEY, "1");
    if (open) close();
    else setOpen(true);
  };

  // focus the input when opening; Escape closes
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 120);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  // keep the newest message in view
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, thinking, open]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || thinking) return;
    const next = [...messages, { id: nextId(), role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setThinking(true);
    try {
      const reply = await getReply(next);
      setMessages((m) => [...m, { id: nextId(), role: "assistant", content: reply }]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          id: nextId(),
          role: "assistant",
          content: `Something went wrong on my side. You can always reach Utkarsh at ${profile.email}.`,
        },
      ]);
    } finally {
      setThinking(false);
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  const onlyGreeting = messages.length === 1;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {/* ───────────── panel ───────────── */}
      <div
        role="dialog"
        aria-label={`Chat with ${profile.name}'s assistant`}
        aria-hidden={!open}
        // `inert` keeps the closed panel out of the tab order
        {...(!open ? ({ inert: true } as object) : {})}
        className={`flex h-[34rem] max-h-[calc(100dvh-8.5rem)] w-[23.5rem] max-w-[calc(100vw-2rem)] origin-bottom-right flex-col overflow-hidden rounded-xl border border-rule bg-panel shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)] transition-all duration-200 ease-out ${
          open ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-3 scale-95 opacity-0"
        }`}
      >
        {/* header */}
        <div className="flex items-center gap-3 border-b border-rule px-4 py-3">
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1400F6] shadow-[inset_0_0_0_2px_rgba(255,255,255,0.18)]">
            <span className="flex gap-1.5">
              <i className="block h-2.5 w-1 rounded-full bg-[#F3F2F8]" />
              <i className="block h-2.5 w-1 rounded-full bg-[#F3F2F8]" />
            </span>
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-panel bg-pine-bright" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-medium text-ink">Ask about {profile.name.split(" ")[0]}</p>
            <p className="truncate font-mono text-[11px] text-ink-dim">
              <span className="text-amber">preview</span> · answers from his portfolio
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setMessages([GREETING]);
              setInput("");
            }}
            className="rounded-md px-2 py-1 font-mono text-[11px] text-ink-dim transition-colors hover:text-amber"
            aria-label="Clear conversation"
          >
            clear
          </button>
          <button
            type="button"
            onClick={close}
            className="rounded-md p-1.5 text-ink-dim transition-colors hover:text-ink"
            aria-label="Close chat"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* messages */}
        <div
          ref={listRef}
          className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
        >
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                  m.role === "user"
                    ? "rounded-br-md bg-pine text-white"
                    : "rounded-bl-md border border-rule bg-bg text-ink"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}

          {thinking && (
            <div className="flex justify-start" aria-label="Assistant is typing">
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-rule bg-bg px-4 py-3.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-dim"
                    style={{ animationDelay: `${i * 140}ms` }}
                  />
                ))}
              </div>
            </div>
          )}

          {onlyGreeting && !thinking && (
            <div className="flex flex-wrap gap-2 pt-1">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void send(p)}
                  className="rounded-full border border-rule px-3 py-1.5 font-mono text-[11.5px] text-ink-dim transition-colors hover:border-amber hover:text-amber"
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* composer */}
        <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-rule p-3">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={500}
            placeholder="Ask anything about Utkarsh…"
            aria-label="Your message"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-lg border border-rule bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-dim/70 focus:border-pine focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || thinking}
            aria-label="Send message"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pine text-white transition-colors hover:bg-pine-bright disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-pine"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M2 8h11M9 3.5L13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </form>
      </div>

      {/* ───────────── nudge bubble ───────────── */}
      {nudge && !open && (
        <div className="absolute bottom-3 right-[5.25rem] w-max max-w-[14rem] rounded-lg border border-rule bg-panel px-3 py-2 font-mono text-xs text-ink shadow-lg">
          Ask me about Utkarsh 👋
          <span
            aria-hidden="true"
            className="absolute -right-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 border-r border-t border-rule bg-panel"
          />
        </div>
      )}

      {/* ───────────── launcher: the sprite itself ───────────── */}
      <button
        ref={launcherRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={open ? "Close chat" : "Open chat — ask about Utkarsh"}
        className="group relative h-[4.5rem] w-[4.5rem] overflow-hidden rounded-full border border-rule bg-[#0B0F0D] shadow-[0_10px_30px_-6px_rgba(0,0,0,0.8)] transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-pine"
      >
        {/* static stand-in until WebGL paints (and if it never does) */}
        <span
          aria-hidden="true"
          className="absolute inset-[10%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#4a3dff,#1400F6_60%,#0a0090)]"
        />
        <span className="pointer-events-none absolute inset-0">
          <CobaltSprite
            background="#0B0F0D"
            scale={132}
            follow="page"
            reach={10}
            lean={6}
            blink={4}
            float={6}
          />
        </span>
      </button>
    </div>
  );
}
