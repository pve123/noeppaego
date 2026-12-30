/** 하루(ms) */
export const DAY_MS = 86_400_000;
/** 날짜 형식 YYYY-MM-DD */
export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
/** 요일 이름 — 0 = 일요일 … 6 = 토요일 */
export const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"] as const;

const epochDay = (iso: string) =>
  Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / DAY_MS;
const isoOfEpochDay = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

/** 화면용 `2026.12.25` — 앱 전체 날짜 형식(yyyy.MM.dd) */
export function dotDate(iso: string): string {
  return iso.replaceAll("-", ".");
}

/** 바깥 API 에 넘기는 `20261225` */
export function compactDate(iso: string): string {
  return iso.replaceAll("-", "");
}

/** `2026-12-25` 에서 days 일 뒤를 `20261227` 꼴로 — 캘린더 일정의 끝날(다음 날 0시)을 적을 때 */
export function compactDateAfter(iso: string, days: number): string {
  return compactDate(isoOfEpochDay(epochDay(iso) + days));
}

/** 화면용 `2026.12.25(금)` */
export function dateLabel(iso: string): string {
  const weekday = WEEKDAY_LABELS[new Date(epochDay(iso) * DAY_MS).getUTCDay()];
  return `${dotDate(iso)}(${weekday})`;
}

/**
 * 여행 기간(값 객체, 공유 커널) — 시작·끝 날짜(YYYY-MM-DD, 둘 다 포함).
 * 컨텍스트마다 날짜 타입에 기대지 않으려고 ISO 문자열로만 받는다.
 */
export class TravelWindow {
  private constructor(
    readonly start: string,
    readonly end: string,
  ) {}

  static of(start: string, end: string): TravelWindow {
    if (!ISO_DATE.test(start) || !ISO_DATE.test(end)) throw new Error(`날짜 형식이 아닙니다: ${start}~${end}`);
    if (end < start) throw new Error(`끝이 시작보다 앞입니다: ${start}~${end}`);
    return new TravelWindow(start, end);
  }

  get days(): number {
    return epochDay(this.end) - epochDay(this.start) + 1;
  }

  /** 기간의 날짜들(앞에서부터 최대 limit 개) */
  dates(limit = this.days): string[] {
    const first = epochDay(this.start);
    return Array.from({ length: Math.min(limit, this.days) }, (_, i) => isoOfEpochDay(first + i));
  }

  /** [start, end] 기간과 겹치는 날수. 안 겹치면 0. */
  overlapDays(start: string, end: string): number {
    const from = start > this.start ? start : this.start;
    const to = end < this.end ? end : this.end;
    return to < from ? 0 : epochDay(to) - epochDay(from) + 1;
  }
}
