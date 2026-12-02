import { getQualityProfile, subscribeQuality } from './adaptiveQuality';

interface SlotEntry {
  id: string;
  priority: number;
  evict: () => void;
}

const activeSlots = new Map<string, SlotEntry>();

function enforceBudget() {
  const max = getQualityProfile().maxWebGLContexts;
  while (activeSlots.size > max) {
    let lowest: SlotEntry | null = null;
    for (const entry of activeSlots.values()) {
      if (!lowest || entry.priority < lowest.priority) {
        lowest = entry;
      }
    }
    if (!lowest) break;
    activeSlots.delete(lowest.id);
    lowest.evict();
  }
}

if (typeof window !== 'undefined') {
  subscribeQuality(() => enforceBudget());
}

/**
 * Coordinates live WebGL contexts across the landing page so total simultaneous
 * contexts never exceed the tier cap (<= 2 high/medium, <= 1 low).
 */
export function acquireWebGLSlot(id: string, priority: number, evict: () => void): () => void {
  const max = getQualityProfile().maxWebGLContexts;

  if (!activeSlots.has(id) && activeSlots.size >= max) {
    // Evict lowest-priority active slot if our priority is >= theirs (or FIFO equal)
    let lowest: SlotEntry | null = null;
    for (const entry of activeSlots.values()) {
      if (!lowest || entry.priority < lowest.priority) {
        lowest = entry;
      }
    }
    if (lowest && priority >= lowest.priority) {
      activeSlots.delete(lowest.id);
      lowest.evict();
    } else if (lowest) {
      // Caller has lower priority than active slots; allow callers to know or stay poster
      return () => {};
    }
  }

  activeSlots.set(id, { id, priority, evict });
  enforceBudget();

  return () => {
    const existing = activeSlots.get(id);
    if (existing && existing.evict === evict) {
      activeSlots.delete(id);
    }
  };
}

export function canAcquireWebGLSlot(id: string, priority: number): boolean {
  if (activeSlots.has(id)) return true;
  const max = getQualityProfile().maxWebGLContexts;
  if (activeSlots.size < max) return true;
  for (const entry of activeSlots.values()) {
    if (priority >= entry.priority) return true;
  }
  return false;
}

export function releaseWebGLSlot(id: string) {
  activeSlots.delete(id);
}
