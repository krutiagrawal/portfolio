'use client';

import { useState, type FormEvent } from 'react';

type Status = 'idle' | 'submitting' | 'success' | 'error';

const inputClasses =
  'w-full border border-rust/40 bg-beige/70 px-4 py-2.5 font-serif text-sm text-brown placeholder:text-brown/40 outline-none transition-colors duration-300 focus:border-rust focus:ring-1 focus:ring-rust/40 dark:bg-brown/50 dark:text-beige dark:placeholder:text-beige/40';

export function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  // Honeypot: hidden from people, irresistible to form-filling bots (see the API route).
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  // 503 = the server has no mail credentials; point the visitor at a working route instead of a dead end.
  const [offerEmail, setOfferEmail] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('submitting');
    setError(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message, website }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setOfferEmail(res.status === 503);
        setError(data.error ?? 'Something went wrong. Please try again.');
        setStatus('error');
        return;
      }

      setStatus('success');
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setError('Something went wrong. Please try again.');
      setStatus('error');
    }
  }

  if (status === 'success') {
    return (
      <div className="flex w-full flex-col items-start gap-2 text-left">
        <p className="font-display text-lg font-bold text-brown dark:text-beige">Message sent.</p>
        <p className="font-serif text-sm text-brown/70 dark:text-beige/70">
          Thanks for reaching out. I&rsquo;ll get back to you soon.
        </p>
        <button
          type="button"
          onClick={() => setStatus('idle')}
          className="mt-1 font-rajdhani text-xs uppercase tracking-[0.3em] text-rust transition-colors duration-300 hover:text-brown dark:hover:text-beige"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3 text-left">
      <div className="flex flex-col gap-1">
        <label htmlFor="contact-name" className="font-rajdhani text-xs font-semibold uppercase tracking-[0.3em] text-brown/70 dark:text-beige/70">
          Name
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClasses}
          placeholder="Your name"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="contact-email" className="font-rajdhani text-xs font-semibold uppercase tracking-[0.3em] text-brown/70 dark:text-beige/70">
          Email
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          maxLength={200}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClasses}
          placeholder="you@example.com"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="contact-message" className="font-rajdhani text-xs font-semibold uppercase tracking-[0.3em] text-brown/70 dark:text-beige/70">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          maxLength={5000}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={`${inputClasses} resize-none`}
          placeholder="What would you like to say?"
        />
      </div>

      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor="contact-website">Leave this empty</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {error && (
        <p className="font-serif text-sm text-rust">
          {error}
          {offerEmail && (
            <>
              {' '}
              <a href="mailto:krutia85@gmail.com" className="underline underline-offset-4">
                krutia85@gmail.com
              </a>
            </>
          )}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="mt-2 self-start border border-rust bg-rust/5 px-6 py-2 font-rajdhani text-xs font-semibold uppercase tracking-[0.3em] text-rust transition-colors duration-300 hover:bg-rust hover:text-beige disabled:cursor-not-allowed disabled:opacity-50"
      >
        {status === 'submitting' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
