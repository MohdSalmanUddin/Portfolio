import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MeshDistortMaterial } from '@react-three/drei/core/MeshDistortMaterial.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { sceneState, TOTAL } from './state';
import Stations from './Stations';
import GameLayer from './GameLayer';
import { game, xSpan } from './gamestate';

type Quality = 'high' | 'low';

const sm = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

/** Spectral palette sampled along the flight path: ice → iris → rose → amber. */
const STOPS = ['#8fd3ff', '#a78bfa', '#ff7ab6', '#ffb86b', '#8fd3ff'].map((c) => new THREE.Color(c));
function pal(t: number, out = new THREE.Color()) {
  const f = THREE.MathUtils.clamp(t, 0, 0.9999) * (STOPS.length - 1);
  const i = Math.floor(f);
  return out.copy(STOPS[i]).lerp(STOPS[i + 1], f - i);
}

/* ---------------- Flight rig ---------------- */
function Rig() {
  useFrame((s, dt) => {
    const cam = s.camera;
    const k = 1 - Math.exp(-dt * 3.2);
    const target = -sceneState.scroll * TOTAL;
    const delta = (target - cam.position.z) * k;
    cam.position.z += delta;
    sceneState.vel += (Math.abs(delta) / Math.max(dt, 0.001) - sceneState.vel) * Math.min(1, dt * 4);
    const z = cam.position.z;
    sceneState.camZ = z;

    const play = game.on && !game.done;
    let px: number, py: number;
    if (play) {
      // run mode: the whole tunnel cross-section is steerable
      px = (game.kActive ? game.kx : sceneState.mx) * 3.4 * xSpan(s.size.width / s.size.height);
      py = (game.kActive ? game.ky : sceneState.my) * 2.1;
    } else {
      px = Math.sin(z * 0.045) * 0.9 + sceneState.mx * 0.55;
      py = Math.cos(z * 0.037) * 0.5 + sceneState.my * 0.35;
    }
    const m = Math.min(1, dt * (play ? 6 : 3));
    cam.position.x += (px - cam.position.x) * m;
    cam.position.y += (py - cam.position.y) * m;
    // hit shake (play mode only) and speed FOV-kick while boosting
    if (play && game.shake > 0) {
      cam.position.x += (Math.random() - 0.5) * 0.22 * game.shake;
      cam.position.y += (Math.random() - 0.5) * 0.22 * game.shake;
    }
    const cm = cam as THREE.PerspectiveCamera;
    const fov = 55 + (play && game.boosting ? 11 : 0);
    if (Math.abs(cm.fov - fov) > 0.05) { cm.fov += (fov - cm.fov) * Math.min(1, dt * 6); cm.updateProjectionMatrix(); }
    cam.lookAt(cam.position.x * 0.35, cam.position.y * 0.35, z - 10);
    cam.rotateZ(play ? THREE.MathUtils.clamp(-(px - cam.position.x) * 0.06, -0.3, 0.3) : -sceneState.mx * 0.04 + Math.sin(z * 0.03) * 0.025);
  });
  return null;
}

