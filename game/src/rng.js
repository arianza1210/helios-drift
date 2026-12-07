// A seeded random number generator, so ?shot=map&seed=1 draws the same starfield on every run.
// mulberry32 is small, fast and good enough for stars, dust and star colour.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A small wrapper with the few draws the map needs: floats, integers and a choice.
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    float: (min, max) => min + next() * (max - min),
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    pick: (items) => items[Math.floor(next() * items.length)],
    chance: (p) => next() < p,
  };
}

// The seed from the query string, defaulting to 1 so a bare page is still deterministic.
export function seedFromQuery(search) {
  const raw = new URLSearchParams(search).get('seed');
  const seed = Number.parseInt(raw ?? '1', 10);
  return Number.isFinite(seed) ? seed >>> 0 : 1;
}
