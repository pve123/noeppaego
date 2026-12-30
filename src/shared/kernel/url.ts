/**
 * 주소에 조건(`a=1&b=2`)을 덧붙인다 — 이미 `?` 가 있으면 `&` 로 잇고, `#save` 같은 조각은 맨 뒤에 둔다.
 * 붙일 것이 없으면 주소를 그대로 돌려준다.
 */
export function appendQuery(href: string, query: string): string {
  if (!query) return href;
  const [beforeHash, hash] = href.split("#", 2);
  return `${beforeHash}${beforeHash.includes("?") ? "&" : "?"}${query}${hash === undefined ? "" : `#${hash}`}`;
}
