import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const smooth = (t: number) => t * t * (3 - 2 * t);

export function useHomeMotion() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const page = root.current;
    if (!page) return;

    let raf = 0;
    let answerMotion: { path: SVGPathElement; start: number } | null = null;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const travel = (now = performance.now()) => {
      raf = 0;
      const el = document.getElementById('traveller');
      const sections = [...page.querySelectorAll<HTMLElement>('[data-travel]')];
      const firstSection = sections[0];
      if (!el || !firstSection) return;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const y = window.scrollY;
      const visible = !reduced.matches && w > 900;
      const headerEl = page.querySelector<HTMLElement>('[data-home-header]');
      const header = headerEl ? headerEl.getBoundingClientRect().bottom : 66;
      const bounds = sections.map(s => s.getBoundingClientRect());
      const firstBound = bounds[0];
      if (!firstBound) return;

      const centerGap = (s: HTMLElement) => {
        const split = s.querySelector<HTMLElement>('[class*="ed-split"]');
        const cols = split?.children;
        const c0 = cols?.[0];
        const c1 = cols?.[1];
        if (!c0 || !c1) return w * 0.5;
        return (c0.getBoundingClientRect().right + c1.getBoundingClientRect().left) / 2;
      };

      const heroGap = centerGap(firstSection);
      const positions = [
        { at: 0, x: heroGap + 3, v: 0.53, r: 6, s: 0.73, o: 1 },
        { at: Math.max(120, firstBound.bottom + y - h * 0.4), x: w * 0.77, v: 0.73, r: 20, s: 0.68, o: 0.9 },
      ];

      const config: Array<[number, number, number, number]> = [
        [1, -22, 0.68, 1],
        [2, 14, 0.65, 1],
        [3, -16, 0.62, 0.8],
        [4, 13, 0.62, 0.65],
        [5, -23, 0.62, 1],
        [6, 10, 0.6, 0],
        [7, -22, 0.6, 0],
      ];

      for (const [i, r, scale, o] of config) {
        const sec = sections[i];
        const bnd = bounds[i];
        if (!sec || !bnd) continue;
        positions.push({
          at: Math.max(0, bnd.top + y - h * 0.3),
          x: i === 4 ? w * 0.96 : centerGap(sec),
          v: 0.69,
          r,
          s: scale,
          o,
        });
      }

      positions.sort((a, b) => a.at - b.at);
      let j = 0;
      while (j < positions.length - 2) {
        const next = positions[j + 1];
        if (!next || y <= next.at) break;
        j++;
      }
      const a = positions[j];
      const b = positions[j + 1];
      if (!a || !b) return;
      const t = smooth(clamp((y - a.at) / Math.max(1, b.at - a.at)));
      const mix = (k: 'x' | 'v' | 'r' | 's' | 'o') => a[k] + (b[k] - a[k]) * t;

      let pose = { x: mix('x'), y: h * mix('v'), r: mix('r'), s: mix('s'), o: mix('o') };

      const tip = (path: SVGPathElement, p: number) => {
        const pt = path.getPointAtLength(path.getTotalLength() * p);
        const m = path.getScreenCTM();
        return m ? new DOMPoint(pt.x, pt.y).matrixTransform(m) : null;
      };

      const blendTip = (path: SVGPathElement, p: number, weight: number, rotation: number, scale: number, opacity = 1) => {
        const pt = tip(path, p);
        if (!pt) return;
        const m = (u: number, v: number) => u + (v - u) * weight;
        pose = {
          x: m(pose.x, pt.x),
          y: m(pose.y, pt.y),
          r: m(pose.r, rotation),
          s: m(pose.s, scale),
          o: m(pose.o, opacity),
        };
      };

      const marks: Array<[string, number, number]> = [
        ['hero-ink', 105, 0.42],
        ['method-ink', 105, 0.39],
        ['quiz-ink', 102, 0.39],
        ['demo-radar', 23, 0.43],
        ['riasec-ink', 105, 0.39],
        ['careers-ink', 102, 0.39],
        ['roadmap-ink', 105, 0.39],
        ['road-line', 29, 0.55],
        ['advisor-ink', 105, 0.39],
        ['final-ink', 105, 0.4],
      ];

      for (const [id, rotation, scale] of marks) {
        const path = document.getElementById(id) as SVGPathElement | null;
        if (!path || path.dataset.interacted) continue;
        const r = path.getBoundingClientRect();
        const len = path.getTotalLength();

        if (id === 'hero-ink') {
          path.style.strokeDasharray = 'none';
          path.style.strokeDashoffset = '0';
          continue;
        }

        const start = Math.max(240, r.top + y - h * 0.72);
        const end = Math.min(document.documentElement.scrollHeight - h, start + h * 0.28);
        const p = visible ? clamp((y - start) / Math.max(1, end - start)) : 1;
        path.style.strokeDasharray = visible ? String(len) : 'none';
        path.style.strokeDashoffset = visible ? String(len * (1 - p)) : '0';
        if (visible && p > 0 && p < 1 && r.bottom > header) {
          const weight = smooth(clamp(Math.min(p, 1 - p) * 12));
          blendTip(path, p, weight, rotation, scale);
        }
      }

      if (answerMotion) {
        const p = clamp((now - answerMotion.start) / 700);
        if (visible && p < 1) {
          const r = answerMotion.path.getBoundingClientRect();
          if (r.top > header && r.bottom < h) {
            blendTip(answerMotion.path, p, smooth(clamp(Math.min(p, 1 - p) * 10)), 25, 0.43);
          }
          schedule();
        } else {
          answerMotion = null;
        }
      }

      const ew = el.offsetWidth;
      const eh = el.offsetHeight;
      const anchor = (eh * 347) / 350;
      const angle = (pose.r * Math.PI) / 180;
      const offsetX = Math.sin(angle) * anchor * pose.s;
      const offsetY = -Math.cos(angle) * anchor * pose.s;
      pose.x = clamp(pose.x, 20 + Math.max(0, -offsetX), w - 20 - Math.max(0, offsetX));
      pose.y = clamp(pose.y, header + 12 + Math.max(0, -offsetY), h - 15 - Math.max(0, offsetY));
      el.style.visibility = visible && pose.o > 0.01 ? 'visible' : 'hidden';
      el.style.opacity = String(pose.o);
      el.style.transform = `translate(${pose.x - ew / 2}px,${pose.y - anchor}px) rotate(${pose.r}deg) scale(${pose.s})`;
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(travel);
    };

    const onAnswerInk = (event: Event) => {
      const detail = (event as CustomEvent<{ path?: SVGPathElement }>).detail;
      if (detail?.path && !reduced.matches && window.innerWidth > 900) {
        answerMotion = { path: detail.path, start: performance.now() };
        schedule();
      }
    };

    const init = () => {
      answerMotion = null;
      travel();
    };

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('aihn:answer-ink', onAnswerInk);
    reduced.addEventListener?.('change', init);
    void document.fonts.ready.then(() => {
      ScrollTrigger.refresh();
      init();
    });
    init();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('aihn:answer-ink', onAnswerInk);
      reduced.removeEventListener?.('change', init);
    };
  }, []);

  return root;
}
