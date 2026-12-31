import { lazy, Suspense, useEffect, useState } from 'react';
import { profile, stats, services, missions, projects, highlights, clientWork, certifications, education, languages, techStack, extras } from './data';
import { NAV_Z, TOTAL, sceneState } from './state';
import { prefersReducedMotion } from './hooks';
import { game, multiplier, rankFor, resetGame, SKILLS, MAX_SHIELD, TOTAL_CORES, type GameEvent } from './gamestate';
import { sfx } from './sfx';

const Scene = lazy(() => import('./Scene'));
const Chat = lazy(() => import('./Chat'));
const Certs = lazy(() => import('./Certs'));
const Contact = lazy(() => import('./Contact'));
const openContact = () => window.dispatchEvent(new CustomEvent('sf-contact'));
const openCerts = () => window.dispatchEvent(new Event('sf-certs'));

const NAV = [
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'contact', label: 'Contact' },
] as const;

/** Name of the region the camera is currently flying through. */
function regionAt(z: number) {
  if (z > -9) return 'Bridge';
  if (z > -19) return 'Profile';
  if (z > -54) return 'Work';
  if (z > -84) return 'Experience';
  if (z > -104) return 'Capabilities';
  return 'Contact';
}

function flyTo(id: (typeof NAV)[number]['id']) {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  window.scrollTo({ top: (Math.abs(NAV_Z[id]) / TOTAL) * max, behavior: 'smooth' });
}

/* ---------- Loader ---------- */
function Loader({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0);
  const [out, setOut] = useState(false);
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1500);
      setN(Math.round((1 - Math.pow(1 - p, 3)) * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setOut(true);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    if (!out) return;
    const t = setTimeout(onDone, 800);
    return () => clearTimeout(t);
  }, [out, onDone]);
  return (
    <div className={`loader ${out ? 'loader--out' : ''}`} role="status" aria-label="Loading">
      <span className="mono">Initialising spatial interface</span>
      <b>{String(n).padStart(3, '0')}</b>
      <button className="mono loader__skip" onClick={onDone}>Skip</button>
    </div>
  );
}

/* ---------- Hero overlay (screen-space) ---------- */
function Hero({ ready, p }: { ready: boolean; p: number }) {
  const o = Math.max(0, 1 - p * 16);
  return (
    <section className={`hero ${ready ? 'in' : ''}`} style={{ opacity: o, visibility: o < 0.02 ? 'hidden' : 'visible', transform: `translateY(${-p * 300}px)` }}>
      <div className="hero__top mono">
        <span><i className="live" /> Available — freelance &amp; full-time</span>
      </div>
      <h1>
        <span className="line"><span>I build the systems</span></span>
        <span className="line"><span>businesses <em>run on.</em></span></span>
      </h1>
      <div className="hero__foot">
        <p>
          {profile.name} — Senior Odoo developer and ERP consultant. Finance automation, custom modules and integrations.
          Riyadh, working worldwide.
        </p>
        <div className="hero__cta">
          <button className="btn btn--solid" onClick={openContact}>Start a project <span>→</span></button>
          <a className="btn" href={profile.resume} download>Résumé <span>↓</span></a>
          <a className="btn" href={profile.resumeAr} download lang="ar">السيرة الذاتية ↓</a>
          <button className="btn" onClick={openCerts}>Certificates <span>◇</span></button>
        </div>
      </div>
      <div className="hero__scroll mono" aria-hidden="true"><span>Scroll to fly</span><i /></div>
    </section>
  );
}

/* ---------- HUD ---------- */
function Hud({ p, playing, onQuick, onPlay }: { p: number; playing: boolean; onQuick: () => void; onPlay: () => void }) {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const z = p * TOTAL;
  const region = regionAt(-z);
  return (
    <>
      <div className="progress" aria-hidden="true"><i style={{ transform: `scaleX(${p})` }} /></div>
      <header className="hdr">
        <button className="hdr__brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to start">
          Salman<span>®</span>
        </button>
        <nav className="hdr__nav mono" aria-label="Primary">
          {NAV.map((n) => (
            <button key={n.id} className={region.toLowerCase() === n.id ? 'on' : ''} onClick={() => flyTo(n.id)}>{n.label}</button>
          ))}
        </nav>
        <div className="hdr__right">
          <button className="hdr__quick hdr__play mono" onClick={onPlay}>{playing ? 'Exit run' : '▶ Play'}</button>
          <button className="hdr__quick mono" onClick={onQuick}>Quick view</button>
          <span className="hdr__meta mono" aria-hidden="true">
            <span className="live" /> Riyadh {time.toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour12: false })}
          </span>
        </div>
      </header>
      <footer className="hud-b mono" aria-hidden="true">
        <span>{region}</span>
        <span>Depth {String(Math.round(z)).padStart(3, '0')} m</span>
      </footer>
    </>
  );
}