/* ---------------- Companion: liquid-glass entity ---------------- */
function Companion({ q }: { q: Quality }) {
  const group = useRef<THREE.Group>(null!);
  const core = useRef<THREE.Mesh>(null!);
  const ring = useRef<THREE.Mesh>(null!);
  const ring2 = useRef<THREE.Mesh>(null!);
  const { size } = useThree();

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const p = sceneState.scroll;
    const wide = size.width > 900;
    const camZ = sceneState.camZ;
    const hero = 1 - sm(p, 0.0, 0.05);
    const end = sm(p, 0.9, 0.975);

    // hero: right of the headline · mid-flight: small escort low-left · end: huge, behind the contact panel
    const mid = { x: wide ? -3.1 : -1.1, y: wide ? -1.7 : -2.4, z: camZ - 6, sc: 0.42 };
    const heroP = { x: wide ? 2.5 : 0, y: wide ? 0.1 : 1.3, z: camZ - 7.5, sc: wide ? 1.45 : 1.0 };
    const endP = { x: 0, y: 0, z: -126, sc: wide ? 3.3 : 2.2 };
    const a = { x: lerp(mid.x, heroP.x, hero), y: lerp(mid.y, heroP.y, hero), z: lerp(mid.z, heroP.z, hero), sc: lerp(mid.sc, heroP.sc, hero) };
    const g = group.current;
    const m = Math.min(1, dt * 2.6);
    g.position.x += (lerp(a.x, endP.x, end) + sceneState.mx * 0.25 - g.position.x) * m;
    g.position.y += (lerp(a.y, endP.y, end) + Math.sin(t * 0.8) * 0.12 + sceneState.my * 0.2 - g.position.y) * m;
    g.position.z += (lerp(a.z, endP.z, end) - g.position.z) * Math.min(1, dt * 5);
    const sc = lerp(a.sc, endP.sc, end) * (1 + Math.sin(t * 1.3) * 0.025);
    g.scale.setScalar(g.scale.x + (sc - g.scale.x) * m);
    g.rotation.y = t * 0.12;
    g.rotation.x = Math.sin(t * 0.3) * 0.2;

    core.current.scale.setScalar(0.34 + Math.sin(t * 2.1) * 0.03 + sceneState.vel * 0.004);
    ring.current.rotation.z = t * 0.5;
    ring2.current.rotation.x = Math.PI / 2.4 + t * 0.35;
    ring2.current.rotation.y = t * 0.2;
  });

  return (
    <group ref={group} position={[2.5, 0.1, -7.5]}>
      <mesh>
        <sphereGeometry args={[1, 96, 96]} />
        <MeshDistortMaterial
          color="#e6efff"
          transmission={q === 'high' ? 1 : 0}
          metalness={q === 'high' ? 0 : 0.6}
          thickness={1.6}
          roughness={q === 'high' ? 0.03 : 0.12}
          ior={1.32}
          dispersion={3.2}
          iridescence={1}
          iridescenceIOR={1.4}
          clearcoat={1}
          distort={0.42}
          speed={1.6}
          envMapIntensity={1}
        />
      </mesh>
      <mesh ref={core}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshBasicMaterial color={[2.6, 1.9, 4.2]} toneMapped={false} />
      </mesh>
      <mesh ref={ring}>
        <torusGeometry args={[1.55, 0.008, 8, 220, Math.PI * 1.55]} />
        <meshBasicMaterial color={[1.4, 2.4, 3.6]} toneMapped={false} />
      </mesh>
      <mesh ref={ring2}>
        <torusGeometry args={[1.95, 0.006, 8, 220, Math.PI * 1.2]} />
        <meshBasicMaterial color={[3.4, 1.4, 2.4]} toneMapped={false} />
      </mesh>
      <pointLight position={[3, 2.5, 3]} intensity={q === 'high' ? 70 : 22} color="#7fc8ff" />
      <pointLight position={[-3, -2, 2]} intensity={q === 'high' ? 55 : 16} color="#ff6fb5" />
      <pointLight position={[0, 0, 0]} intensity={q === 'high' ? 24 : 8} color="#b9a4ff" />
    </group>
  );
}

/* ---------------- Gates: broken luminous rings along the path ---------------- */
function Gates() {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const gates = useMemo(() => {
    const n = 28;
    return Array.from({ length: n }, (_, i) => {
      const c = pal(i / n).multiplyScalar(2.4);
      return {
        z: 6 - i * 4.7,
        r: 7 + (i % 3) * 1.1,
        arc: Math.PI * (1.1 + ((i * 37) % 10) / 14),
        speed: (i % 2 ? 1 : -1) * (0.08 + ((i * 13) % 7) * 0.02),
        color: c,
        phase: i * 0.7,
      };
    });
  }, []);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    gates.forEach((g, i) => {
      const m = refs.current[i];
      if (m) m.rotation.z = g.phase + t * g.speed;
    });
  });
  return (
    <>
      {gates.map((g, i) => (
        <mesh key={i} position={[0, 0, g.z]} ref={(m) => (refs.current[i] = m)}>
          <torusGeometry args={[g.r, 0.022, 5, 110, g.arc]} />
          <meshBasicMaterial color={g.color} toneMapped={false} transparent opacity={0.9} />
        </mesh>
      ))}
    </>
  );
}

