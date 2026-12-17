import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export const runtime = 'nodejs';

// Where enquiries land. Override with CONTACT_TO on the server; the sending
// Gmail account (GMAIL_USER) can be the same address.
const RECIPIENT = process.env.CONTACT_TO || 'krutiagrawal85@gmail.com';
const MAX_LENGTH = { name: 100, email: 200, message: 5000 };

// Per-visitor and overall caps. Every message sends an email AND buzzes a phone,
// so a bot hitting this endpoint would otherwise be a way to spam both. Kept in
// memory: the app runs as a single pm2 process, so that is enough.
const WINDOW_MS = 60 * 60 * 1000;
const PER_IP_LIMIT = 5;
const GLOBAL_LIMIT = 40;
const hits = new Map<string, number[]>();
let globalHits: number[] = [];

function rateLimited(ip: string): boolean {
  const now = Date.now();
  globalHits = globalHits.filter((t) => now - t < WINDOW_MS);
  const mine = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (mine.length >= PER_IP_LIMIT || globalHits.length >= GLOBAL_LIMIT) {
    hits.set(ip, mine);
    return true;
  }
  mine.push(now);
  globalHits.push(now);
  hits.set(ip, mine);
  if (hits.size > 5000) hits.clear(); // never let the map grow without bound
  return false;
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** A phone push through ntfy.sh, if NTFY_TOPIC is set. Best effort: it must never fail the request. */
async function notifyPhone(name: string) {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return;
  try {
    await fetch('https://ntfy.sh/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Only the name goes through ntfy's public server: the email address and the
      // message stay in the email itself. Tapping the push opens the inbox.
      body: JSON.stringify({
        topic,
        title: 'New portfolio message',
        message: `${name} sent you a message`,
        priority: 4,
        tags: ['envelope'],
        click: 'https://mail.google.com/mail/u/0/#inbox',
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    console.error('Contact form: phone notification failed.', err);
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const { name, email, message, website } = (body ?? {}) as Record<string, unknown>;

  // Honeypot: the form has a hidden "website" field no human fills in. Pretend it
  // worked so the bot gets nothing to learn from, and send nothing.
  if (typeof website === 'string' && website.trim() !== '') {
    return NextResponse.json({ ok: true });
  }

  if (typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string') {
    return NextResponse.json({ error: 'Name, email, and message are required.' }, { status: 400 });
  }

  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  const trimmedMessage = message.trim();

  if (!trimmedName || !trimmedEmail || !trimmedMessage) {
    return NextResponse.json({ error: 'Name, email, and message are required.' }, { status: 400 });
  }
  if (!isValidEmail(trimmedEmail)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (
    trimmedName.length > MAX_LENGTH.name ||
    trimmedEmail.length > MAX_LENGTH.email ||
    trimmedMessage.length > MAX_LENGTH.message
  ) {
    return NextResponse.json({ error: 'One of the fields is too long.' }, { status: 400 });
  }

  // nginx sets X-Forwarded-For; the first entry is the visitor.
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  if (rateLimited(ip)) {
    return NextResponse.json({ error: 'Too many messages just now. Please try again later.' }, { status: 429 });
  }

  const gmailUser = process.env.GMAIL_USER;
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

  if (!gmailUser || !gmailAppPassword) {
    console.error('Contact form: GMAIL_USER / GMAIL_APP_PASSWORD env vars are not set.');
    return NextResponse.json({ error: 'The contact form is not configured yet. Please email directly.' }, { status: 503 });
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: gmailUser, pass: gmailAppPassword },
  });

  // The visitor's name goes into the subject line, so strip anything that could add headers.
  const subjectName = trimmedName.replace(/[\r\n]+/g, ' ');

  try {
    await transporter.sendMail({
      from: `"Portfolio Contact Form" <${gmailUser}>`,
      to: RECIPIENT,
      // Hitting Reply in Gmail answers the visitor, not the sending account.
      replyTo: `"${subjectName.replace(/"/g, '')}" <${trimmedEmail}>`,
      subject: `Portfolio enquiry from ${subjectName}`,
      text: `From: ${trimmedName} <${trimmedEmail}>\n\n${trimmedMessage}`,
      html: `<p><strong>From:</strong> ${escapeHtml(trimmedName)} &lt;${escapeHtml(trimmedEmail)}&gt;</p><p>${escapeHtml(trimmedMessage).replace(/\n/g, '<br />')}</p>`,
    });
  } catch (err) {
    console.error('Contact form: failed to send email.', err);
    return NextResponse.json({ error: 'Could not send your message right now. Please try again later.' }, { status: 502 });
  }

  // After the email is safely sent, nudge the phone. Not awaited past its own timeout.
  await notifyPhone(subjectName.slice(0, 60));

  return NextResponse.json({ ok: true });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
