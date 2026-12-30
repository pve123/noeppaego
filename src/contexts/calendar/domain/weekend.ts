import { CalendarDate } from "./calendar-date";
import { BreakOption, LongBreak } from "./long-break";

/** CalendarDate.weekday 의 토요일 */
export const SATURDAY = 6;
const ORDINALS = ["첫째", "둘째", "셋째", "넷째", "다섯째"] as const;

/** 이번 주(월요일부터 일요일까지)의 주말인가, 다음 주의 주말인가 */
export type WeekendWhen = "this" | "next";

/**
 * 평범한 주말 — 공휴일이 없어 연휴는 아니지만 1박 2일로 다녀올 수 있다.
 * 연휴와 같은 모양(LongBreak)으로 만들어 갈 곳 추천과 일정 짜기가 그대로 받게 한다. 연차로 늘리는 방법은 없다.
 */
export function weekendBreak(saturday: CalendarDate): LongBreak {
  if (saturday.weekday !== SATURDAY) throw new Error(`토요일이 아닙니다: ${saturday.iso}`);
  return new LongBreak([], [new BreakOption(saturday, saturday.plusDays(1), [])]);
}

/**
 * 앞으로 올 주말 — 이번 주와 다음 주 토요일, 이미 지난 토요일은 뺀다.
 * 일요일에는 어제가 이번 주 토요일이라 다음 주말 하나만 남는다(하룻밤 자고 오는 일정이라 일요일에 시작할 수 없다).
 */
export function upcomingWeekends(today: CalendarDate): { saturday: CalendarDate; when: WeekendWhen }[] {
  const thisSaturday = today.plusDays(today.weekday === 0 ? -1 : SATURDAY - today.weekday);
  return [
    { saturday: thisSaturday, when: "this" as const },
    { saturday: thisSaturday.plusDays(7), when: "next" as const },
  ].filter((w) => !w.saturday.isBefore(today));
}

/**
 * 이 주말을 따로 보여 줄 필요가 없는가 — 연차 없이 쉬는 연휴에 이미 들어 있거나, 같은 토요일에 시작하는 연휴가 있다.
 * 연차를 써야 이어지는 연휴는 주말을 가리지 않는다. 연차가 없는 사람은 그 주말만 다녀온다.
 */
export function coveredByBreak(weekend: BreakOption, breaks: readonly LongBreak[]): boolean {
  return breaks.some(({ base }) => {
    if (base.start.equals(weekend.start)) return true;
    return base.leaveCount === 0 && !base.start.isAfter(weekend.end) && !base.end.isBefore(weekend.start);
  });
}

/** 「1월 둘째 주말」 — 저장하거나 공유한 뒤에도 뜻이 변하지 않게 날짜로 부른다(「이번 주말」은 다음 주면 틀린 말이 된다) */
export function weekendTitle(saturday: CalendarDate): string {
  return `${saturday.month}월 ${ORDINALS[Math.ceil(saturday.day / 7) - 1]} 주말`;
}
