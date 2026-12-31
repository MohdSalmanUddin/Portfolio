import { profile, missions, projects, services, clientWork, certifications, education, languages, techStack, extras, stats } from './data';

export type Intent = { id: string; keys: string[]; answer: () => string; chips?: string[] };

const list = (a: string[]) => a.map((x) => `• ${x}`).join('\n');

export const INTENTS: Intent[] = [
  {
    id: 'about',
    keys: ['who', 'about', 'yourself', 'introduce', 'salman', 'background', 'tell me'],
    answer: () =>
      `${profile.name} is a Senior Odoo Developer and ERP consultant based in Riyadh, with ${stats[0].value} years of experience. Specialities: finance automation, custom Odoo modules, integrations, migrations and Odoo.sh deployments.`,
    chips: ['Experience', 'Skills', 'Hire Salman'],
  },
  {
    id: 'experience',
    keys: ['experience', 'work history', 'worked', 'career', 'employer', 'company', 'companies', 'job', 'role', 'telenoc', 'years'],
    answer: () => missions.map((m) => `${m.period}\n${m.title} — ${m.org}`).join('\n\n') + '\n\nCurrently at TeleNoc Organization (Riyadh).',
    chips: ['Projects', 'Skills', 'Hire Salman'],
  },
  {
    id: 'skills',
    keys: ['skill', 'skills', 'tech', 'stack', 'technology', 'technologies', 'language', 'python', 'odoo', 'postgres', 'know', 'expertise'],
    answer: () => `Core stack:\n${techStack.join(' · ')}`,
    chips: ['Projects', 'Certifications', 'Services'],
  },
  {
    id: 'projects',
    keys: ['project', 'projects', 'portfolio', 'built', 'build', 'case', 'clients', 'client', 'work', 'delivered', 'aramco', 'majmaa'],
    answer: () =>
      `Selected builds:\n${list(projects.slice(0, 6).map((p) => p.name))}\n\nClient ERP work includes ${clientWork.slice(0, 6).map((c) => c.name).join(', ')} and ${clientWork.length - 6} more. Ask about one by name, for example "Aramco Stadium".`,
    chips: ['Aramco Stadium', 'Payments', 'Hire Salman'],
  },
  {
    id: 'services',
    keys: ['service', 'services', 'offer', 'freelance', 'help with', 'can you', 'do you do', 'consulting', 'migration', 'integration', 'accounting'],
    answer: () => `Services:\n${list(services.map((s) => `${s.title} — ${s.text}`))}`,
    chips: ['Pricing', 'Hire Salman', 'Raise a query'],
  },
  {
    id: 'certs',
    keys: ['certification', 'certifications', 'certified', 'certificate', 'course', 'aws', 'fortinet', 'huawei'],
    answer: () => { setTimeout(() => window.dispatchEvent(new Event('sf-certs')), 500); return `Certifications:\n${list(certifications)}\n\nOpening the certificate view…`; },
    chips: ['Education', 'Skills'],
  },
  {
    id: 'education',
    keys: ['education', 'degree', 'university', 'college', 'study', 'studied', 'master', 'bachelor', 'qualification'],
    answer: () => list(education.map((e) => `${e.degree} — ${e.school} (${e.years})`)),
    chips: ['Certifications', 'Experience'],
  },
  {
    id: 'languages',
    keys: ['speak', 'languages', 'english', 'arabic', 'urdu', 'hindi'],
    answer: () => `Spoken languages: ${languages.join(', ')}. Experienced in Arabic/English bilingual reports, invoices and localisation for KSA clients.`,
  },
  {
    id: 'location',
    keys: ['where', 'location', 'based', 'riyadh', 'remote', 'relocate', 'timezone', 'visa', 'iqama', 'authorization', 'authorisation', 'saudi'],
    answer: () => `Based in Riyadh, Saudi Arabia, open to remote work worldwide. Work authorisation: ${extras.workAuth}.`,
    chips: ['Availability', 'Hire Salman'],
  },
  {
    id: 'availability',
    keys: ['available', 'availability', 'notice', 'start', 'when', 'open to', 'looking'],
    answer: () => 'Open to freelance and full-time roles. Send your details and the timeline will be confirmed directly.',
    chips: ['Hire Salman', 'Raise a query'],
  },
  {
    id: 'pricing',
    keys: ['price', 'pricing', 'cost', 'rate', 'rates', 'budget', 'quote', 'charge', 'fee', 'salary', 'how much'],
    answer: () => 'Pricing depends on scope, so there is no fixed rate card. Share a short brief and a quote or rate discussion will follow by email.',
    chips: ['Hire Salman', 'Raise a query'],
  },
  {
    id: 'resume',
    keys: ['resume', 'cv', 'curriculum', 'download'],
    answer: () => 'The résumé is a PDF you can download from the buttons on this site (Résumé ↓).',
    chips: ['Experience', 'Contact'],
  },
  {
    id: 'contact',
    keys: ['contact', 'email', 'reach', 'linkedin', 'github', 'upwork', 'fiverr', 'social', 'link'],
    answer: () => `Email: ${profile.email}\nWeb: ${extras.site}\n${profile.links.map((l) => `${l.label}: ${l.href}`).join('\n')}`,
    chips: ['Hire Salman', 'Raise a query'],
  },
  {
    id: 'bot',
    keys: ['are you a bot', 'robot', 'human', 'ai', 'chatbot', 'real person'],
    answer: () => 'I am an automated assistant, not a live person and not a large language model: I answer from a fixed set of facts about Salman. For anything else, leave a message and he will reply personally.',
    chips: ['Raise a query', 'Hire Salman'],
  },
  {
    id: 'hello',
    keys: ['hi', 'hello', 'hey', 'salam', 'assalam', 'greetings', 'good morning', 'good evening'],
    answer: () => 'Hello! I can tell you about Salman’s experience, projects and skills, or help you hire him or send a question.',
    chips: ['Experience', 'Projects', 'Hire Salman', 'Raise a query'],
  },
  {
    id: 'thanks',
    keys: ['thanks', 'thank you', 'thx', 'great', 'awesome', 'cool'],
    answer: () => 'You are welcome! Anything else I can help with?',
    chips: ['Hire Salman', 'Raise a query'],
  },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Keyword scoring: whole-word hit = 2, phrase hit = 3. */
export function match(input: string): { intent?: Intent; client?: (typeof clientWork)[number] } {
  const q = ` ${norm(input)} `;
  if (!q.trim()) return {};
  const client = clientWork.find((c) => q.includes(` ${norm(c.name)} `) || (c.name.split(' ')[0].length > 3 && q.includes(` ${norm(c.name.split(' ')[0])} `)));
  if (client) return { client };
  let best: Intent | undefined;
  let top = 0;
  for (const it of INTENTS) {
    let score = 0;
    for (const k of it.keys) {
      if (q.includes(` ${k} `)) score += k.includes(' ') ? 3 : 2;
    }
    if (score > top) { top = score; best = it; }
  }
  return best ? { intent: best } : {};
}

export const HIRE_INTENT = /\b(hire|hiring|recruit|job offer|opportunity|engage|work with you|work together|project for you|need a developer)\b/i;
export const QUERY_INTENT = /\b(query|question|ask|message|contact form|raise|leave a message|support|enquiry|inquiry)\b/i;
export const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
