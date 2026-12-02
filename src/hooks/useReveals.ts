'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion } from './useReducedMotion';
import { forceRevealInViewport } from '@/lib/scroll';

/**
 * Watches `[data-reveal]` inside the container with threshold: 0 and marks
 * elements `.is-in`. Above/initial-fold elements are marked immediately before
 * enabling `html.motion-ok` so content never defaults to invisible.
 */
export function useReveals<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    if (reduced) {
      document.documentElement.classList.remove('motion-ok');
      root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => el.classList.add('is-in'));
      return;
    }

    // Mark everything currently above or inside the fold BEFORE enabling motion-ok
    forceRevealInViewport(root, -Math.round(window.innerHeight * 0.08));
    document.documentElement.classList.add('motion-ok');

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      },
      { threshold: 0, rootMargin: '0px 0px -8% 0px' },
    );

    const watch = () => {
      forceRevealInViewport(root, 40);
      root.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => io.observe(el));
    };
    watch();

    const mo = new MutationObserver(watch);
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, [reduced]);

  return ref;
}
