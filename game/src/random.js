// Fern Hollow — seeded randomness.
// Screenshot scenes and any decorative scatter must look identical on
// every load, so the game never calls Math.random directly. A tiny
// mulberry32 generator gives us repeatable streams from a seed number.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Convenience helpers built on a generator function.
export function rngRange(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function rngInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function rngPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
