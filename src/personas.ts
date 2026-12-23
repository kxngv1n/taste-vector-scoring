import type { TasteVector } from "./types.ts";

/**
 * Taste vectors derived from the MTTI travel-type test (see the mtti-travel-type repo).
 * Three test axes, each -100..100: AR (packed ↔ relaxed), VC (explorer ↔ stable), LE (inquiry ↔ sensory). Picking the first pole adds 20 per item.
 * Coefficients follow the design document (Eachus, Plog). Values are clamped to 0..100.
 */
export function tasteFromAxes({ AR = 0, VC = 0, LE = 0 }: { AR?: number; VC?: number; LE?: number }): Required<TasteVector> {
  const clamp = (x: number) => Math.round(Math.max(0, Math.min(100, x)));
  return {
    photo: clamp(50 - LE * 0.35 - AR * 0.1),
    local: clamp(50 + VC * 0.45),
    nature: clamp(50 - AR * 0.25 + VC * 0.1),
    food: clamp(50 - LE * 0.3 + AR * 0.15),
    luxury: clamp(50 - VC * 0.4),
    activity: clamp(50 + AR * 0.4 + VC * 0.2),
  };
}

/** The eight test corners at |axis| = 60: A/R × V/C × L/E (the D/S axis does not affect taste). */
export const PERSONAS: Record<string, Required<TasteVector>> = Object.fromEntries(
  ["A", "R"].flatMap((ar) => ["V", "C"].flatMap((vc) => ["L", "E"].map((le) => {
    const code = ar + vc + le;
    return [code, tasteFromAxes({ AR: ar === "A" ? 60 : -60, VC: vc === "V" ? 60 : -60, LE: le === "L" ? 60 : -60 })];
  }))),
);
