import { useEffect, useRef, useState } from 'react';
import emailjs from 'emailjs-com';
import { HIRE_INTENT, QUERY_INTENT, emailOk, match } from './bot';

type Msg = { id: number; from: 'bot' | 'me'; text: string };
type Kind = 'hire' | 'query';
type Lead = { kind: Kind; step: 'name' | 'email' | 'message' | 'confirm'; name: string; email: string; message: string };

const START_CHIPS = ['Experience', 'Projects', 'Skills', 'Hire Salman', 'Raise a query'];
const COOLDOWN_KEY = 'sf-chat-sent';

let uid = 0;
const mk = (from: Msg['from'], text: string): Msg => ({ id: ++uid, from, text });

export default function Chat({ hidden }: { hidden?: boolean }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>(() => [
    mk('bot', 'Hi, I’m Salman’s automated assistant. I can tell you about his work, or help you hire him or send a question.'),
  ]);
  const [chips, setChips] = useState<string[]>(START_CHIPS);
  const [text, setText] = useState('');
  const [lead, setLead] = useState<Lead | null>(null);
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' }); }, [msgs, typing, chips]);
  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 80); }, [open]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);

  const say = (t: string, next: string[] = [], delay = 380) => {
    setTyping(true);
    setChips([]);
    const id = window.setTimeout(() => {
      setTyping(false);
      setMsgs((m) => [...m, mk('bot', t)]);
      setChips(next);
    }, delay);
    timers.current.push(id);
  };

  const startLead = (kind: Kind) => {
    const sent = Number(sessionStorage.getItem(COOLDOWN_KEY) || 0);
    if (Date.now() - sent < 60_000) {
      say('A message was just sent from this browser. Please give it a minute before sending another.', ['Experience', 'Projects']);
      return;
    }
    setLead({ kind, step: 'name', name: '', email: '', message: '' });
    say(kind === 'hire' ? 'Great, let’s get you connected. What’s your name?' : 'Sure, I’ll pass your question on. What’s your name?');
  };

  const send = async (l: Lead) => {
    setBusy(true);
    setChips([]);
    const params = {
      name: l.name,
      email: l.email,
      subject: l.kind === 'hire' ? 'Hiring enquiry (portfolio chat)' : 'Question (portfolio chat)',
      message: l.message,
      service: l.kind === 'hire' ? 'Hiring enquiry' : 'General query',
    };
    try {
      await emailjs.send(
        import.meta.env.VITE_EMAILJS_SERVICE_ID || '',
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '',
        params,
        import.meta.env.VITE_EMAILJS_USER_ID || ''
      );
      sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      setLead(null);
      say(`Sent! Thanks ${l.name.split(' ')[0]}, Salman will reply to ${l.email}.`, ['Experience', 'Projects']);
    } catch {
      setLead({ ...l, step: 'confirm' });
      say('Sorry, that didn’t go through. You can retry, or email directly.', ['Retry', 'Cancel']);
    } finally {
      setBusy(false);
    }
  };

  const handle = (raw: string) => {
    const input = raw.trim().slice(0, 600);
    if (!input || busy) return;
    setMsgs((m) => [...m, mk('me', input)]);
    setText('');

    if (/^(cancel|stop|never ?mind)$/i.test(input) && lead) {
      setLead(null);
      say('No problem, nothing was sent. What else can I help with?', START_CHIPS);
      return;
    }

    if (lead) {
      if (lead.step === 'name') {
        const next = { ...lead, name: input.slice(0, 80), step: 'email' as const };
        setLead(next);
        say(`Nice to meet you, ${next.name.split(' ')[0]}. What’s the best email to reach you on?`);
      } else if (lead.step === 'email') {
        if (!emailOk(input)) { say('That doesn’t look like a valid email. Try again, e.g. name@company.com'); return; }
        setLead({ ...lead, email: input.trim(), step: 'message' });
        say(lead.kind === 'hire' ? 'Briefly, what’s the role or project, and the timeline?' : 'What would you like to ask?');
      } else if (lead.step === 'message') {
        if (input.length < 10) { say('Could you add a little more detail? A sentence or two is plenty.'); return; }
        setLead({ ...lead, message: input, step: 'confirm' });
        say(`Ready to send:\n\nName: ${lead.name}\nEmail: ${lead.email}\n“${input}”\n\nThis goes to Salman by email. Send it?`, ['Send', 'Cancel']);
      } else if (/^(send|yes|y|retry|ok|confirm)$/i.test(input)) {
        void send(lead);
      } else {
        say('Tap Send to deliver the message, or Cancel to discard it.', ['Send', 'Cancel']);
      }
      return;
    }

    if (/^(hire salman|hire|hire me)$/i.test(input) || HIRE_INTENT.test(input)) { startLead('hire'); return; }
    if (/^raise a query$/i.test(input) || QUERY_INTENT.test(input)) { startLead('query'); return; }

    const { intent, client } = match(input);
    if (client) {
      say(`${client.name} — ${client.domain} (Odoo ${client.odoo})\n${client.text}`, ['Projects', 'Hire Salman']);
    } else if (/^payments?$/i.test(input)) {
      say('Payment work includes disbursement automation, vendor payment allocation to purchase orders and reconciliation on bill posting.', ['Projects', 'Hire Salman']);
    } else if (intent) {
      say(intent.answer(), intent.chips ?? ['Hire Salman', 'Raise a query']);
    } else {
      say('I don’t have a ready answer for that, but Salman does. Want to leave him a question?', ['Raise a query', 'Experience', 'Projects']);
    }
  };

  const leadRef = useRef(startLead);
  leadRef.current = startLead;
  useEffect(() => {
    const on = (e: Event) => { setOpen(true); const k = (e as CustomEvent<string>).detail; if (k === 'hire' || k === 'query') setTimeout(() => leadRef.current(k), 250); };
    window.addEventListener('sf-chat', on);
    return () => window.removeEventListener('sf-chat', on);
  }, []);

  if (hidden) return null;

  return (
    <>
      {!open && (
        <button className="chat-fab" onClick={() => setOpen(true)} aria-label="Open chat assistant">
          <span className="chat-fab__dot" />
          <span className="chat-fab__t">Ask / Hire</span>
        </button>
      )}
      {open && (
        <section className="chat" role="dialog" aria-label="Chat assistant">
          <header className="chat__head">
            <div>
              <b>Salman’s assistant</b>
              <span className="mono">AUTOMATED · NOT A LIVE PERSON</span>
            </div>
            <button className="chat__x" onClick={() => setOpen(false)} aria-label="Close chat">×</button>
          </header>
          <div className="chat__log" ref={logRef} role="log" aria-live="polite">
            {msgs.map((m) => <p key={m.id} className={`chat__m chat__m--${m.from}`}>{m.text}</p>)}
            {typing && <p className="chat__m chat__m--bot chat__typing" aria-label="Typing"><i /><i /><i /></p>}
          </div>
          {chips.length > 0 && (
            <div className="chat__chips">
              {chips.map((c) => <button key={c} onClick={() => handle(c)}>{c}</button>)}
            </div>
          )}
          <form className="chat__form" onSubmit={(e) => { e.preventDefault(); handle(text); }}>
            <input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={600}
              placeholder={lead ? (lead.step === 'email' ? 'you@company.com' : 'Type your answer…') : 'Ask about experience, projects…'}
              aria-label="Your message"
              type="text"
              inputMode={lead?.step === 'email' ? 'email' : 'text'}
              autoComplete={lead?.step === 'email' ? 'email' : lead?.step === 'name' ? 'name' : 'off'}
              enterKeyHint="send"
            />
            <button type="submit" disabled={busy || !text.trim()} aria-label="Send">↑</button>
          </form>
        </section>
      )}
    </>
  );
}
