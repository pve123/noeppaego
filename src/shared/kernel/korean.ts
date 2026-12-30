/**
 * 화면 문구 도구 — 기호(·, ,, –) 대신 조사로 잇기, 연휴와 주말 이름, 안내 문구.
 */

/** 숫자를 읽는 소리에 받침이 있는가 */
const DIGIT_HAS_BATCHIM: Record<string, boolean> = {
  "0": true, // 영
  "1": true, // 일
  "2": false, // 이
  "3": true, // 삼
  "4": false, // 사
  "5": false, // 오
  "6": true, // 육
  "7": true, // 칠
  "8": true, // 팔
  "9": false, // 구
};

/** 받침은 마지막 한글 글자로 보고, 숫자로 끝나면 숫자 읽는 소리로 본다(「12.24(목)」은 「목」) */
export function hasBatchim(word: string): boolean {
  for (let i = word.length - 1; i >= 0; i--) {
    const ch = word[i];
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
    if (ch in DIGIT_HAS_BATCHIM) return DIGIT_HAS_BATCHIM[ch];
  }
  return false;
}

/** 「개천절과 추석」「설날과 대체공휴일과 …」 — 하나면 그대로 */
export function joinWithAnd(words: readonly string[]): string {
  return words.reduce((text, word, i) => (i === 0 ? word : `${text}${hasBatchim(text) ? "과" : "와"} ${word}`), "");
}

/** 「12.25(금)부터 12.27(일)까지」 — 같은 날이면 그날 하나 */
export function rangeText(from: string, to: string): string {
  return from === to ? from : `${from}부터 ${to}까지`;
}

/**
 * 「성탄절 연휴」 — 연휴 이름 뒤에 「연휴」를 붙인다.
 * 주말은 이름이 이미 「1월 둘째 주말」이라 그대로 둔다(「주말 연휴」는 없는 말이다). 공휴일 이름은 「주말」로 끝나지 않는다.
 */
export function breakLabel(title: string): string {
  return isWeekendTitle(title) ? title : `${title} 연휴`;
}

/** 이름이 「1월 둘째 주말」 같은 주말인가 — 저장한 일정에는 이름만 남아서 이름으로 가린다 */
export function isWeekendTitle(title: string): boolean {
  return title.endsWith("주말");
}

/**
 * 영업시간 안내 — 카카오 장소 정보에는 영업시간이 없어서 가기 전에 확인하게 한 번 알린다.
 * 연휴에는 쉬는 가게가 많다고 까닭을 대고, 평범한 주말에는 없는 까닭을 대지 않는다.
 */
export function openHoursNotice(weekend: boolean): string {
  return weekend ? "가기 전에 영업시간을 꼭 확인해 주세요." : "연휴엔 쉬는 가게가 많아요. 가기 전에 영업시간을 꼭 확인해 주세요.";
}