/* ---------------- Dust + speed streaks ---------------- */
const FOG = `
varying float vFog;
`;
const DUST_V = /* glsl */ `
${FOG}
attribute float aRand;
uniform float uTime, uPixel;
void main(){
  vec3 p = position;
  p.x += sin(uTime * 0.15 + aRand * 40.0) * 0.25;
  p.y += cos(uTime * 0.12 + aRand * 31.0) * 0.25;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (1.0 + aRand * 2.2) * uPixel * (7.0 / -mv.z);
  vFog = smoothstep(75.0, 8.0, -mv.z) * (0.35 + 0.65 * aRand) * (0.7 + 0.3 * sin(uTime * 1.5 + aRand * 90.0));
}`;
const DUST_F = /* glsl */ `
${FOG}
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(vec3(0.72, 0.82, 1.0), smoothstep(0.5, 0.0, d) * vFog);
}`;
const STREAK_V = /* glsl */ `
${FOG}
attribute float aEnd;
uniform float uLen, uAlpha;
void main(){
  vec3 p = position; p.z += aEnd * uLen;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vFog = smoothstep(70.0, 6.0, -mv.z) * uAlpha * (1.0 - aEnd * 0.85);
}`;
const STREAK_F = /* glsl */ `
${FOG}
void main(){ gl_FragColor = vec4(0.7, 0.85, 1.0, vFog); }`;

function Particles({ q }: { q: Quality }) {
  const dust = useRef<THREE.ShaderMaterial>(null!);
  const streak = useRef<THREE.ShaderMaterial>(null!);
  const dpr = Math.min(window.devicePixelRatio, 2);

  const dustGeo = useMemo(() => {
    const N = q === 'high' ? 22000 : 8000;
    const pos = new Float32Array(N * 3);
    const rnd = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.2 + Math.pow(Math.random(), 0.7) * 15;
      pos.set([Math.cos(a) * r, Math.sin(a) * r, 12 - Math.random() * 145], i * 3);
      rnd[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));
    return g;
  }, [q]);

  const streakGeo = useMemo(() => {
    const N = q === 'high' ? 700 : 260;
    const pos = new Float32Array(N * 6);
    const end = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 2.2 + Math.random() * 11;
      const x = Math.cos(a) * r, y = Math.sin(a) * r, z = 10 - Math.random() * 140;
      pos.set([x, y, z, x, y, z], i * 6);
      end[i * 2] = 0;
      end[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    return g;
  }, [q]);

  const dustU = useMemo(() => ({ uTime: { value: 0 }, uPixel: { value: dpr } }), [dpr]);
  const streakU = useMemo(() => ({ uLen: { value: 0 }, uAlpha: { value: 0 } }), []);

  useFrame((s) => {
    dust.current.uniforms.uTime.value = s.clock.elapsedTime;
    const v = sceneState.vel;
    streak.current.uniforms.uLen.value = THREE.MathUtils.clamp(v * 0.2, 0, 6);
    streak.current.uniforms.uAlpha.value = sm(v, 0.6, 6) * 0.75;
  });

  return (
    <>
      <points geometry={dustGeo} frustumCulled={false}>
        <shaderMaterial ref={dust} vertexShader={DUST_V} fragmentShader={DUST_F} uniforms={dustU} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <lineSegments geometry={streakGeo} frustumCulled={false}>
        <shaderMaterial ref={streak} vertexShader={STREAK_V} fragmentShader={STREAK_F} uniforms={streakU} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </lineSegments>
    </>
  );
}

