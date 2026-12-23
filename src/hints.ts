import type { TasteVector } from "./types.ts";

/** Prompt guidance from strong axes (≥ 60), so the LLM's slot mix follows the same taste. */
export function tasteHints(taste?: TasteVector): string[] {
  if (!taste) return [];
  const hi = (v?: number) => (v ?? 0) >= 60;
  const h: string[] = [];
  if (hi(taste.nature)) h.push("자연·공원·해변·산책 슬롯 최소 1개 포함.");
  if (hi(taste.activity)) h.push("체험·액티비티 슬롯 최소 1개 포함.");
  if (hi(taste.food)) h.push("식사는 맛집 중심(미식), 카페/디저트 1곳 추가 권장.");
  if (hi(taste.photo)) h.push("전망·포토스팟·감성 장소 비중을 높이고, reason에 사진/분위기 강조.");
  if (hi(taste.local)) h.push("유명 관광지보다 로컬·골목·시장·숨은 명소 우선.");
  if (hi(taste.luxury)) h.push("별점 높은 검증된 고품질 장소 위주.");
  else if ((taste.luxury ?? 50) <= 30) h.push("가성비·로컬 위주로 구성.");
  return h;
}
