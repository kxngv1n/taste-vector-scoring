import { normName, scoreCandidate } from "./score.ts";
import type { Candidate, ScoreContext, TasteVector } from "./types.ts";

export const MIN_PER_CATEGORY = { 식사: 8, other: 3 } as const;

/**
 * Score a candidate pool and keep the top `max` for the LLM prompt.
 *
 * 1. Places the user removed are FILTERED, not penalised. A penalty only reorders; when the
 *    pool is smaller than `max` (long trips ask for 14 × days), nothing is cut and the removed
 *    place comes back.
 * 2. Category floors first (8 meals, 3 of every other category present), then the best of the
 *    rest by score, so a strong taste never empties a category the itinerary needs.
 * 3. Final order is by score.
 */
export function scoreAndSelect(candidates: Candidate[], taste?: TasteVector, max = 30, ctx: ScoreContext = {}): Candidate[] {
  const avoid = (ctx.signals?.avoidNames ?? []).map(normName).filter((n) => n.length >= 2);
  const pool = avoid.length ? candidates.filter((c) => !avoid.includes(normName(c.name))) : candidates;
  if (pool.length <= max && !taste) return pool;

  const scored = pool.map((c) => ({ c, s: scoreCandidate(c, taste, ctx) }));
  const byCat = new Map<string, Array<{ c: Candidate; s: number }>>();
  for (const x of scored) byCat.set(x.c.category, [...(byCat.get(x.c.category) ?? []), x]);
  for (const arr of byCat.values()) arr.sort((a, b) => b.s - a.s);

  const picked = new Map<Candidate, number>();
  for (const [cat, arr] of byCat) {
    const floor = cat === "식사" ? MIN_PER_CATEGORY.식사 : MIN_PER_CATEGORY.other;
    for (const x of arr.slice(0, floor)) picked.set(x.c, x.s);
  }
  for (const x of scored.filter((x) => !picked.has(x.c)).sort((a, b) => b.s - a.s)) {
    if (picked.size >= max) break;
    picked.set(x.c, x.s);
  }
  return [...picked.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

/** Pool size the engine asks for: 30 for a day trip, 14 per day for longer trips. */
export function poolSizeForDays(days: number): number {
  return days > 1 ? Math.max(30, 14 * days) : 30;
}
