/** 지역 코드 — 법정동 시·도-시·군·구(`41-480`) */
export const REGION_CODE = /^\d+(-\d+)?$/;

/** 사용자가 바꿀 수 있는 칸 — 귀가 칸은 바꿀 곳이 없다 */
const PICKABLE_TIMES = ["morning", "lunch", "cafe", "afternoon", "dinner", "evening", "night"] as const;
/** 칸 키 `2026-12-25-lunch` */
const PICK_KEY = new RegExp(`^\\d{4}-\\d{2}-\\d{2}-(?:${PICKABLE_TIMES.join("|")})$`);
/** 장소 id `kakao:123` · `tour:456` */
const PICK_ID = /^[\w:.-]{1,80}$/;
/** 주소에서 칸 키와 장소 id 를 잇는 글자 — `?pick=2026-12-25-lunch~kakao:123` */
const PICK_JOINER = "~";

/** 바꾼 칸(칸 키 → 장소 id) */
export type Picks = Record<string, string>;

/** 믿을 수 없는 값에서 형식이 맞는 바꾼 칸만 남긴다 */
export function cleanPicks(raw: Record<string, unknown>): Picks {
  const picks: Picks = {};
  for (const [key, id] of Object.entries(raw)) {
    if (PICK_KEY.test(key) && typeof id === "string" && PICK_ID.test(id)) picks[key] = id;
  }
  return picks;
}

/** 주소의 `?pick=` 값들 → 바꾼 칸. 형식이 틀린 값은 버린다 */
export function parsePicks(raw: string | string[] | undefined): Picks {
  const pairs = [raw ?? []].flat().map((value) => {
    const at = value.indexOf(PICK_JOINER);
    return [value.slice(0, at), value.slice(at + 1)] as const;
  });
  return cleanPicks(Object.fromEntries(pairs.filter(([key]) => key !== "")));
}

/** 여행 취향과 바꾼 칸을 붙인 일정 주소 — 붙일 것이 없으면 base 그대로 */
export function itineraryHref(base: string, prefsQuery: readonly (readonly [string, string])[], picks: Picks): string {
  const query = new URLSearchParams([
    ...prefsQuery.map(([key, value]) => [key, value]),
    ...Object.entries(picks).map(([key, id]) => ["pick", `${key}${PICK_JOINER}${id}`]),
  ]);
  return query.size > 0 ? `${base}?${query}` : base;
}
