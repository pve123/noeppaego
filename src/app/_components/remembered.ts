/**
 * 마지막으로 고른 출발 도시와 여행 취향 — 이 브라우저의 localStorage 에만 둔다(서버로 보내지 않는다).
 * 주말마다 다시 오는 사람이 같은 것을 또 고르지 않게, 다음에 여는 갈 곳·일정 주소에 미리 붙인다(RememberedLink).
 * 「내 위치로」의 좌표는 기억하지 않는다 — 위치는 저장하지 않는다고 약속했다.
 */
import { parsePrefs, prefsEntries } from "./trip-prefs";

const ORIGIN_KEY = "ht_origin";
const PREFS_KEY = "ht_prefs";
/** 출발 도시 id — `seoul` 같은 소문자. 좌표(`here:37.57,126.98`)는 여기에 맞지 않아 걸러진다 */
const CITY_ID = /^[a-z][a-z-]{1,30}$/;

/** 저장소가 막혀 있어도(사생활 보호 창 등) 화면은 그대로 쓴다 — 기억만 못 한다 */
function read(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function write(key: string, value: string): void {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // 기억하지 못해도 고른 것은 주소에 남아 그대로 쓰인다
  }
}

/** 출발지를 골랐다 — 도시면 기억하고, 내 위치면 건드리지 않는다(좌표를 남기지 않고, 앞서 고른 도시도 그대로 둔다) */
export function rememberOrigin(originId: string): void {
  if (CITY_ID.test(originId)) write(ORIGIN_KEY, originId);
}

/** 여행 취향을 골랐다 — 주소 값 그대로(`with=kids&pace=relaxed`). 비었으면 지운다 */
export function rememberPrefs(query: string): void {
  write(PREFS_KEY, cleanPrefs(query));
}

/** 저장된 값은 믿지 않는다 — 지금 아는 선택지로 한 번 읽고 다시 써서 모르는 값을 버린다 */
export function cleanPrefs(query: string): string {
  const params = new URLSearchParams(query);
  const keys = [...new Set(params.keys())];
  return new URLSearchParams(prefsEntries(parsePrefs(Object.fromEntries(keys.map((k) => [k, params.getAll(k)]))))).toString();
}

/** 주소에 붙일 기억한 값 — 없으면 빈 글자 */
export function rememberedQuery(kind: "origin" | "prefs"): string {
  if (kind === "prefs") return cleanPrefs(read(PREFS_KEY));
  const origin = read(ORIGIN_KEY);
  return CITY_ID.test(origin) ? `from=${origin}` : "";
}

/** 기억한 값을 붙인 주소 — 붙일 것이 없으면 그대로 */
export function withQuery(href: string, query: string): string {
  return query ? `${href}${href.includes("?") ? "&" : "?"}${query}` : href;
}
