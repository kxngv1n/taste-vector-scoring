/** The six taste axes a traveller is described by, each 0–100. */
export type Axis = "photo" | "local" | "nature" | "food" | "luxury" | "activity";
export const AXES: readonly Axis[] = ["photo", "local", "nature", "food", "luxury", "activity"];

export type TasteVector = Partial<Record<Axis, number>>;

/** Optional per-place features labelled offline (0–1 per axis plus context flags). */
export interface PlaceTags {
  axes?: Partial<Record<Axis | "night" | "culture" | "shopping" | "healing" | "trendy" | "family", number>>;
  /** Popularity among Korean travellers, 0–1. */
  ko_pop?: number;
  kid_ok?: boolean;
}

export interface Candidate {
  id: string;
  name: string;
  /** One of 관광 · 자연 · 식사 · 쇼핑 · 힐링 · 액티비티. */
  category: string;
  /** Google-Places-style types, e.g. "museum", "park". */
  types?: string[];
  primaryType?: string;
  /** "₩" to "₩₩₩₩" (or "$" to "$$$$"). */
  priceLevel?: string;
  rating?: number;
  userRatingCount?: number;
  tags?: PlaceTags;
}

export interface ScoreContext {
  /** e.g. "가족과 함께" */
  companion?: string;
  /** Places the user removed (negative) or saved (positive) in the same city. */
  signals?: { avoidNames?: string[]; likeNames?: string[] } | null;
  /** Abroad: Korean restaurants are penalised so local food is the default. */
  overseas?: boolean;
}
