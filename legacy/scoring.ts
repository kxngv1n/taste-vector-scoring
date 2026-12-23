import type { Candidate } from "./candidates.ts";

// ── B. 벡터 기반 장소 스코어링 (결정론 코드, LLM 호출 0) ──────────────────────────
// taste 벡터({photo,local,nature,food,luxury,activity} 0~100)와 후보의 Places
// types·가격대·별점을 결합해 후보를 점수화·선별한다. Claude에는 상위 후보만 넘겨
// 토큰↓·속도↑·초개인화↑. taste가 없으면 품질(별점)순으로만 정렬한다.

export interface TasteVector {
  photo?: number;
  local?: number;
  nature?: number;
  food?: number;
  luxury?: number;
  activity?: number;
}

type Axis = keyof TasteVector;
const AXES: Axis[] = ["photo", "local", "nature", "food", "luxury", "activity"];

// Places type → 6축 친화도(0~1). 한 후보가 여러 type을 가지면 축별 최댓값을 취한다.
const TYPE_AXIS: Record<string, Partial<Record<Axis, number>>> = {
  // 식사
  restaurant: { food: 1.0 },
  cafe: { food: 0.8, photo: 0.3 },
  bakery: { food: 0.7 },
  bar: { food: 0.6, activity: 0.3 },
  food: { food: 0.8 },
  meal_takeaway: { food: 0.6 },
  // 자연
  park: { nature: 1.0, photo: 0.4 },
  national_park: { nature: 1.0, photo: 0.5, activity: 0.3 },
  beach: { nature: 0.9, photo: 0.6 },
  natural_feature: { nature: 0.9, photo: 0.5 },
  hiking_area: { nature: 0.9, activity: 0.5 },
  // 관광·포토
  tourist_attraction: { photo: 0.7, activity: 0.3 },
  observation_deck: { photo: 1.0 },
  art_gallery: { photo: 0.6 },
  museum: { photo: 0.4 },
  historical_landmark: { photo: 0.6 },
  temple: { photo: 0.6, nature: 0.2 },
  shrine: { photo: 0.6 },
  church: { photo: 0.5 },
  // 액티비티
  amusement_park: { activity: 1.0 },
  aquarium: { activity: 0.8, photo: 0.3 },
  zoo: { activity: 0.8 },
  spa: { activity: 0.4 },
  // 쇼핑·로컬
  shopping_mall: { activity: 0.3 },
  market: { local: 0.9, food: 0.4 },
  department_store: { luxury: 0.4 },
};

// 후보의 6축 친화 벡터(0~1)
function axisAffinity(c: Candidate): Record<Axis, number> {
  const aff: Record<Axis, number> = { photo: 0, local: 0, nature: 0, food: 0, luxury: 0, activity: 0 };
  const types = [c.primaryType, ...(c.types ?? [])].filter(Boolean) as string[];
  for (const t of types) {
    const m = TYPE_AXIS[t];
    if (!m) continue;
    for (const ax of AXES) {
      const v = m[ax];
      if (v && v > aff[ax]) aff[ax] = v;
    }
  }
  // 가격대 → luxury (₩~₩₩₩₩ → 0.25~1.0)
  const priceN = c.priceLevel ? c.priceLevel.length / 4 : 0;
  if (priceN > aff.luxury) aff.luxury = priceN;
  // 리뷰 수 → local 성향 (적당히 알려졌으나 매스가 아닌 곳 = 로컬), 초유명은 로컬성↓
  const rc = c.userRatingCount ?? 0;
  if (rc > 0 && rc < 500) aff.local = Math.max(aff.local, 0.7);
  else if (rc >= 5000) aff.local = Math.max(aff.local, 0.1);
  return aff;
}

// 별점 품질 보너스 (신뢰 가능한 곳만): 3.5~5.0 → 0~0.5
function qualityBonus(c: Candidate): number {
  const r = c.rating ?? 0;
  const rc = c.userRatingCount ?? 0;
  if (r <= 0 || rc < 10) return 0;
  return Math.max(0, ((r - 3.5) / 1.5) * 0.5);
}

// 스코어링 컨텍스트 — taste 외의 개인화 신호(동행·행동 학습)
export interface ScoreContext {
  companion?: string; // "가족과 함께" 등
  // P3 피드백 신호 — 사용자가 스왑/삭제한 장소(부정)·저장한 장소(긍정), 같은 도시 한정
  signals?: { avoidNames?: string[]; likeNames?: string[] } | null;
  overseas?: boolean; // 해외 여행 여부 — 현지에서 한식당 감점용
}

// 장소명 정규화 — 지점명·공백·괄호 차이를 무시하고 신호 매칭
function normName(s: string): string {
  return (s ?? "").replace(/[\s()\[\]·,\-|]/g, "").toLowerCase();
}

/**
 * 후보 1개의 적합도 점수.
 * POI 태그(LLM 라벨, poiTags.ts)가 있으면 taste 6축을 실피처(tags.axes)와 매칭 — 진짜 개인화 랭킹.
 * 없으면 Places types 휴리스틱(axisAffinity)으로 폴백. + 품질·한국인 인기·동행 보정.
 */
