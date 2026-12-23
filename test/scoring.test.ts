import { test } from "node:test";
import assert from "node:assert/strict";
import { axisAffinity } from "../src/affinity.ts";
import { scoreCandidate, qualityBonus } from "../src/score.ts";
import { scoreAndSelect, poolSizeForDays } from "../src/select.ts";
import { tasteFromAxes, PERSONAS } from "../src/personas.ts";
import { tasteHints } from "../src/hints.ts";
import type { Candidate } from "../src/types.ts";

const place = (id: string, category: string, types: string[], extra: Partial<Candidate> = {}): Candidate => ({ id, name: id, category, types, ...extra });

test("type heuristic takes the max per axis across types", () => {
  const a = axisAffinity(place("x", "관광", ["park", "observation_deck"]));
  assert.equal(a.nature, 1);
  assert.equal(a.photo, 1);
});

test("price level maps to luxury, review count to local", () => {
  assert.equal(axisAffinity(place("x", "식사", ["restaurant"], { priceLevel: "₩₩₩" })).luxury, 0.75);
  assert.equal(axisAffinity(place("x", "식사", ["restaurant"], { userRatingCount: 120 })).local, 0.7);
  assert.equal(axisAffinity(place("x", "식사", ["restaurant"], { userRatingCount: 9000 })).local, 0.1);
});

test("labelled tag axes replace the type heuristic", () => {
  const c = place("x", "관광", ["museum"], { tags: { axes: { nature: 1 } } });
  assert.equal(scoreCandidate(c, { nature: 100 }), 1);
  assert.equal(scoreCandidate(c, { photo: 100 }), 0);
});

test("rating bonus only with enough reviews", () => {
  assert.equal(qualityBonus(place("x", "식사", [], { rating: 5, userRatingCount: 9 })), 0);
  assert.equal(qualityBonus(place("x", "식사", [], { rating: 5, userRatingCount: 10 })), 0.5);
});

test("context: Korean restaurant abroad −0.5, family and saved-place adjustments", () => {
  const k = place("k", "식사", ["restaurant", "korean_restaurant"]);
  assert.equal(scoreCandidate(k, undefined, { overseas: true }), -0.5);
  const kid = place("z", "액티비티", ["zoo"], { tags: { kid_ok: true } });
  assert.equal(scoreCandidate(kid, undefined, { companion: "가족과 함께" }), 0.15);
  const saved = place("남산 공원", "자연", ["park"]);
  assert.equal(scoreCandidate(saved, undefined, { signals: { likeNames: ["남산공원"] } }), 0.3);
});

test("a removed place stays out even when the shortlist is larger than the pool", () => {
  const pool = Array.from({ length: 64 }, (_, i) => place(`p${i}`, i % 2 ? "관광" : "식사", i % 2 ? ["museum"] : ["restaurant"]));
  const out = scoreAndSelect(pool, { photo: 80 }, poolSizeForDays(7), { signals: { avoidNames: ["p3", "p10"] } });
  assert.equal(out.length, 62);
  assert.ok(!out.some((c) => c.id === "p3" || c.id === "p10"));
});

test("category floors survive a strong taste", () => {
  const pool = [
    ...Array.from({ length: 40 }, (_, i) => place(`park${i}`, "자연", ["park", "observation_deck"])),
    ...Array.from({ length: 10 }, (_, i) => place(`food${i}`, "식사", ["restaurant"])),
    ...Array.from({ length: 5 }, (_, i) => place(`mall${i}`, "쇼핑", ["shopping_mall"])),
  ];
  const out = scoreAndSelect(pool, { nature: 100, photo: 100 }, 20);
  assert.equal(out.length, 20);
  assert.equal(out.filter((c) => c.category === "식사").length, 8);
  assert.equal(out.filter((c) => c.category === "쇼핑").length, 3);
});

test("the shortlist is ordered by score", () => {
  const pool = [place("a", "관광", ["museum"]), place("b", "관광", ["observation_deck"]), place("c", "관광", ["art_gallery"])];
  assert.deepEqual(scoreAndSelect(pool, { photo: 100 }, 3).map((c) => c.id), ["b", "c", "a"]);
});

test("no taste and a small pool: returned as is", () => {
  const pool = [place("a", "관광", []), place("b", "식사", [])];
  assert.equal(scoreAndSelect(pool, undefined, 30), pool);
});

test("pool size: 30 for a day trip, 14 per day beyond", () => {
  assert.deepEqual([1, 2, 3, 5].map(poolSizeForDays), [30, 30, 42, 70]);
});

test("MTTI axes map to taste with clamping; eight test corners", () => {
  assert.deepEqual(tasteFromAxes({}), { photo: 50, local: 50, nature: 50, food: 50, luxury: 50, activity: 50 });
  assert.equal(tasteFromAxes({ AR: 100, VC: 100 }).activity, 100);
  assert.equal(Object.keys(PERSONAS).length, 8);
  assert.ok(PERSONAS.AVE.food > PERSONAS.AVL.food);
});

test("prompt hints come only from strong axes", () => {
  assert.deepEqual(tasteHints({ nature: 59 }), []);
  assert.equal(tasteHints({ nature: 60 }).length, 1);
  assert.ok(tasteHints({ luxury: 20 })[0].includes("가성비"));
});
