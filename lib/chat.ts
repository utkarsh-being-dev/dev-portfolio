import { profile, projects, skills, certifications, achievements } from "@/lib/data";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export const GREETING: ChatMessage = {
  id: "greeting",
  role: "assistant",
  content: `Hi! I'm the assistant for ${profile.name}'s portfolio. Ask me about his projects, skills, education, or how to reach him.`,
};

export const SUGGESTED_PROMPTS = [
  "What has Utkarsh built?",
  "What's his tech stack?",
  "Tell me about his education",
  "How can I contact him?",
];

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  PREVIEW RESPONDER — swap this out when the real AI is wired up.
 * ─────────────────────────────────────────────────────────────────────────
 *  The chat UI only ever calls `getReply(history)`, so connecting a real model
 *  is a one-function change. Suggested path:
 *
 *    1. Add `app/api/chat/route.ts` that takes `{ messages }`, prepends a
 *       system prompt built from `lib/data.ts`, and calls your LLM provider
 *       with the key stored in a Vercel env var (never ship the key to the client).
 *    2. Replace the body below with:
 *         const res = await fetch("/api/chat", {
 *           method: "POST",
 *           headers: { "Content-Type": "application/json" },
 *           body: JSON.stringify({ messages: history }),
 *         });
 *         if (!res.ok) throw new Error("chat failed");
 *         return (await res.json()).reply as string;
 *
 *  Until then this answers from the same data that powers the site, so the
 *  interface can be demoed end to end.
 */
export async function getReply(history: ChatMessage[]): Promise<string> {
  const last = [...history].reverse().find((m) => m.role === "user");
  const q = (last?.content ?? "").toLowerCase();

  // small, human-feeling delay so the typing indicator is visible
  await new Promise((r) => setTimeout(r, 650 + Math.random() * 450));

  const has = (...words: string[]) => words.some((w) => q.includes(w));

  if (has("project", "built", "build", "made", "work on", "portfolio")) {
    return (
      "Here's what Utkarsh has built:\n\n" +
      projects.map((p) => `• ${p.name} (${p.date}) — ${p.role}`).join("\n") +
      "\n\nAsk about any of them by name for the details."
    );
  }

  const named = projects.find((p) => q.includes(p.name.toLowerCase()) || q.includes(p.slug.replace(/-/g, " ")));
  if (named) {
    return `${named.name} — ${named.role} (${named.date}).\n\n${named.bullets
      .map((b) => `• ${b}`)
      .join("\n")}\n\nStack: ${named.stack.join(", ")}.`;
  }

  if (has("skill", "stack", "tech", "language", "know", "tools", "framework")) {
    return skills.map((s) => `${s.group}: ${s.items.join(", ")}`).join("\n\n");
  }

  if (has("educat", "college", "university", "degree", "study", "graduat", "chitkara")) {
    const { school, degree, date } = profile.education;
    return `${degree}\n${school} — ${date}.`;
  }

  if (has("cert", "azure", "course")) {
    return certifications
      .map((c) => `• ${c.name} — ${c.issuer}${c.date ? ` (${c.date})` : ""}`)
      .join("\n");
  }

  if (has("achiev", "hackathon", "award")) {
    return achievements.map((a) => `${a.name}\n${a.detail}`).join("\n\n");
  }

  if (has("contact", "reach", "email", "hire", "linkedin", "connect", "available", "job", "intern")) {
    return `The quickest way is email: ${profile.email}\nLinkedIn: ${profile.linkedin}\n\nOr use the contact form at the bottom of this page.`;
  }

  if (has("where", "location", "based", "live", "from")) {
    return `Utkarsh is based in ${profile.location}.`;
  }

  if (has("who", "about", "yourself", "intro", "hello", "hi ", "hey")) {
    return profile.summary;
  }

  return (
    "I'm still in preview mode, so I can only answer a few topics right now: projects, skills, education, certifications, and contact details. Full AI answers are coming soon."
  );
}
