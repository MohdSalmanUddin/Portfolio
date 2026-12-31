import { useEffect, useState } from 'react';
import { certificates, profile } from './data';

type Found = { url: string; kind: 'image' | 'pdf' } | null;
const EXT = ['png', 'jpg', 'jpeg', 'webp', 'pdf'];
const cache = new Map<string, Found>();

/** Looks for /certificates/<slug>.<ext>. Dev/SPA servers answer 200 with HTML for misses, so check the content-type. */
async function findFile(slug: string): Promise<Found> {
  if (cache.has(slug)) return cache.get(slug)!;
  let found: Found = null;
  for (const ext of EXT) {
    try {
      const url = `/certificates/${slug}.${ext}`;
      const r = await fetch(url, { method: 'HEAD' });
      const ct = r.headers.get('content-type') || '';
      if (r.ok && (ct.startsWith('image/') || ct.includes('pdf'))) { found = { url, kind: ct.includes('pdf') ? 'pdf' : 'image' }; break; }
    } catch { /* offline: treat as missing */ }
  }
  cache.set(slug, found);
  return found;
}

export default function Certs() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState<number | null>(null);
  const [file, setFile] = useState<Found | undefined>(undefined);

  useEffect(() => {
    const on = () => { setOpen(true); setI(null); };
    window.addEventListener('sf-certs', on);
    return () => window.removeEventListener('sf-certs', on);
  }, []);

  useEffect(() => {
    if (i === null) return;
    setFile(undefined);
    let live = true;
    void findFile(certificates[i].slug).then((f) => { if (live) setFile(f); });
    return () => { live = false; };
  }, [i]);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); i !== null ? setI(null) : setOpen(false); }
      if (i !== null && e.key === 'ArrowRight') setI((i + 1) % certificates.length);
      if (i !== null && e.key === 'ArrowLeft') setI((i - 1 + certificates.length) % certificates.length);
    };
    window.addEventListener('keydown', k, true);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k, true); document.body.style.overflow = ''; };
  }, [open, i]);

  if (!open) return null;
  const c = i !== null ? certificates[i] : null;

  return (
    <div className="certs" role="dialog" aria-modal="true" aria-label="Certificates" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="certs__panel">
        <header className="certs__head">
          <div>
            <span className="mono">CREDENTIALS · {certificates.length}</span>
            <h2>{c ? c.name : 'Certificates'}</h2>
          </div>
          <div className="certs__hbtns">
            {c && <button onClick={() => setI(null)}>← All</button>}
            <button onClick={() => setOpen(false)} aria-label="Close certificates">×</button>
          </div>
        </header>

        {!c && (
          <ul className="certs__grid">
            {certificates.map((x, n) => (
              <li key={x.slug}>
                <button onClick={() => setI(n)}>
                  <span className="mono certs__field">{x.field}</span>
                  <b>{x.name}</b>
                  <span className="certs__issuer">{x.issuer ?? 'Listed on résumé'}</span>
                  <span className="certs__open mono">View ↗</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {c && (
          <div className="certs__view">
            <div className="certs__doc">
              {file === undefined && <p className="mono">Loading…</p>}
              {file?.kind === 'image' && <img src={file.url} alt={`${c.name} certificate`} />}
              {file?.kind === 'pdf' && <iframe src={file.url} title={`${c.name} certificate`} />}
              {file === null && (
                <div className="certs__none">
                  <span className="mono">CERTIFICATE FILE</span>
                  <p>The scan of this credential isn’t published on the site yet. It’s listed on the résumé and available on request.</p>
                  <a className="btn btn--solid" href={`mailto:${profile.email}?subject=${encodeURIComponent(`Certificate request — ${c.name}`)}`}>Request a copy ↗</a>
                </div>
              )}
            </div>
            <footer className="certs__nav mono">
              <button onClick={() => setI((i! - 1 + certificates.length) % certificates.length)}>← Prev</button>
              <span>{String(i! + 1).padStart(2, '0')} / {String(certificates.length).padStart(2, '0')}</span>
              <button onClick={() => setI((i! + 1) % certificates.length)}>Next →</button>
            </footer>
          </div>
        )}
      </div>
    </div>
  );
}
