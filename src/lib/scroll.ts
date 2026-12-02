'use client';

import Lenis from 'lenis';
import { recordPerformanceFrame } from './adaptiveQuality';

export interface ScrollFrame {
  scrollY: number;
  vh: number;
  maxScroll: number;
  velocity: number;
}

export interface ElementBounds {
  top: number;
  height: number;
}

type Tick = (time: number, frame: ScrollFrame) => void;

interface SubscriberEntry {
  fn: Tick;
  boundsEl?: HTMLElement | null;
  wasVisible: boolean;
}

const REVEAL_SELECTOR =
  '[data-reveal], [data-eyebrow-reveal], [data-word-heading], [data-stagger-row], .ring-group, .seam-wipe';

const subscribers = new Set<SubscriberEntry>();
const trackedBounds = new Set<HTMLElement>();
const boundsCache = new WeakMap<HTMLElement, ElementBounds>();

let lenis: Lenis | null = null;
let sharedResizeObserver: ResizeObserver | null = null;
let cachedVh = 900;
let cachedMaxScroll = 1;
let isScrollingFlag = false;

function measureElement(el: HTMLElement): ElementBounds {
  const rect = el.getBoundingClientRect();
  const bounds = {
    top: rect.top + window.scrollY,
    height: rect.height,
  };
  boundsCache.set(el, bounds);
  return bounds;
}

export function refreshAllCachedBounds() {
  if (typeof window === 'undefined') return;
  cachedVh = window.innerHeight || 900;
  cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - cachedVh);
  trackedBounds.forEach((el) => {
    if (!el.isConnected) {
      trackedBounds.delete(el);
      return;
    }
    measureElement(el);
  });
}

/**
 * Registers a DOM section so its top offset & height stay cached cleanly via
 * ResizeObserver / resize / fonts.ready instead of calling getBoundingClientRect() in rAF.
 */
export function registerBounds(el: HTMLElement | null): () => void {
  if (!el || typeof window === 'undefined') return () => {};
  trackedBounds.add(el);
  measureElement(el);
  sharedResizeObserver?.observe(el);
  return () => {
    trackedBounds.delete(el);
    sharedResizeObserver?.unobserve(el);
  };
}

export function getCachedBounds(el: HTMLElement): ElementBounds {
  return boundsCache.get(el) ?? measureElement(el);
}

export function getIsScrolling(): boolean {
  return isScrollingFlag;
}

/**
 * Forces every reveal target currently visible or already scrolled past to become visible.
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
    lenis = new Lenis({
      lerp: 0.14,
      smoothWheel: true,
      wheelMultiplier: 1,
      syncTouch: false,
    });
  }

  refreshAllCachedBounds();
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => refreshAllCachedBounds());
  }

  let resizeRaf = 0;
  if (typeof ResizeObserver !== 'undefined') {
    sharedResizeObserver = new ResizeObserver(() => {
      if (resizeRaf) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        refreshAllCachedBounds();
        lenis?.resize();
      });
    });
    const mainEl = document.querySelector('main') || document.body;
    if (mainEl) sharedResizeObserver.observe(mainEl);
    trackedBounds.forEach((el) => sharedResizeObserver?.observe(el));
  }

  let raf = 0;
  let prevTime = 0;
  let prevScrollY = window.scrollY;
  let scrollIdleResetTimer = 0;

  const loop = (time: number) => {
    lenis?.raf(time);

    const scrollY = window.scrollY;
    const dt = prevTime ? time - prevTime : 16.67;
    prevTime = time;
    const velocity = dt > 0 ? (scrollY - prevScrollY) / Math.max(1, dt) : 0;

    if (Math.abs(scrollY - prevScrollY) > 0.5) {
      isScrollingFlag = true;
      window.clearTimeout(scrollIdleResetTimer);
      scrollIdleResetTimer = window.setTimeout(() => {
        isScrollingFlag = false;
      }, 140);
      recordPerformanceFrame(dt);
    }
    prevScrollY = scrollY;

    const frame: ScrollFrame = {
      scrollY,
      vh: cachedVh,
      maxScroll: cachedMaxScroll,
      velocity,
    };

    subscribers.forEach((entry) => {
      if (entry.boundsEl) {
        const b = getCachedBounds(entry.boundsEl);
        const relTop = b.top - scrollY;
        const relBottom = relTop + b.height;
        // Skip subscriber work when section is strictly more than 1 viewport off-screen
        const nearScreen = relBottom >= -cachedVh && relTop <= cachedVh * 2;
        if (!nearScreen) {
          if (entry.wasVisible) {
            entry.wasVisible = false;
            entry.fn(time, frame); // One final settle call when leaving view
          }
          return;
        }
        entry.wasVisible = true;
      }
      entry.fn(time, frame);
    });

    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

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
    refreshAllCachedBounds();
    lenis?.resize();
    forceRevealInViewport();
  };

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

  if (window.location.hash) {
    requestAnimationFrame(() => scrollToHash(window.location.hash, true));
  }

  return () => {
    cancelAnimationFrame(raf);
    window.clearTimeout(idleTimer);
    window.clearTimeout(scrollIdleResetTimer);
    window.removeEventListener('scroll', scheduleRevealSweep);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('hashchange', onHashChange);
    document.removeEventListener('click', onDocClick);
    sharedResizeObserver?.disconnect();
    sharedResizeObserver = null;
    lenis?.destroy();
    lenis = null;
  };
}

export function onFrame(fn: Tick, boundsEl?: HTMLElement | null): () => void {
  const entry: SubscriberEntry = { fn, boundsEl, wasVisible: true };
  if (boundsEl) {
    registerBounds(boundsEl);
  }
  subscribers.add(entry);
  return () => {
    subscribers.delete(entry);
  };
}

export function getScrollSubscriberCount(): number {
  return subscribers.size;
}

/** Smooth-scrolls to an in-page hash like `#studio`, or to the top for `#top`. */
export function scrollToHash(hash: string, immediate = false) {
  if (!hash || hash === '#') return;
  refreshAllCachedBounds();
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
        duration: immediate ? 0 : 1,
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
    } catch {}
  } else if (typeof window !== 'undefined' && hash === '#top') {
    try {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch {}
  }
}
