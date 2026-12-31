import { useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei/web/Html.js';
import * as THREE from 'three';
import { profile, stats, skills, services, missions, projects } from './data';
import { NAV_Z, sceneState } from './state';

/**
 * A DOM panel living in 3D space. Real HTML (selectable, focusable, clickable),
 * positioned by the WebGL camera and faded by distance along the flight path.
 * drei's Html in `transform` mode maps 1 world unit to 40 CSS px at scale 1.
 */
function Station({
  z, x = 0, y = 0, rot = [0, 0, 0], world, px, pass = [1.5, 5], children,
}: {
  z: number; x?: number; y?: number; rot?: [number, number, number];
  world: number; px: number; pass?: [number, number]; children: React.ReactNode;
}) {
  const el = useRef<HTMLDivElement>(null);
  const last = useRef(-1);
  const [on, setOn] = useState(false);
  const narrow = useThree((st) => st.size.width <= 900);
  const scale = (world * 40) / px;
  useFrame(() => {
    const d = sceneState.camZ - z; // distance ahead of the camera
    // Mount the DOM panel only while it can matter (with hysteresis) — keeps the
    // per-frame CSS-3D matrix work proportional to what's on screen, not the whole page.
    if (!on && d > -0.5 && d < 22) setOn(true);
    else if (on && (d < -1.5 || d > 26)) setOn(false);
    const e = el.current;
    if (!e) return;
    // panels stay hidden while the hero headline owns the screen
    const gate = THREE.MathUtils.smoothstep(sceneState.scroll, 0.012, 0.05);
    // narrow screens show fewer panels at once (less clutter, easier to read)
    const o = (1 - (narrow ? THREE.MathUtils.smoothstep(d, 7, 12) : THREE.MathUtils.smoothstep(d, 12, 20))) * THREE.MathUtils.smoothstep(d, pass[0], pass[1]) * gate;
    if (Math.abs(o - last.current) < 0.004) return;
    last.current = o;
    e.style.opacity = o.toFixed(3);
    e.style.visibility = o < 0.01 ? 'hidden' : 'visible';
  });
  return (
    <group position={[x, y, z]} rotation={rot}>
      {on && (
        <Html transform scale={scale} zIndexRange={[10, 0]}>
          <div ref={el} className="st" style={{ width: px, opacity: 0, visibility: 'hidden' }}>
            {children}
          </div>
        </Html>
      )}
    </group>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

function Title({ kicker, children }: { kicker: string; children: React.ReactNode }) {
  return (
    <div className="st-title">
      <span className="mono">{kicker}</span>
      <h2>{children}</h2>
    </div>
  );
}

function CopyEmail() {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(profile.email);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          window.location.href = `mailto:${profile.email}`;
        }
      }}
    >
      {done ? 'Copied ✓' : 'Copy email'}
    </button>
  );
}

