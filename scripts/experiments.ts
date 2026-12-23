// Run all experiments and write CSVs to results/: node scripts/experiments.ts
// The analysis and figures live in analysis/evaluation.ipynb (Python).
import { readFileSync, writeFileSync } from "node:fs";
import { scoreAndSelect, poolSizeForDays } from "../src/select.ts";
import { scoreCandidate, normName } from "../src/score.ts";
import { axisAffinity } from "../src/affinity.ts";
import { PERSONAS } from "../src/personas.ts";
import { AXES } from "../src/types.ts";
import type { Candidate, TasteVector } from "../src/types.ts";

const POOLS = 300;       // random candidate pools per city
const POOL_SIZE = 64;    // the engine collected ~64 candidates per trip
const TOP = 30;
const CITIES = ["tokyo", "seoul"];

let seed = 20261223;
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function sample<T>(xs: T[], n: number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}
const load = (c: string): Candidate[] => JSON.parse(readFileSync(new URL(`../data/${c}.json`, import.meta.url), "utf8"));
const csv = (file: string, header: string[], rows: Array<Array<string | number>>) =>
  writeFileSync(new URL(`../results/${file}`, import.meta.url), [header.join(","), ...rows.map((r) => r.join(","))].join("\n") + "\n");
const jaccard = (a: Set<string>, b: Set<string>) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i); };

/** Plain top-k by score, no category floors. */
function naiveTop(pool: Candidate[], taste: TasteVector | undefined, k: number): Candidate[] {
  return pool.map((c) => ({ c, s: scoreCandidate(c, taste) })).sort((a, b) => b.s - a.s).slice(0, k).map((x) => x.c);
}

const personaNames = Object.keys(PERSONAS);
const overlapRows: Array<Array<string | number>> = [];
const axisRows: Array<Array<string | number>> = [];
const coverageRows: Array<Array<string | number>> = [];
const avoidRows: Array<Array<string | number>> = [];
const sizeRows: Array<Array<string | number>> = [];

for (const city of CITIES) {
  const all = load(city);
  const overlap: Record<string, number> = {};
  for (let p = 0; p < POOLS; p++) {
    const pool = sample(all, POOL_SIZE);
    const picks = Object.fromEntries(personaNames.map((n) => [n, scoreAndSelect(pool, PERSONAS[n], TOP)]));
    picks["baseline"] = scoreAndSelect(pool, undefined, TOP).slice(0, TOP);
    const ids = Object.fromEntries(Object.entries(picks).map(([n, cs]) => [n, new Set(cs.map((c) => c.id))]));

    // E1. How different are the shortlists of different personas?
    const names = [...personaNames, "baseline"];
    for (const a of names) for (const b of names) overlap[`${a}|${b}`] = (overlap[`${a}|${b}`] ?? 0) + jaccard(ids[a], ids[b]) / POOLS;

    // E1b. Axis profile of what each persona gets (mean affinity of the shortlist).
    for (const n of personaNames) {
      const prof = AXES.map((ax) => picks[n].reduce((s, c) => s + axisAffinity(c)[ax], 0) / picks[n].length);
      axisRows.push([city, p, n, ...prof.map((v) => v.toFixed(4))]);
    }

    // E2. Category floors: does any category the pool can supply end up under its floor?
    const supply = new Map<string, number>();
    for (const c of pool) supply.set(c.category, (supply.get(c.category) ?? 0) + 1);
    for (const n of personaNames) {
      for (const [method, list] of [["balanced", picks[n]], ["naive", naiveTop(pool, PERSONAS[n], TOP)]] as const) {
        const got = new Map<string, number>();
        for (const c of list) got.set(c.category, (got.get(c.category) ?? 0) + 1);
        let short = 0;
        for (const [cat, have] of supply) {
          const floor = Math.min(have, cat === "식사" ? 8 : 3);
          if ((got.get(cat) ?? 0) < floor) short++;
        }
        coverageRows.push([city, p, n, method, short, got.get("식사") ?? 0]);
      }
    }

    // E4. Prompt size: candidates sent to the LLM as JSON, full pool vs shortlist.
    const bytes = (cs: Candidate[]) => Buffer.byteLength(JSON.stringify(cs.map((c) => ({ id: c.id, name: c.name, category: c.category, types: c.types }))));
    sizeRows.push([city, p, bytes(pool), bytes(picks[personaNames[0]])]);
  }
  for (const [k, v] of Object.entries(overlap)) { const [a, b] = k.split("|"); overlapRows.push([city, a, b, v.toFixed(4)]); }

  // E3. Removed places: score penalty (old) vs filter (new), by trip length.
  for (let days = 1; days <= 7; days++) {
    let penaltyBack = 0, filterBack = 0, total = 0;
    for (let p = 0; p < POOLS; p++) {
      const pool = sample(all, POOL_SIZE);
      const removed = sample(pool, 3).map((c) => c.name);
      const max = poolSizeForDays(days);
      const taste = PERSONAS[personaNames[p % personaNames.length]];
      // old behaviour: −1.2 on the score, no filtering
      const penalised = pool.map((c) => ({ c, s: scoreCandidate(c, taste) - (removed.some((r) => normName(r) === normName(c.name)) ? 1.2 : 0) }))
        .sort((a, b) => b.s - a.s).slice(0, max).map((x) => x.c.name);
      const filtered = scoreAndSelect(pool, taste, max, { signals: { avoidNames: removed } }).map((c) => c.name);
      penaltyBack += removed.filter((r) => penalised.includes(r)).length;
      filterBack += removed.filter((r) => filtered.includes(r)).length;
      total += removed.length;
    }
    avoidRows.push([city, days, poolSizeForDays(days), (penaltyBack / total).toFixed(4), (filterBack / total).toFixed(4)]);
  }
}

csv("persona_overlap.csv", ["city", "a", "b", "jaccard"], overlapRows);
csv("persona_axes.csv", ["city", "pool", "persona", ...AXES], axisRows);
csv("category_coverage.csv", ["city", "pool", "persona", "method", "categories_short", "meals"], coverageRows);
csv("removed_places.csv", ["city", "days", "shortlist_size", "penalty_return_rate", "filter_return_rate"], avoidRows);
csv("prompt_size.csv", ["city", "pool", "pool_bytes", "shortlist_bytes"], sizeRows);
console.log(`wrote results/*.csv (${CITIES.length} cities × ${POOLS} pools × ${personaNames.length} personas)`);