/* ---------------- Post-processing: bloom + chromatic aberration + grade ---------------- */
const FX = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVel: { value: 0 } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime, uVel; varying vec2 vUv;
    void main(){
      vec2 c = vUv - 0.5; float d = length(c);
      float ab = (0.0009 + clamp(uVel, 0.0, 8.0) * 0.00032) * (0.4 + d * 2.4);
      vec2 dir = normalize(c + 1e-5);
      vec3 col = vec3(
        texture2D(tDiffuse, vUv + dir * ab).r,
        texture2D(tDiffuse, vUv).g,
        texture2D(tDiffuse, vUv - dir * ab).b);
      col *= smoothstep(0.98, 0.22, d * 1.18);
      float n = fract(sin(dot(vUv * vec2(1920.0, 1080.0) + uTime, vec2(12.9898, 78.233))) * 43758.5453);
      col += (n - 0.5) * 0.02;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

function Effects({ q }: { q: Quality }) {
  const { gl, scene, camera, size } = useThree();
  const dpr = useThree((st) => st.viewport.dpr);
  const { composer, fx } = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(size.width, size.height, { type: THREE.HalfFloatType, samples: q === 'high' ? 4 : 0 });
    const composer = new EffectComposer(gl, target);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(size.width * (q === 'high' ? 0.6 : 0.4), size.height * (q === 'high' ? 0.6 : 0.4)), 0.9, 0.75, 0.22));
    const fx = new ShaderPass(FX);
    composer.addPass(fx);
    composer.addPass(new OutputPass());
    return { composer, fx };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, q]);

  useEffect(() => {
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [composer, gl, size, dpr]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame((s) => {
    fx.uniforms.uTime.value = s.clock.elapsedTime;
    fx.uniforms.uVel.value = sceneState.vel;
    gl.info.autoReset = false; // count draw calls across every post-processing pass
    gl.info.reset();
    composer.render();
  }, 1);
  return null;
}

/**
 * Performance governor:
 *  - adaptive resolution: steps render scale between 0.75x and the tier cap based on frame time
 *  - hard floor: drops to the low tier if frames are very slow
 *  - `?debug` prints fps / dpr / draw calls
 */
function Governor({ q, onSlow }: { q: Quality; onSlow: () => void }) {
  const setDpr = useThree((st) => st.setDpr);
  const gl = useThree((st) => st.gl);
  const cap = q === 'high' ? 1.5 : 1;
  const dpr = useRef(Math.min(cap, Math.max(1, window.devicePixelRatio)));
  const slow = useRef(0);
  const frames = useRef(0);
  const acc = useRef(0);
  const n = useRef(0);
  const debug = useRef<HTMLElement | null>(null);
  const debugOn = useMemo(() => new URLSearchParams(window.location.search).has('debug'), []);

  useFrame((_, dt) => {
    frames.current++;
    if (frames.current < 4) return; // ignore shader-compile hitches
    slow.current = dt > 0.12 ? slow.current + 1 : Math.max(0, slow.current - 1);
    if (slow.current >= 4) { onSlow(); return; }

    acc.current += dt; n.current++;
    if (n.current >= 45) {
      const avg = acc.current / n.current;
      if (avg > 0.026 && dpr.current > 0.75) { dpr.current = Math.max(0.75, dpr.current - 0.25); setDpr(dpr.current); }
      else if (avg < 0.0185 && dpr.current < cap) { dpr.current = Math.min(cap, dpr.current + 0.25); setDpr(dpr.current); }
      if (debugOn) {
        debug.current ??= document.getElementById('dbg');
        if (debug.current) debug.current.textContent = `${Math.round(1 / avg)} fps · dpr ${dpr.current.toFixed(2)} · ${q} · calls ${gl.info.render.calls} · tris ${gl.info.render.triangles}`;
      }
      acc.current = 0; n.current = 0;
    }
  });
  return null;
}

function initialQuality(): Quality {
  const url = new URLSearchParams(window.location.search).get('q');
  if (url === 'low' || url === 'high') return url;
  // phones & tablets: start on the light tier (the governor can't raise it later)
  if (window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 600) return 'low';
  const nav = navigator as Navigator & { deviceMemory?: number };
  if ((nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) || (nav.deviceMemory && nav.deviceMemory <= 4)) return 'low';
  return 'high';
}

export default function Scene() {
  const [q, setQ] = useState<Quality>(initialQuality);
  return (
    <div className="scene">
      <Canvas
        camera={{ position: [0, 0, 0], fov: 55, near: 0.1, far: 220 }}
        dpr={q === 'high' ? [1, 1.5] : [1, 1]}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        style={{ touchAction: 'pan-y' }}
      >
        <color attach="background" args={['#02030a']} />
        <ambientLight intensity={0.15} />
        <Rig />
        <Governor q={q} onSlow={() => setQ('low')} />
        <Particles q={q} />
        <Gates />
        <Companion q={q} />
        <GameLayer />
        <Stations />
        <Effects q={q} />
      </Canvas>
      <div id="dbg" className="dbg mono" />
    </div>
  );
}
