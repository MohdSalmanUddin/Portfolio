// Run-mode game state & level layout. Mutable on purpose: read every frame by the
// render loop, polled at ~10 Hz by the React HUD (no per-frame React renders).

export type GameEvent = { id: number; kind: 'core' | 'gold' | 'hit' | 'unlock' | 'done' | 'gate' | 'skill' | 'graze'; text: string };

const stored = () => {
  try { return Number(localStorage.getItem('sf-best') || 0); } catch { return 0; }
};

export const SKILLS = ['Odoo', 'Python', 'PostgreSQL', 'JavaScript', 'QWeb', 'REST APIs', 'Odoo.sh', 'CI/CD', 'AWS', 'OWL', 'ZATCA', 'Git', 'ETL', 'XLSX / PDF'];
export const MAX_SHIELD = 3;

export const game = {
  on: false,
  paused: false,
  done: false,
  failed: false,
  countdown: 0,
  boost: false,        // input: boost held
  boosting: false,     // effective: held && energy available
  lock: false,         // energy exhausted: must recharge before boosting again
  energy: 1,
  shield: MAX_SHIELD,
  invuln: 0,
  kx: 0, ky: 0, kActive: false,
  score: 0,
  streak: 0,
  collected: 0,
  hits: 0,
  gates: 0,
  perfects: 0,
  grazes: 0,
  skills: [] as string[],
  flash: 0,
  shake: 0,
  best: stored(),
  events: [] as GameEvent[],
  eid: 0,
  reset: 0,
};

if (import.meta.env.DEV) (window as unknown as { __game: typeof game }).__game = game; // dev-only handle for testing

/** Horizontal play-field scale: portrait screens see a narrower slice of the tunnel. */
export const xSpan = (aspect: number) => Math.min(1, Math.max(0.38, aspect / 1.6));

export const multiplier = () => Math.min(5, 1 + Math.floor(game.streak / 5));

export function pushEvent(kind: GameEvent['kind'], text: string) {
  game.events.push({ id: ++game.eid, kind, text });
  if (game.events.length > 12) game.events.shift();
}

export type Item = {
  x: number; y: number; z: number; taken: boolean; missed: boolean; t: number;
  gold?: boolean; trail?: number;
  ax?: 0 | 1; amp?: number; sp?: number; ph?: number; // moving hazards
};
export type Gate = { x: number; y: number; z: number; done: boolean; perfect: boolean; missed: boolean; t: number };

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CORES: Item[] = [];
export const HAZARDS: Item[] = [];
export const GATES: Gate[] = [];
export const TRAIL_LEN = 5;
export const TRAILS = 14;
{
  const r = rng(2060);
  // thread-the-needle rings: reward precise steering
  for (let i = 0; i < 8; i++) {
    GATES.push({ x: (r() - 0.5) * 4.4, y: (r() - 0.5) * 2.6, z: -16 - i * 11.5, done: false, perfect: false, missed: false, t: 0 });
  }
  // 14 trails of 5 cores along a snaking curve, so collecting is a flow, not a hunt. One gold core in every 4th trail.
  for (let i = 0; i < TRAILS; i++) {
    const ph = r() * 6.28, ph2 = r() * 6.28;
    for (let j = 0; j < TRAIL_LEN; j++) {
      const z = -10 - i * 6.6 - j * 1.5;
      CORES.push({
        x: Math.sin(z * 0.23 + ph) * 2.4 + (r() - 0.5) * 0.2,
        y: Math.cos(z * 0.31 + ph2) * 1.5 + (r() - 0.5) * 0.2,
        z, taken: false, missed: false, t: 0, trail: i, gold: i % 4 === 3 && j === 2,
      });
    }
  }
  // moving hazards: they sweep across the tunnel, faster the deeper you go
  let guard = 0;
  while (HAZARDS.length < 26 && guard++ < 800) {
    const z = -14 - r() * 88, x = (r() - 0.5) * 5.6, y = (r() - 0.5) * 3.4;
    const clear =
      CORES.every((c) => Math.abs(c.z - z) > 2.5 || Math.hypot(c.x - x, c.y - y) > 2.1) &&
      GATES.every((g) => Math.abs(g.z - z) > 2.6 || Math.hypot(g.x - x, g.y - y) > 3.2);
    if (clear) {
      const ax = r() < 0.6 ? 0 : 1;
      HAZARDS.push({ x, y, z, taken: false, missed: false, t: 0, ax, amp: 0.7 + r() * 0.9, sp: 0.6 + (-z / 100) * 1.3 + r() * 0.3, ph: r() * 6.28 });
    }
  }
}
export const TOTAL_CORES = CORES.length;
export const TOTAL_GATES = GATES.length;

const trailLeft: number[] = new Array(TRAILS).fill(TRAIL_LEN);
export const trailTaken = (i: number) => --trailLeft[i];

/** Hazard position at time t (they oscillate along one axis). */
export function hazPos(h: Item, t: number, out: { x: number; y: number }) {
  const o = Math.sin(t * h.sp! + h.ph!) * h.amp!;
  out.x = h.x + (h.ax === 0 ? o : 0);
  out.y = h.y + (h.ax === 1 ? o : 0);
}

export function resetGame() {
  for (const it of CORES) { it.taken = false; it.missed = false; it.t = 0; }
  for (const it of HAZARDS) { it.taken = false; it.missed = false; it.t = 0; }
  for (const g of GATES) { g.done = false; g.perfect = false; g.missed = false; g.t = 0; }
  trailLeft.fill(TRAIL_LEN);
  game.score = 0; game.streak = 0; game.collected = 0; game.hits = 0; game.gates = 0; game.perfects = 0; game.grazes = 0;
  game.skills = []; game.shield = MAX_SHIELD; game.energy = 1; game.invuln = 0; game.lock = false; game.boosting = false;
  game.flash = 0; game.shake = 0; game.done = false; game.failed = false; game.paused = false; game.boost = false;
  game.countdown = 3;
  game.events.length = 0; game.reset++;
}

export function rankFor(pct: number) {
  if (pct >= 0.9) return 'Principal Engineer';
  if (pct >= 0.7) return 'Staff Engineer';
  if (pct >= 0.45) return 'Senior Engineer';
  if (pct >= 0.2) return 'Engineer';
  return 'Junior — run it back';
}
