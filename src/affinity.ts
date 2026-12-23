import { AXES } from "./types.ts";
import type { Axis, Candidate } from "./types.ts";

/**
 * Place type → affinity per axis (0–1). Used when a place has no labelled features.
 * A place with several types takes the maximum per axis.
 */
export const TYPE_AXIS: Record<string, Partial<Record<Axis, number>>> = {
  restaurant: { food: 1.0 },
  cafe: { food: 0.8, photo: 0.3 },
  bakery: { food: 0.7 },
  bar: { food: 0.6, activity: 0.3 },
  food: { food: 0.8 },
  meal_takeaway: { food: 0.6 },
  park: { nature: 1.0, photo: 0.4 },
  national_park: { nature: 1.0, photo: 0.5, activity: 0.3 },
  beach: { nature: 0.9, photo: 0.6 },
  natural_feature: { nature: 0.9, photo: 0.5 },
  hiking_area: { nature: 0.9, activity: 0.5 },
  tourist_attraction: { photo: 0.7, activity: 0.3 },
  observation_deck: { photo: 1.0 },
  art_gallery: { photo: 0.6 },
  museum: { photo: 0.4 },
  historical_landmark: { photo: 0.6 },
  temple: { photo: 0.6, nature: 0.2 },
  shrine: { photo: 0.6 },
  church: { photo: 0.5 },
  amusement_park: { activity: 1.0 },
  aquarium: { activity: 0.8, photo: 0.3 },
  zoo: { activity: 0.8 },
  spa: { activity: 0.4 },
  shopping_mall: { activity: 0.3 },
  market: { local: 0.9, food: 0.4 },
  department_store: { luxury: 0.4 },
};

export function emptyAxes(): Record<Axis, number> {
  return { photo: 0, local: 0, nature: 0, food: 0, luxury: 0, activity: 0 };
}

/**
 * Heuristic axis profile of a place from its types, price level and review count.
 * - price "₩"…"₩₩₩₩" maps to luxury 0.25…1.0
 * - fewer than 500 reviews reads as local (known, not mass-market); 5,000+ reads as not local
 */
export function axisAffinity(c: Candidate): Record<Axis, number> {
  const aff = emptyAxes();
  const types = [c.primaryType, ...(c.types ?? [])].filter((t): t is string => !!t);
  for (const t of types) {
    const m = TYPE_AXIS[t];
    if (!m) continue;
    for (const ax of AXES) {
      const v = m[ax];
      if (v !== undefined && v > aff[ax]) aff[ax] = v;
    }
  }
  const price = c.priceLevel ? c.priceLevel.length / 4 : 0;
  if (price > aff.luxury) aff.luxury = price;
  const rc = c.userRatingCount ?? 0;
  if (rc > 0 && rc < 500) aff.local = Math.max(aff.local, 0.7);
  else if (rc >= 5000) aff.local = Math.max(aff.local, 0.1);
  return aff;
}
