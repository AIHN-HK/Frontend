import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Choreographs subtle, tactile motion inspired by Three Little Bags:
 * - Organic idle float on the 3 Hero handcrafted objects + gentle scroll parallax
 * - Smooth section entrance reveals
 * - Stroke-draw animation on the isometric compass line art
 */
export function useHomeMotion() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const page = root.current;
    if (!page) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      // Gentle continuous organic float for the 3 Hero handcrafted objects
      const objects = page.querySelectorAll<HTMLElement>('[data-hero-float]');
      objects.forEach((el, index) => {
        const dy = index === 0 ? -7 : index === 1 ? 6 : -6;
        const rot = index === 0 ? 1.8 : index === 1 ? -1.6 : 2.1;
        gsap.to(el, {
          y: `+=${dy}`,
          rotation: `+=${rot}`,
          duration: 3.4 + index * 0.55,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });

      // Subtle vertical scroll parallax on the hero objects
      page.querySelectorAll<HTMLElement>('[data-hero-parallax]').forEach((el) => {
        const depth = Number(el.dataset.heroParallax ?? '20');
        gsap.to(el, {
          yPercent: depth,
          ease: 'none',
          scrollTrigger: {
            trigger: page.querySelector('[data-hero-stage]'),
            start: 'top top',
            end: 'bottom top',
            scrub: 0.8,
          },
        });
      });

      // Reveal editorial blocks softly as the reader scrolls
      page.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 95%',
              once: true,
            },
          },
        );
      });

      // Polaroid stagger reveal
      const polaroids = page.querySelectorAll<HTMLElement>('[data-polaroid]');
      if (polaroids.length > 0) {
        gsap.fromTo(
          polaroids,
          { opacity: 0, y: 22, scale: 0.97 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.52,
            stagger: 0.06,
            ease: 'power2.out',
            clearProps: 'opacity,scale',
            scrollTrigger: {
              trigger: polaroids[0],
              start: 'top 92%',
              once: true,
            },
          },
        );
      }

      // Isometric line-art ink stroke draw
      const lineArt = page.querySelector<SVGSVGElement>('[data-line-art]');
      if (lineArt) {
        const paths = lineArt.querySelectorAll<SVGGeometryElement>('path, ellipse, circle');
        paths.forEach((p) => {
          if (typeof p.getTotalLength !== 'function') return;
          const len = p.getTotalLength();
          p.style.strokeDasharray = String(len);
          p.style.strokeDashoffset = String(len);
        });
        gsap.to(paths, {
          strokeDashoffset: 0,
          duration: 0.95,
          stagger: 0.04,
          ease: 'power2.inOut',
          clearProps: 'strokeDasharray,strokeDashoffset',
          scrollTrigger: {
            trigger: lineArt,
            start: 'top 92%',
            once: true,
          },
        });
      }
    }, page);

    return () => ctx.revert();
  }, []);

  return root;
}