/* ---------- Run-mode HUD ---------- */
const snapshot = () => ({
  score: game.score, streak: game.streak, collected: game.collected, hits: game.hits, flash: game.flash,
  done: game.done, failed: game.failed, paused: game.paused, best: game.best, shield: game.shield, energy: game.energy,
  boosting: game.boosting, lock: game.lock, countdown: game.countdown, skills: game.skills.length, skillList: game.skills.slice(),
  gates: game.gates, perfects: game.perfects, grazes: game.grazes, region: regionAt(sceneState.camZ),
});

function GameHud({ onExit, onAgain, onHire }: { onExit: () => void; onAgain: () => void; onHire: () => void }) {
  const [snap, setSnap] = useState(snapshot);
  const [toasts, setToasts] = useState<GameEvent[]>([]);
  const [muted, setMuted] = useState(sfx.isMuted());
  useEffect(() => {
    const id = setInterval(() => {
      setSnap(snapshot());
      if (game.events.length) {
        const fresh = game.events.splice(0);
        setToasts((t) => [...t, ...fresh].slice(-4));
        fresh.forEach((e) => setTimeout(() => setToasts((t) => t.filter((x) => x.id !== e.id)), 2400));
      }
    }, 100);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'm' || e.key === 'M') { sfx.setMuted(!sfx.isMuted()); setMuted(sfx.isMuted()); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  const pct = snap.collected / TOTAL_CORES;
  const newBest = snap.done && snap.score >= snap.best && snap.score > 0;
  return (
    <>
      <div className="g-flash" style={{ opacity: snap.flash * 0.55 }} aria-hidden="true" />
      <div className={`g-reticle${snap.boosting ? ' is-boost' : ''}`} aria-hidden="true"><i /></div>
      <div className="g-hud mono" role="status" aria-live="polite">
        <div><b>{snap.score.toLocaleString()}</b><span>Score</span></div>
        <div><b>×{multiplier()}</b><span>Streak {snap.streak}</span></div>
        <div><b>{snap.skills}/{SKILLS.length}</b><span>Skills</span></div>
        <div><b>{snap.best.toLocaleString()}</b><span>Best</span></div>
      </div>
      <div className="g-bars mono" aria-hidden="true">
        <div className="g-shield" title="Shield">
          {Array.from({ length: MAX_SHIELD }, (_, i) => <i key={i} className={i < snap.shield ? 'on' : ''} />)}
        </div>
        <div className={`g-energy${snap.lock ? ' is-lock' : ''}${snap.boosting ? ' is-on' : ''}`}><i style={{ transform: `scaleX(${snap.energy})` }} /><span>{snap.lock ? 'RECHARGING' : 'BOOST'}</span></div>
        <button className="g-mute" onClick={() => { sfx.setMuted(!muted); setMuted(!muted); }} aria-label={muted ? 'Unmute sound' : 'Mute sound'}>{muted ? '🔇' : '🔊'}</button>
      </div>
      <ul className="g-toasts mono" aria-hidden="true">
        {toasts.map((t) => <li key={t.id} className={`g-${t.kind}`}>{t.text}</li>)}
      </ul>
      {snap.countdown > 0 && (
        <div className="g-count" aria-live="assertive">
          <b key={Math.ceil(snap.countdown)}>{Math.ceil(snap.countdown)}</b>
          <ul className="mono">
            <li><i className="c" /> Collect cyan cores — finish a trail to unlock a skill</li>
            <li><i className="h" /> Dodge red hazards — 3 shields, then it’s over</li>
            <li><i className="r" /> Thread the rings for bonus points</li>
            <li><i className="g" /> Gold cores restore a shield</li>
          </ul>
        </div>
      )}
      {snap.countdown <= 0 && !snap.done && (
        <div className="g-help mono" aria-hidden="true">
          {snap.paused ? 'Paused — P to resume' : <><span className="g-desk">Steer: mouse / arrows · Space boost (uses energy) · P pause · M mute · Esc exit</span><span className="g-touch">Drag to steer</span></>}
        </div>
      )}
      <button
        className="g-boost"
        onPointerDown={(e) => { e.preventDefault(); game.boost = true; }}
        onPointerUp={() => { game.boost = false; }}
        onPointerCancel={() => { game.boost = false; }}
        onPointerLeave={() => { game.boost = false; }}
        aria-label="Boost"
      >BOOST</button>
      {snap.done && (
        <div className="g-end" role="dialog" aria-label={snap.failed ? 'Run failed' : 'Run complete'}>
          <div className="glass-end">
            <span className="mono">{snap.failed ? `Signal lost in ${snap.region}` : 'Run complete'}</span>
            <h2>{snap.failed ? 'Run failed' : rankFor(pct)}</h2>
            {newBest && <p className="g-newbest mono">★ New best</p>}
            <div className="g-end__stats mono">
              <div><b>{snap.score.toLocaleString()}</b><span>Score</span></div>
              <div><b>{Math.round(pct * 100)}%</b><span>Cores</span></div>
              <div><b>{snap.perfects}/{snap.gates}</b><span>Perfect / rings</span></div>
              <div><b>{snap.grazes}</b><span>Close calls</span></div>
            </div>
            {snap.skillList.length > 0 && (
              <div className="g-skills">
                <span className="mono">Skills unlocked</span>
                <div>{snap.skillList.map((k) => <em key={k}>{k}</em>)}</div>
              </div>
            )}
            <div className="g-end__btns">
              <button className="btn btn--solid" onClick={onAgain}>{snap.failed ? 'Try again ↻' : 'Play again ↻'}</button>
              <button className="btn" onClick={onHire}>Hire me ↗</button>
              <a className="btn" href={profile.resume} download>Résumé ↓</a>
          <a className="btn" href={profile.resumeAr} download lang="ar">السيرة الذاتية ↓</a>
              <button className="btn" onClick={onExit}>Exit</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- Quick view: fast, accessible, recruiter-friendly ---------- */
function Plain({ onExit }: { onExit?: () => void }) {
  return (
    <main className="plain">
      <div className="plain__bar mono">
        <span>{profile.name}</span>
        {onExit && <button onClick={onExit}>Enter spatial view →</button>}
      </div>
      <header className="plain__head">
        <h1>I build the systems <em>businesses run on.</em></h1>
        <p>{profile.summary}</p>
        <div className="plain__cta">
          <button className="btn btn--solid" onClick={openContact}>Contact me</button>
          <a className="btn" href={profile.resume} download>Résumé ↓</a>
          <a className="btn" href={profile.resumeAr} download lang="ar">السيرة الذاتية ↓</a>
          <button className="btn" onClick={openCerts}>Certificates ◇</button>
          {profile.links.map((l) => <a key={l.label} className="btn" href={l.href} target="_blank" rel="noopener noreferrer">{l.label.charAt(0) + l.label.slice(1).toLowerCase()} ↗</a>)}
        </div>
      </header>
      <section className="plain__nums">
        {stats.map((s) => <div key={s.label}><b>{s.value}{s.suffix}</b><span className="mono">{s.label}</span></div>)}
      </section>
      <section>
        <h2 className="mono">Experience</h2>
        {missions.map((m) => (
          <article key={m.id} className="plain__row">
            <span className="mono">{m.period}</span>
            <div><h3>{m.title} — {m.url ? <a href={m.url} target="_blank" rel="noopener noreferrer">{m.org} ↗</a> : m.org}</h3><p>{m.text}</p><ul className="plain__ul">{(highlights[m.id] ?? []).map((h) => <li key={h}>{h}</li>)}</ul></div>
          </article>
        ))}
      </section>
      <section>
        <h2 className="mono">Selected work</h2>
        {projects.map((p, i) => (
          <article key={p.code} className="plain__row">
            <span className="mono">{String(i + 1).padStart(2, '0')}</span>
            <div><h3>{p.name}</h3><p>{p.text}</p><small className="mono">{p.tags.join(' · ')}</small></div>
          </article>
        ))}
      </section>
      <section>
        <h2 className="mono">Capabilities</h2>
        {services.map((s, i) => (
          <article key={s.code} className="plain__row">
            <span className="mono">{String(i + 1).padStart(2, '0')}</span>
            <div><h3>{s.title}</h3><p>{s.text}</p></div>
          </article>
        ))}
        <p className="plain__stack mono">{techStack.join(' · ')}</p>
      </section>
      <section>
        <h2 className="mono">Client ERP delivery</h2>
        {clientWork.map((c, i) => (
          <article key={c.name} className="plain__row">
            <span className="mono">{String(i + 1).padStart(2, '0')}</span>
            <div><h3>{c.name} <small className="mono">ODOO {c.odoo} · {c.domain}</small></h3><p>{c.text}</p></div>
          </article>
        ))}
      </section>
      <section>
        <h2 className="mono">Credentials</h2>
        {education.map((e) => (
          <article key={e.school} className="plain__row">
            <span className="mono">{e.years}</span>
            <div><h3>{e.degree}</h3><p>{e.school}</p></div>
          </article>
        ))}
        <p className="plain__stack mono">{certifications.join(' · ')}</p>
        <button className="btn" onClick={openCerts}>Open certificate view ◇</button>
        <p className="plain__stack mono">{languages.join(' · ')} — {extras.workAuth}</p>
      </section>
    </main>
  );
}

/* ---------- Root ---------- */
export default function SciFiApp() {
  const [ready, setReady] = useState(false);
  const [p, setP] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [quick, setQuick] = useState(() => new URLSearchParams(window.location.search).get('view') === 'plain');
  const [spatial] = useState(() => {
    if (prefersReducedMotion()) return false;
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!spatial) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const v = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        sceneState.scroll = v;
        setP(Math.round(v * 400) / 400); // quantised: avoids re-rendering React on every scroll pixel
      });
    };
    const onMove = (e: PointerEvent) => {
      sceneState.mx = (e.clientX / window.innerWidth - 0.5) * 2;
      sceneState.my = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('pointermove', onMove);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('pointermove', onMove);
    };
  }, [spatial]);

  const stopGame = () => { game.on = false; game.boost = false; setPlaying(false); };
  const startGame = () => { sfx.unlock(); resetGame(); game.on = true; window.scrollTo(0, 0); sceneState.scroll = 0; setPlaying(true); };

  // Run mode: autopilot flight + controls
  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now(), pos = window.scrollY, set = pos;
    const loop = (t: number) => {
      const raw = Math.min(0.25, (t - last) / 1000), dt = Math.min(0.05, raw); last = t;
      if (!game.paused && !game.done) {
        if (game.countdown > 0) {
          const before = Math.ceil(game.countdown);
          game.countdown = Math.max(0, game.countdown - raw); // real time, even on slow frames
          const after = Math.ceil(game.countdown);
          if (after !== before) sfx.play(after > 0 ? 'count' : 'go');
        } else {
          // boost spends energy; when empty it locks until partly recharged (no flicker)
          if (game.energy <= 0.02) game.lock = true;
          if (game.energy > 0.25) game.lock = false;
          const was = game.boosting;
          game.boosting = game.boost && !game.lock && game.energy > 0;
          if (game.boosting && !was) sfx.play('boost');
          game.energy = Math.min(1, Math.max(0, game.energy + dt * (game.boosting ? -0.32 : 0.07)));
          const max = document.documentElement.scrollHeight - window.innerHeight;
          if (Math.abs(window.scrollY - set) > 4) pos = window.scrollY; // user scrolled: stay in sync
          pos = Math.min(max, pos + dt * (2.4 + 0.9 * sceneState.scroll) * (game.boosting ? 2.1 : 1) * (max / TOTAL));
          set = Math.round(pos);
          window.scrollTo(0, set);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const keys = new Set<string>();
    const axis = () => {
      game.kx = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
      game.ky = (keys.has('ArrowUp') || keys.has('w') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('s') ? 1 : 0);
      game.kActive = game.kx !== 0 || game.ky !== 0 || game.kActive;
    };
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return stopGame();
      if ((e.key === 'r' || e.key === 'R') && game.done) return startGame();
      if (e.key === 'p' || e.key === 'P') { game.paused = !game.paused; return; }
      if (e.key === ' ') { e.preventDefault(); game.boost = true; return; }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd'].includes(e.key)) { e.preventDefault(); keys.add(e.key); axis(); }
    };
    const up = (e: KeyboardEvent) => { if (e.key === ' ') game.boost = false; keys.delete(e.key); axis(); };
    const pdown = (e: PointerEvent) => { if (e.pointerType !== 'touch' && !(e.target as HTMLElement).closest('button, a')) game.boost = true; };
    const vis = () => { if (document.hidden) game.paused = true; };
    document.addEventListener('visibilitychange', vis);
    const pup = () => { game.boost = false; };
    const pmove = () => { game.kActive = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('pointerdown', pdown);
    window.addEventListener('pointerup', pup);
    window.addEventListener('pointermove', pmove);
    document.body.style.touchAction = 'none';
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('pointerdown', pdown);
      window.removeEventListener('pointerup', pup);
      window.removeEventListener('pointermove', pmove);
      document.body.style.touchAction = '';
      game.kActive = false; game.kx = 0; game.ky = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  if (!spatial || quick) {
    return (
      <div className="sf">
        <Plain onExit={spatial ? () => { window.scrollTo(0, 0); setQuick(false); } : undefined} />
        <Suspense fallback={null}><Chat /><Certs /><Contact /></Suspense>
      </div>
    );
  }

  return (
    <div className="sf">
      {!ready && <Loader onDone={() => setReady(true)} />}
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
      <Hud p={p} playing={playing} onPlay={() => (playing ? stopGame() : startGame())} onQuick={() => { stopGame(); window.scrollTo(0, 0); setQuick(true); }} />
      {playing && <GameHud onExit={stopGame} onAgain={startGame} onHire={() => { stopGame(); window.dispatchEvent(new CustomEvent('sf-chat', { detail: 'hire' })); }} />}
      <Hero ready={ready} p={p} />
      {ready && <Suspense fallback={null}><Chat hidden={playing} /><Certs /><Contact /></Suspense>}
      <div className="spacer" aria-hidden="true" />
    </div>
  );
}
