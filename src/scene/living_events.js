const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BAGS = ['#f0cf86', '#f2e5c7', '#dc8e6d', '#8fc5b5'];

/**
 * A small, time-addressable director for the quiet moments in the street.
 * It has no renderer dependency, which keeps pacing deterministic and testable.
 */
export function createLivingDirector(options = {}) {
  const seed = options.seed ?? 20261217;
  const firstStart = options.firstStart ?? 16;
  const interval = options.interval ?? 68;
  const jitter = options.jitter ?? 3;
  const lead = options.lead ?? 4;
  const duration = options.duration ?? 36;
  const afterglow = options.afterglowDuration ?? 5;
  let manual = null;
  let manualBlockedUntil = -Infinity;
  let manualSerial = 1000;

  const variantFor = (index) => {
    // The first visit is art-directed; later guests receive small, repeatable variations.
    const rnd = seededRandom(seed ^ Math.imul(index + 1, 0x9e3779b1));
    const pick = (list, offset = 0) => list[(Math.floor(rnd() * list.length) + offset) % list.length];
    return {
      bag: index === 0 ? BAGS[0] : pick(BAGS),
      side: index === 0 ? -0.07 : (rnd() - 0.5) * 0.42,
      detour: index === 0 ? 0 : (rnd() - 0.5) * 0.26,
      hasGust: index === 0 || rnd() > 0.22,
    };
  };

  const occurrenceFor = (index) => {
    const jitterAmount = index === 0 ? 0 : (seededRandom(seed + Math.imul(index, 7919))() * 2 - 1) * jitter;
    const start = firstStart + index * interval + jitterAmount;
    return {
      index,
      start,
      cueStart: start - lead,
      end: start + duration,
      afterEnd: start + duration + afterglow,
      variant: variantFor(index),
    };
  };

  const selectOccurrence = (t) => {
    // QA and accessibility triggers take priority for their complete lifecycle.
    if (manual && t >= manual.cueStart && t <= manual.afterEnd) return manual;
    const candidates = [];
    const approx = Math.floor((t - firstStart) / interval);
    for (let i = Math.max(0, approx - 2); i <= approx + 3; i++) {
      const occurrence = occurrenceFor(i);
      if (occurrence.start <= manualBlockedUntil) continue;
      if (t >= occurrence.cueStart && t <= occurrence.afterEnd) candidates.push(occurrence);
    }
    if (!candidates.length) return null;
    candidates.sort((a, b) => b.start - a.start);
    return candidates[0];
  };

  const snapshot = (time = 0) => {
    const occurrence = selectOccurrence(time);
    if (!occurrence) {
      return {
        phase: 'idle',
        eventIndex: -1,
        cue: 0,
        eventProgress: 0,
        door: 0,
        trafficHold: 0,
        interiorFocus: 0,
        gust: 0,
        afterglow: 0,
        variant: null,
      };
    }

    const { start, cueStart, end, afterEnd, index, variant } = occurrence;
    let phase = 'idle';
    let eventProgress = 0;
    let door = 0;
    let trafficHold = 0;
    let interiorFocus = 0;
    let gust = 0;
    let cue = 0;
    let afterglowAmount = 0;

    if (time < start) {
      phase = 'anticipation';
      cue = smoothstep(cueStart, start, time);
      gust = variant.hasGust ? smoothstep(cueStart, cueStart + 3, time) : cue * 0.3;
    } else if (time <= end) {
      phase = 'active';
      eventProgress = clamp((time - start) / duration, 0, 1);
      door = smoothstep(0.225, 0.285, eventProgress) * (1 - smoothstep(0.73, 0.78, eventProgress));
      const firstHold = smoothstep(0.035, 0.05, eventProgress) * (1 - smoothstep(0.15, 0.19, eventProgress));
      const secondHold = smoothstep(0.875, 0.895, eventProgress) * (1 - smoothstep(0.985, 0.999, eventProgress));
      trafficHold = Math.max(firstHold, secondHold);
      interiorFocus = smoothstep(0.285, 0.35, eventProgress) * (1 - smoothstep(0.7, 0.78, eventProgress));
      gust = variant.hasGust
        ? Math.max(0, 1 - smoothstep(start + 4, start + 11, time)) * smoothstep(cueStart, cueStart + 3, time)
        : cue * 0.3;
    } else {
      phase = 'afterglow';
      eventProgress = 1;
      afterglowAmount = 1 - smoothstep(end, afterEnd, time);
      gust = variant.hasGust ? afterglowAmount * 0.04 : 0;
    }

    return {
      phase,
      eventIndex: index,
      start,
      cue,
      eventProgress,
      door,
      trafficHold,
      interiorFocus,
      gust,
      afterglow: afterglowAmount,
      variant,
    };
  };

  const trigger = (at = 0, { delay = 0 } = {}) => {
    const index = manualSerial++;
    const start = at + delay;
    manual = {
      index,
      start,
      cueStart: Math.min(start, at + Math.min(delay, 2)),
      end: start + duration,
      afterEnd: start + duration + afterglow,
      variant: { ...variantFor(index), hasGust: true },
    };
    manualBlockedUntil = Math.max(manualBlockedUntil, manual.afterEnd);
    return { ...manual };
  };

  const nextStartAfter = (time = 0) => {
    const approx = Math.max(0, Math.floor((time - firstStart) / interval) - 1);
    for (let i = approx; i < approx + interval + 8; i++) {
      const occurrence = occurrenceFor(i);
      if (occurrence.start > time) return occurrence.start;
    }
    return firstStart;
  };

  return { snapshot, trigger, occurrenceFor, nextStartAfter };
}
