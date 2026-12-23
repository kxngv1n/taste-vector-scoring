import { axisAffinity } from "./affinity.ts";
import { AXES } from "./types.ts";
import type { Candidate, ScoreContext, TasteVector } from "./types.ts";

/** Rating bonus for places with enough reviews to trust: 3.5–5.0 stars → 0–0.5. */
export function qualityBonus(c: Candidate): number {
  const r = c.rating ?? 0;
  if (r <= 0 || (c.userRatingCount ?? 0) < 10) return 0;
  return Math.max(0, ((r - 3.5) / 1.5) * 0.5);
}

/** Ignore spacing, brackets and branch punctuation when matching place names. */
export function normName(s: string): string {
  return s.replace(/[\s()[\]·,\-|]/g, "").toLowerCase();
}

/**
 * Fit of one place to one traveller.
 *
 * score = Σ_axis (taste_axis / 100) × feature_axis
 *       + 0.25 × Korean-traveller popularity
 *       ± companion fit (family: +0.15 kid-friendly, −0.1 unsuitable or late-night)
 *       − 0.5 Korean restaurant abroad
 *       + 0.3 saved before
 *       + rating bonus
 *
 * feature_axis comes from labelled tags when present, otherwise from the type heuristic.
 * Places the user removed are not scored down here: selection filters them out (see select.ts).
 */
export function scoreCandidate(c: Candidate, taste?: TasteVector, ctx: ScoreContext = {}): number {
  let s = 0;
  if (taste) {
    const tagged = c.tags?.axes;
    const features = tagged ?? axisAffinity(c);
    for (const ax of AXES) s += ((taste[ax] ?? 0) / 100) * (features[ax] ?? 0);
  }
  if (typeof c.tags?.ko_pop === "number") s += c.tags.ko_pop * 0.25;
  if (ctx.companion?.includes("가족")) {
    if (c.tags?.kid_ok === true) s += 0.15;
    if (c.tags?.kid_ok === false || (c.tags?.axes?.night ?? 0) >= 0.8) s -= 0.1;
  }
  if (ctx.overseas && [c.primaryType, ...(c.types ?? [])].includes("korean_restaurant")) s -= 0.5;
  if (ctx.signals?.likeNames?.some((n) => normName(n) === normName(c.name))) s += 0.3;
  return s + qualityBonus(c);
}