export function scoreCandidate(c: Candidate, taste?: TasteVector, ctx?: ScoreContext): number {
  const tagAxes = c.tags?.axes;
  let s = 0;
  if (taste) {
    if (tagAxes) {
      for (const ax of AXES) s += ((taste[ax] ?? 0) / 100) * (tagAxes[ax] ?? 0);
    } else {
      const aff = axisAffinity(c);
      for (const ax of AXES) s += ((taste[ax] ?? 0) / 100) * aff[ax];
    }
  }
  // 한국인 여행자 인기 — 주 사용자층 후기 기반 가산(로컬 명소 배제 아님)
  if (typeof c.tags?.ko_pop === "number") s += c.tags.ko_pop * 0.25;
  // 동행 적합 — 가족이면 아동 적합 가산, 부적합·심야 성향 감산
  if (ctx?.companion?.includes("가족")) {
    if (c.tags?.kid_ok === true) s += 0.15;
    if (c.tags?.kid_ok === false || (c.tags?.axes?.night ?? 0) >= 0.8) s -= 0.1;
  }
  // 해외 여행에서 한식당은 강한 감점 — 현지식이 여행의 기본값(사용자가 저장·요청하면 신호가 상쇄)
  if (ctx?.overseas && [c.primaryType, ...(c.types ?? [])].includes("korean_restaurant")) s -= 0.5;
  // P3 행동 신호 — 뺀 장소는 사실상 배제(-1.2), 저장했던 장소는 가산(+0.3)
  if (ctx?.signals) {
    const n = normName(c.name);
    if (ctx.signals.avoidNames?.some((a) => normName(a) === n)) s -= 1.2;
    else if (ctx.signals.likeNames?.some((a) => normName(a) === n)) s += 0.3;
  }
  return s + qualityBonus(c);
}

/**
 * 후보 점수화 → 상위 max개 선별. 카테고리 균형을 위해 식사 8 / 그 외 카테고리 3개를
 * 먼저 보장한 뒤, 남은 자리를 전체 점수순으로 채운다. 최종은 점수 내림차순.
 */
export function scoreAndSelect(candidates: Candidate[], taste?: TasteVector, max = 30, ctx?: ScoreContext): Candidate[] {
  // ⚠️ 사용자가 뺀 장소는 **점수가 아니라 필터로** 제외한다.
  // scoreCandidate는 avoidNames에 -1.2를 주고 주석은 "사실상 배제"라고 적혀 있었지만,
  // 점수는 순위만 정할 뿐 아무도 안 거른다. max가 풀보다 크면 그대로 통과한다 —
  // 실측 2026-08-08: 5일 여행은 max=max(30,14×5)=70인데 풀이 64라 **한 명도 안 잘린다**.
  // 3일 여행(max=42<64)에서만 우연히 걸러졌다. 즉 "내가 뺀 장소가 긴 여행에선 다시 나온다".
  // 명시적 부정 신호는 랭킹 대상이 아니라 배제 대상이다.
  const avoid = (ctx?.signals?.avoidNames ?? []).map(normName).filter((n) => n.length >= 2);
  const pool = avoid.length
    ? candidates.filter((c) => !avoid.includes(normName(c.name)))
    : candidates;
  if (pool.length <= max && !taste) return pool;

  const scored = pool.map((c) => ({ c, s: scoreCandidate(c, taste, ctx) }));

  const MIN_FOOD = 8;
  const MIN_OTHER = 3;
  const byCat = new Map<string, { c: Candidate; s: number }[]>();
  for (const x of scored) {
    const arr = byCat.get(x.c.category) ?? [];
    arr.push(x);
    byCat.set(x.c.category, arr);
  }
  for (const arr of byCat.values()) arr.sort((a, b) => b.s - a.s);

  const picked = new Map<Candidate, number>();
  for (const [cat, arr] of byCat) {
    const min = cat === "식사" ? MIN_FOOD : MIN_OTHER;
    for (const x of arr.slice(0, min)) picked.set(x.c, x.s);
  }
  const rest = scored.filter((x) => !picked.has(x.c)).sort((a, b) => b.s - a.s);
  for (const x of rest) {
    if (picked.size >= max) break;
    picked.set(x.c, x.s);
  }

  return [...picked.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

/** taste 벡터 → Day 프롬프트용 슬롯 비중 지침(점수 60↑ 축만). */
export function tasteHints(taste?: TasteVector): string[] {
  if (!taste) return [];
  const hi = (v?: number) => (v ?? 0) >= 60;
  const h: string[] = [];
  if (hi(taste.nature)) h.push("자연·공원·해변·산책 슬롯 최소 1개 포함.");
  if (hi(taste.activity)) h.push("체험·액티비티 슬롯 최소 1개 포함.");
  if (hi(taste.food)) h.push("식사는 맛집 중심(미식), 카페/디저트 1곳 추가 권장.");
  if (hi(taste.photo)) h.push("전망·포토스팟·감성 장소 비중↑, reason에 사진/분위기 강조.");
  if (hi(taste.local)) h.push("유명 관광지보다 로컬·골목·시장·숨은 명소 우선.");
  if (hi(taste.luxury)) h.push("별점 높은 검증된 고품질 장소 위주.");
  else if ((taste.luxury ?? 50) <= 30) h.push("가성비·로컬 위주로 구성.");
  return h;
}
