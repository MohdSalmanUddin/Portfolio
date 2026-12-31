import { useEffect, useRef, useState } from 'react';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Types `text` out one character at a time. */
export function useTypewriter(text: string, speed = 28, start = true) {
  const [out, setOut] = useState('');
  useEffect(() => {
    if (!start) return;
    if (prefersReducedMotion()) {
      setOut(text);
      return;
    }
    setOut('');
    let i = 0;
    const id = setInterval(() => {
      i++;
      setOut(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed, start]);
  return out;
}

/** Cycles through words: type, hold, delete, next. */
export function useRotatingWord(words: string[], hold = 1600) {
  const [idx, setIdx] = useState(0);
  const [txt, setTxt] = useState('');
  const [del, setDel] = useState(false);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setTxt(words[0]);
      return;
    }
    const word = words[idx];
    let t: ReturnType<typeof setTimeout>;
    if (!del && txt === word) t = setTimeout(() => setDel(true), hold);
    else if (del && txt === '') {
      setDel(false);
      setIdx((idx + 1) % words.length);
    } else t = setTimeout(() => setTxt(del ? word.slice(0, txt.length - 1) : word.slice(0, txt.length + 1)), del ? 35 : 75);
    return () => clearTimeout(t);
  }, [txt, del, idx, words, hold]);
  return txt;
}

/** True once the element has entered the viewport (one-shot). */
export function useInView<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}

/** Counts up to `to` once `run` becomes true. */
export function useCountUp(to: number, run: boolean, ms = 1400) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (prefersReducedMotion()) {
      setN(to);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, run, ms]);
  return n;
}
