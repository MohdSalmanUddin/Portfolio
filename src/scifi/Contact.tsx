import { useEffect, useRef, useState } from 'react';
import emailjs from 'emailjs-com';
import { profile, services } from './data';
import { emailOk } from './bot';

const SERVICES = [...services.map((s) => s.title), 'Other'];
const BUDGETS = ['Not sure yet', 'Under $1k', '$1k – $5k', '$5k – $15k', '$15k+', 'Full-time role'];
const COOLDOWN_KEY = 'sf-chat-sent'; // shared with the chat assistant: one outbound message per minute

type Errors = Partial<Record<'name' | 'email' | 'service' | 'other' | 'message', string>>;

export function ContactForm({ preset, onDone }: { preset?: string; onDone?: () => void }) {
  const [service, setService] = useState(preset && SERVICES.includes(preset) ? preset : '');
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const [sentTo, setSentTo] = useState('');
  const ref = useRef<HTMLFormElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const f = new FormData(ref.current!);
    if (String(f.get('company') || '')) return; // honeypot: bots fill hidden fields
    const name = String(f.get('name') || '').trim();
    const email = String(f.get('email') || '').trim();
    const other = String(f.get('other') || '').trim();
    const message = String(f.get('message') || '').trim();
    const budget = String(f.get('budget') || '');

    const er: Errors = {};
    if (name.length < 2) er.name = 'Please enter your name.';
    if (!emailOk(email)) er.email = 'Enter a valid email so I can reply.';
    if (!service) er.service = 'Choose what you need.';
    if (service === 'Other' && other.length < 3) er.other = 'Tell me briefly what it is.';
    if (message.length < 20) er.message = 'A couple of sentences helps (20+ characters).';
    setErrors(er);
    if (Object.keys(er).length) {
      (ref.current!.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus();
      return;
    }
    if (Date.now() - Number(sessionStorage.getItem(COOLDOWN_KEY) || 0) < 60_000) {
      setState('error'); setMsg('A message was just sent from this browser. Please wait a minute before sending another.');
      return;
    }

    setState('sending');
    try {
      await emailjs.send(
        import.meta.env.VITE_EMAILJS_SERVICE_ID || '',
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '',
        {
          name, email,
          subject: `Contact form — ${service === 'Other' ? other : service}`,
          message: `${message}\n\n— Budget: ${budget || 'not given'}`,
          service: service === 'Other' ? `Other: ${other}` : service,
        },
        import.meta.env.VITE_EMAILJS_USER_ID || ''
      );
      sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      setSentTo(email);
      setState('sent');
    } catch {
      setState('error');
      setMsg('Sorry, that did not go through.');
    }
  };

  if (state === 'sent') {
    return (
      <div className="cf__sent" role="status">
        <span className="cf__tick" aria-hidden="true">✓</span>
        <h3>Message sent</h3>
        <p>Thanks — I’ll reply to <b>{sentTo}</b>, usually within a day or two.</p>
        {onDone && <button className="btn btn--solid" onClick={onDone}>Close</button>}
      </div>
    );
  }

  const err = (k: keyof Errors) => errors[k] && <small className="cf__err" role="alert">{errors[k]}</small>;

  return (
    <form className="cf" ref={ref} onSubmit={submit} noValidate>
      <div className="cf__row">
        <label>Name *
          <input name="name" autoComplete="name" maxLength={80} aria-invalid={!!errors.name} />
          {err('name')}
        </label>
        <label>Email *
          <input name="email" type="text" inputMode="email" autoComplete="email" maxLength={120} aria-invalid={!!errors.email} />
          {err('email')}
        </label>
      </div>
      <div className="cf__row">
        <label>I need *
          <select value={service} onChange={(e) => setService(e.target.value)} aria-invalid={!!errors.service}>
            <option value="" disabled>Select a service…</option>
            {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {err('service')}
        </label>
        <label>Budget / type
          <select name="budget" defaultValue="">
            <option value="">Prefer not to say</option>
            {BUDGETS.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>
      </div>
      {service === 'Other' && (
        <label>What exactly? *
          <input name="other" maxLength={100} aria-invalid={!!errors.other} />
          {err('other')}
        </label>
      )}
      <label>Message *
        <textarea name="message" rows={5} maxLength={1500} placeholder="What are you building, and when do you need it?" aria-invalid={!!errors.message} />
        {err('message')}
      </label>
      <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="cf__hp" />
      <div className="cf__foot">
        <small>Sent to my inbox by email. Used only to reply, never shared.</small>
        <button className="btn btn--solid" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send message →'}</button>
      </div>
      {state === 'error' && (
        <p className="cf__fail" role="alert">
          {msg} You can email <a href={`mailto:${profile.email}`}>{profile.email}</a> directly.
        </p>
      )}
    </form>
  );
}

/** Modal version, opened anywhere with window.dispatchEvent(new CustomEvent('sf-contact', { detail: 'Odoo Development' })). */
export default function ContactModal() {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<string | undefined>();
  const [key, setKey] = useState(0);

  useEffect(() => {
    const on = (e: Event) => { setPreset((e as CustomEvent<string | undefined>).detail); setKey((k) => k + 1); setOpen(true); };
    window.addEventListener('sf-contact', on);
    return () => window.removeEventListener('sf-contact', on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    window.addEventListener('keydown', k, true);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k, true); document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;
  return (
    <div className="certs" role="dialog" aria-modal="true" aria-label="Contact form" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="certs__panel cf__panel">
        <header className="certs__head">
          <div>
            <span className="mono">CONTACT · OPEN FOR WORK</span>
            <h2>Let’s build something solid.</h2>
          </div>
          <div className="certs__hbtns"><button onClick={() => setOpen(false)} aria-label="Close contact form">×</button></div>
        </header>
        <div className="cf__scroll"><ContactForm key={key} preset={preset} onDone={() => setOpen(false)} /></div>
      </div>
    </div>
  );
}
