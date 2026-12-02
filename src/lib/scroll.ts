'use client';

import Lenis from 'lenis';

type Tick = (time: number) => void;

const REVEAL_SELECTOR =
  '[data-reveal], [data-eyebrow-reveal], [data-word-heading], [data-stagger-row], .ring-group, .seam-wipe';

const subscribers = new Set<Tick>();
let lenis: Lenis | null = null;

/**
 * Forces every reveal target currently visible or already scrolled past to become visible.
 * Prevents fast scrolls or anchor jumps from stranding any heading/card at opacity 0.
 */
export function forceRevealInViewport(container?: ParentNode | null, extraBottom = 80) {
  if (typeof window === 'undefined') return;
  const scope = container ?? document;
  const thresholdBottom = window.innerHeight + extraBottom;
  scope.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => {
    if (el.classList.contains('is-in')) return;
    const rect = el.getBoundingClientRect();
    if (rect.top <= thresholdBottom) {
      el.classList.add('is-in');
    }
  });
}

export function startScroll(reducedMotion: boolean): () => void {
  if (!reducedMotion) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
  }

  let raf = 0;
  const loop = (time: number) => {
    lenis?.raf(time);
    subscribers.forEach((fn) => fn(time));
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  // Resize Lenis when dynamic 3D sections or accordions alter height
  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => {
      lenis?.resize();
    });
    const mainEl = document.querySelector('main') || document.body;
    if (mainEl) ro.observe(mainEl);
  }

  // Scroll-idle safety net (~150ms after scroll settles) + hashchange + resize
  let idleTimer = 0;
  const scheduleRevealSweep = () => {
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      forceRevealInViewport();
    }, 150);
  };

  const onHashChange = () => {
    if (window.location.hash) {
      scrollToHash(window.location.hash, true);
    }
  };

  const onResize = () => {
    lenis?.resize();
    forceRevealInViewport();
  };

  // Delegated anchor click handler for in-page # links so all jumps go through scrollToHash
  const onDocClick = (e: MouseEvent) => {
    const anchor = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href) return;
    if (href.startsWith('#') && href.length > 1) {
      e.preventDefault();
      scrollToHash(href);
    } else if (href.startsWith('/#') && window.location.pathname === '/') {
      e.preventDefault();
      scrollToHash(href.slice(1));
    }
  };

  window.addEventListener('scroll', scheduleRevealSweep, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('hashchange', onHashChange);
  document.addEventListener('click', onDocClick);

  // Handle initial hash if page landed directly on /#studio etc.
  if (window.location.hash) {
    requestAnimationFrame(() => scrollToHash(window.location.hash, true));
  }

  return () => {
    cancelAnimationFrame(raf);
    window.clearTimeout(idleTimer);
    window.removeEventListener('scroll', scheduleRevealSweep);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('hashchange', onHashChange);
    document.removeEventListener('click', onDocClick);
    ro?.disconnect();
    lenis?.destroy();
    lenis = null;
  };
}

export function onFrame(fn: Tick): () => void {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

export function getScrollSubscriberCount(): number {
  return subscribers.size;
}

/** Smooth-scrolls to an in-page hash like `#studio`, or to the top for `#top`. */
export function scrollToHash(hash: string, immediate = false) {
  if (!hash || hash === '#') return;
  lenis?.resize();

  const target = hash === '#top' ? 0 : document.querySelector<HTMLElement>(hash);
  if (target === null) return;

  if (typeof target !== 'number') {
    target.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => el.classList.add('is-in'));
  }

  requestAnimationFrame(() => {
    if (lenis) {
      lenis.resize();
      lenis.scrollTo(target, {
        immediate,
        duration: immediate ? 0 : 1.2,
        offset: typeof target === 'number' ? 0 : -80,
        onComplete: () => forceRevealInViewport(),
      });
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: immediate ? 'auto' : 'smooth' });
    } else {
      target.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth', block: 'start' });
    }
    forceRevealInViewport();
  });

  if (typeof window !== 'undefined' && hash !== '#top') {
    try {
      history.replaceState(null, '', hash);
    } catch {
      // Ignore history restrictions
    }
  } else if (typeof window !== 'undefined' && hash === '#top') {
    try {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch {}
  }
}
