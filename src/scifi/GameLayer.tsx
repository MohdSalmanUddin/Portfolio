import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CORES, HAZARDS, GATES, SKILLS, TOTAL_CORES, MAX_SHIELD, game, hazPos, multiplier, pushEvent, trailTaken, xSpan } from './gamestate';
import { sceneState } from './state';
import { sfx } from './sfx';

const REGIONS: [number, string][] = [
  [-19, 'Work — 8 shipped builds'],
  [-54, 'Experience — 3 roles, 5 years'],
  [-84, 'Capabilities — 6 service lines'],
  [-104, 'Contact — channel open'],
];
const hp = { x: 0, y: 0 };

function finish(failed: boolean) {
  game.done = true; game.failed = failed; game.boost = false; game.boosting = false;
  if (!failed) game.score += game.shield * 500; // shield bonus
  if (game.score > game.best) {
    game.best = game.score;
    try { localStorage.setItem('sf-best', String(game.best)); } catch { /* private mode */ }
  }
  pushEvent('done', failed ? 'Signal lost' : `Run complete — ${game.collected}/${TOTAL_CORES} cores`);
  sfx.play(failed ? 'fail' : 'win');
}

/** Cores, hazards and rings as three InstancedMeshes (3 draw calls total). */
export default function Game() {
  const cores = useRef<THREE.InstancedMesh>(null!);
  const haz = useRef<THREE.InstancedMesh>(null!);
  const rings = useRef<THREE.InstancedMesh>(null!);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const prevZ = useRef(0);
  const region = useRef(0);
  const lastReset = useRef(-1);
  const col = useMemo(() => new THREE.Color(), []);

  const paint = () => {
    CORES.forEach((c, i) => cores.current.setColorAt(i, c.gold ? col.setRGB(2.2, 1.6, 0.35) : col.setRGB(0.3, 1.25 + (i % 5) * 0.05, 1.8)));
    HAZARDS.forEach((_, i) => haz.current.setColorAt(i, col.setRGB(2.2, 0.4 + (i % 3) * 0.12, 0.25)));
    GATES.forEach((_, i) => rings.current.setColorAt(i, col.setRGB(0.2, 0.75, 1.3)));
    cores.current.instanceColor!.needsUpdate = true;
    haz.current.instanceColor!.needsUpdate = true;
    rings.current.instanceColor!.needsUpdate = true;
  };
  useEffect(paint, []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((s, dt) => {
    const on = game.on;
    cores.current.visible = haz.current.visible = rings.current.visible = on;
    if (!on) { prevZ.current = sceneState.camZ; return; }

    if (lastReset.current !== game.reset) {
      lastReset.current = game.reset;
      region.current = 0;
      prevZ.current = sceneState.camZ;
      paint();
    }

    const t = s.clock.elapsedTime;
    const z = sceneState.camZ;
    const pz = prevZ.current;
    prevZ.current = z;
    const xs = xSpan(s.size.width / s.size.height);
    const cx = s.camera.position.x, cy = s.camera.position.y;
    game.flash = Math.max(0, game.flash - dt * 2.4);
    game.shake = Math.max(0, game.shake - dt * 2.2);
    if (!game.paused) game.invuln = Math.max(0, game.invuln - dt);

    if (!game.done && !game.paused && game.countdown <= 0) {
      const crossed = (iz: number) => (iz - pz) * (iz - z) <= 0 && pz !== z;

      for (const c of CORES) {
        if (c.taken || c.missed) continue;
        if ((crossed(c.z) || Math.abs(c.z - z) < 0.4) && Math.hypot(c.x * xs - cx, c.y - cy) < 1.3) {
          c.taken = true; c.t = t;
          game.streak++; game.collected++;
          const pts = (c.gold ? 300 : 100) * multiplier() * (game.boosting ? 2 : 1);
          game.score += pts;
          game.energy = Math.min(1, game.energy + (c.gold ? 0.3 : 0.035));
          if (c.gold) {
            if (game.shield < MAX_SHIELD) { game.shield++; pushEvent('gold', `Shield restored  +${pts}`); }
            else { game.score += 500; pushEvent('gold', `Gold core  +${pts + 500}`); }
            sfx.play('gold');
          } else sfx.play('core', game.streak);
          if (trailTaken(c.trail!) === 0) {
            const name = SKILLS[c.trail!] ?? 'Skill';
            game.skills.push(name);
            game.score += 300;
            pushEvent('skill', `${name} unlocked  +300`);
            sfx.play('skill');
          }
        }
        if (!c.taken && c.z > z + 1.2) { c.missed = true; game.streak = 0; }
      }

      for (const g of GATES) {
        if (g.done || g.missed) continue;
        if (crossed(g.z) || Math.abs(g.z - z) < 0.4) {
          const d = Math.hypot(g.x * xs - cx, g.y - cy);
          if (d < 1.2) {
            g.done = true; g.t = t; g.perfect = d < 0.5;
            game.gates++; game.streak++;
            game.energy = Math.min(1, game.energy + 0.12);
            const pts = (g.perfect ? 500 : 250) * multiplier();
            game.score += pts;
            if (g.perfect) game.perfects++;
            pushEvent('gate', `${g.perfect ? 'PERFECT ring' : 'Ring'}  +${pts}`);
            sfx.play(g.perfect ? 'perfect' : 'gate');
            col.setRGB(g.perfect ? 2.2 : 0.4, g.perfect ? 1.7 : 2.0, g.perfect ? 0.4 : 0.9);
            rings.current.setColorAt(GATES.indexOf(g), col);
            rings.current.instanceColor!.needsUpdate = true;
          }
        }
        if (!g.done && g.z > z + 1.2) g.missed = true;
      }

      for (const h of HAZARDS) {
        if (h.taken) continue;
        if (crossed(h.z) || Math.abs(h.z - z) < 0.4) {
          hazPos(h, t, hp);
          const d = Math.hypot(hp.x * xs - cx, hp.y - cy);
          if (d < 1.0 && game.invuln <= 0) {
            h.taken = true; h.t = t;
            game.streak = 0; game.hits++; game.flash = 1; game.shake = 1; game.invuln = 1.2;
            game.shield--;
            game.score = Math.max(0, game.score - 150);
            pushEvent('hit', game.shield > 0 ? `Hull breach  −150 · ${game.shield} shield left` : 'Hull breach — shields down');
            sfx.play('hit');
            try { navigator.vibrate?.(60); } catch { /* unsupported */ }
            if (game.shield <= 0) { game.shield = 0; finish(true); }
          } else if (d >= 1.0 && d < 1.7 && !h.missed) {
            h.missed = true; game.grazes++;
            const pts = 50 * multiplier();
            game.score += pts;
            game.energy = Math.min(1, game.energy + 0.05);
            pushEvent('graze', `Close call  +${pts}`);
            sfx.play('graze');
          }
        }
      }

      while (region.current < REGIONS.length && z < REGIONS[region.current][0]) {
        pushEvent('unlock', REGIONS[region.current][1]);
        region.current++;
      }
      if (!game.done && z < -106.5) finish(false);
    }

    // matrices: only items near the camera are drawn at full scale
    for (let i = 0; i < CORES.length; i++) {
      const c = CORES[i];
      const near = c.z < z - 0.5 + (c.taken ? 3 : 0) && c.z > z - 55;
      const age = c.taken ? t - c.t : 0;
      const close = THREE.MathUtils.smoothstep(z - c.z, 0.6, 3.2); // shrink near the lens (no bloom blobs)
      const sc = !near || c.missed ? 0 : c.taken ? Math.max(0, 1 - age * 4) * (1 + age * 1.2) : (1 + Math.sin(t * 4 + i) * 0.08) * close;
      dummy.position.set(c.x * xs, c.y, c.z);
      dummy.rotation.set(t * 0.8 + i, t * 1.1, 0);
      dummy.scale.setScalar(0.26 * sc * (c.gold ? 1.5 : 1));
      dummy.updateMatrix();
      cores.current.setMatrixAt(i, dummy.matrix);
    }
    for (let i = 0; i < HAZARDS.length; i++) {
      const h = HAZARDS[i];
      const near = h.z < z + 4 && h.z > z - 55;
      const age = h.taken ? t - h.t : 0;
      const sc = !near ? 0 : h.taken ? Math.max(0, 1 - age * 3) * (1 + age * 4) : 1;
      hazPos(h, t, hp);
      dummy.position.set(hp.x * xs, hp.y, h.z);
      dummy.rotation.set(t * 1.3 + i, t * 0.9, t * 0.5);
      dummy.scale.setScalar(0.42 * sc);
      dummy.updateMatrix();
      haz.current.setMatrixAt(i, dummy.matrix);
    }
    for (let i = 0; i < GATES.length; i++) {
      const g = GATES[i];
      const near = g.z < z + 1 && g.z > z - 60;
      const age = g.done ? t - g.t : 0;
      const sc = !near || g.missed ? 0 : g.done ? Math.max(0, 1 - age * 2.5) * (1 + age * 1.6) : THREE.MathUtils.smoothstep(z - g.z, 0.3, 4) * 1.15;
      dummy.position.set(g.x * xs, g.y, g.z);
      dummy.rotation.set(0, 0, t * 0.4 + i);
      dummy.scale.setScalar(Math.max(0.0001, sc));
      dummy.updateMatrix();
      rings.current.setMatrixAt(i, dummy.matrix);
    }
    cores.current.instanceMatrix.needsUpdate = true;
    haz.current.instanceMatrix.needsUpdate = true;
    rings.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={cores} args={[undefined, undefined, CORES.length]} frustumCulled={false} visible={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={haz} args={[undefined, undefined, HAZARDS.length]} frustumCulled={false} visible={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial toneMapped={false} wireframe />
      </instancedMesh>
      <instancedMesh ref={rings} args={[undefined, undefined, GATES.length]} frustumCulled={false} visible={false}>
        <torusGeometry args={[1, 0.03, 6, 48]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </>
  );
}