export default function Stations() {
  const { size } = useThree();
  const wide = size.width > 900;

  // Ring/helix placement: wide screens orbit the flight axis, narrow ones zig-zag.
  const orbit = (i: number, step: number, r: number) => {
    const a = i * step + 0.4;
    return wide
      ? { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.55 }
      : { x: i % 2 ? 0.28 : -0.28, y: i % 2 ? 1.35 : -1.15 };
  };

  return (
    <>
      {/* 01 — Profile */}
      <Station z={-12} x={wide ? 1.9 : 0} y={wide ? 0 : -0.6} pass={[2.5, 7]} world={wide ? 4.4 : 3.5} px={520}>
        <div className="glass">
          <span className="mono kicker"><i>01</i> Profile</span>
          <p className="lead">{profile.summary}</p>
          <div className="statgrid">
            {stats.map((s) => (
              <div key={s.label}><b>{s.value}{s.suffix}</b><span className="mono">{s.label}</span></div>
            ))}
          </div>
          <div className="pills">{skills.map((s) => <span key={s.name}>{s.name}</span>)}</div>
        </div>
      </Station>

      {/* 02 — Work */}
      <Station z={NAV_Z.work} y={wide ? 1.5 : 1.7} pass={[3, 8]} world={wide ? 6.4 : 4.4} px={760}>
        <Title kicker="02 — Selected work">Things I’ve <em>shipped.</em></Title>
      </Station>
      {projects.map((p, i) => {
        const { x, y } = orbit(i, 1.1, 3.3);
        return (
          <Station key={p.code} z={-27 - i * 3.4} x={x} y={y} rot={[y * 0.04, -x * 0.09, 0]} world={wide ? 2.7 : 2.9} px={360}>
            <div className="glass card">
              <span className="mono kicker"><i>{pad(i + 1)}</i> {p.tags[0]}</span>
              <h3>{p.name}</h3>
              <p>{p.text}</p>
              <div className="pills">{p.tags.map((t) => <span key={t}>{t}</span>)}</div>
            </div>
          </Station>
        );
      })}

      {/* 03 — Experience */}
      <Station z={NAV_Z.experience} y={wide ? 1.5 : 1.7} pass={[3, 8]} world={wide ? 6.4 : 4.4} px={760}>
        <Title kicker="03 — Experience">Where I’ve <em>worked.</em></Title>
      </Station>
      {missions.map((m, i) => (
        <Station
          key={m.id}
          z={-64 - i * 8}
          x={wide ? (i % 2 ? 2.7 : -2.7) : 0}
          y={wide ? (i % 2 ? 0.3 : -0.2) : 0}
          rot={[0, wide ? (i % 2 ? -0.16 : 0.16) : 0, 0]}
          world={wide ? 4.4 : 3.4}
          px={520}
        >
          <div className="glass">
            <span className="mono kicker">
              <i>{m.period}</i>
              {m.status === 'ACTIVE' && <b className="live-tag">● Current</b>}
            </span>
            <h3>{m.title}</h3>
            {m.url
              ? <a className="org" href={m.url} target="_blank" rel="noopener noreferrer">{m.org} ↗</a>
              : <span className="org">{m.org}</span>}
            <p>{m.text}</p>
          </div>
        </Station>
      ))}

      {/* 04 — Capabilities */}
      <Station z={NAV_Z.capabilities} y={wide ? 1.5 : 1.7} pass={[3, 8]} world={wide ? 7 : 4.4} px={840}>
        <Title kicker="04 — Capabilities">What I can <em>build</em> for you.</Title>
      </Station>
      {services.map((s, i) => {
        const { x, y } = orbit(i, 1.05, 3.0);
        return (
          <Station key={s.code} z={-92 - i * 1.6} x={x} y={y} rot={[y * 0.04, -x * 0.09, 0]} world={wide ? 2.5 : 2.8} px={340}>
            <div className="glass card">
              <span className="mono kicker"><i>{pad(i + 1)}</i> Capability</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          </Station>
        );
      })}

      {/* 05 — Contact */}
      <Station z={-113} world={wide ? 8.6 : 4.2} px={900}>
        <div className="st-contact">
          <span className="mono">05 — Contact</span>
          <h2>Let’s build<br />something <em>solid.</em></h2>
          <a className="mail" href={`mailto:${profile.email}`}>{profile.email}</a>
          <div className="row-btns">
            <button className="btn btn--solid" onClick={() => window.dispatchEvent(new CustomEvent('sf-contact'))}>Send a message →</button>
            <CopyEmail />
            <a className="btn" href={profile.resume} download>Résumé ↓</a>
          <a className="btn" href={profile.resumeAr} download lang="ar">السيرة الذاتية ↓</a>
          </div>
          <div className="links mono">
            {profile.links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">
                {l.label.charAt(0) + l.label.slice(1).toLowerCase()} ↗
              </a>
            ))}
          </div>
        </div>
      </Station>
    </>
  );
}
