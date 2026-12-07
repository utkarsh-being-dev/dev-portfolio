import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import fs from "fs/promises";
import path from "path";

const YOUR_EMAIL = process.env.CONTACT_TO_EMAIL || "sharmautkarsh.main@gmail.com";
const FROM_EMAIL = process.env.CONTACT_FROM_EMAIL || "onboarding@resend.dev";

// Simple local JSON store as a fallback/log of every submission.
// Swap this for Postgres/Mongo later if you want a real database.
const STORE_PATH = path.join(process.cwd(), "data", "messages.json");

async function saveMessage(entry: Record<string, unknown>) {
  try {
    await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
    let existing: unknown[] = [];
    try {
      const raw = await fs.readFile(STORE_PATH, "utf-8");
      existing = JSON.parse(raw);
    } catch {
      existing = [];
    }
    existing.push(entry);
    await fs.writeFile(STORE_PATH, JSON.stringify(existing, null, 2));
  } catch (err) {
    // Non-fatal: don't block the email send if disk write fails
    // (e.g. on a read-only serverless filesystem like Vercel).
    console.error("Failed to save message locally:", err);
  }
}

// this route uses node:fs and the Resend SDK, so keep it on the Node runtime
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, message } = body ?? {};

    // honeypot: real visitors never fill a field they can't see (the form can add `website`)
    if (body?.website) return NextResponse.json({ ok: true });

    if (typeof name !== "string" || typeof email !== "string" || typeof message !== "string" || !name || !email || !message) {
      return NextResponse.json({ error: "All fields are required." }, { status: 400 });
    }
    if (name.length > 120 || email.length > 200 || message.length > 5000) {
      return NextResponse.json({ error: "That message is too long." }, { status: 400 });
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    // On Vercel the filesystem is read-only, so without an email provider a "successful"
    // submission would vanish. Fail loudly instead and point people at the direct address.
    if (!process.env.RESEND_API_KEY && process.env.VERCEL) {
      console.error("RESEND_API_KEY is not set on Vercel — contact submissions cannot be delivered.");
      return NextResponse.json(
        { error: `The contact form isn't available right now. Please email ${YOUR_EMAIL} directly.` },
        { status: 503 }
      );
    }

    const entry = { name, email, message, receivedAt: new Date().toISOString() };
    await saveMessage(entry);

    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const { error } = await resend.emails.send({   // CHANGE 1: added "const { error } ="
        from: `Portfolio Contact <${FROM_EMAIL}>`,
        to: YOUR_EMAIL,
        reply_to: email,
        subject: `New portfolio message from ${name}`,
        text: `From: ${name} <${email}>\n\n${message}`,
      });
      if (error) throw new Error(error.message);      // CHANGE 2: new line
    } else {
      console.warn("RESEND_API_KEY not set — email not sent, message saved locally only.");
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Contact form error:", err);
    return NextResponse.json({ error: "Failed to send message. Please try again." }, { status: 500 });
  }
}
