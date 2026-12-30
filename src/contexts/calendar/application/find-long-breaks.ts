import { joinWithAnd } from "@/shared/kernel/korean";
import { CalendarDate } from "../domain/calendar-date";
import { HolidayCalendar } from "../domain/holiday-calendar";
import { HolidayCalendarRepository } from "../domain/holiday-calendar-repository";
import { BreakOption, LongBreak } from "../domain/long-break";
import { bestLeavePlan, leavePlanTotals } from "../domain/leave-budget";
import { planLongBreaks } from "../domain/long-break-planner";
import { coveredByBreak, SATURDAY, upcomingWeekends, weekendBreak, weekendTitle, type WeekendWhen } from "../domain/weekend";

// ── 쿼리 ─────────────────────────────────────────────

export type FindLongBreaks = {
  /** 비우면 올해 */
  year?: number;
  today: CalendarDate;
  /** 남은 연차 — 주면 앞으로 올 연휴에 가장 오래 쉬게 나눈 계획(leavePlan)을 함께 준다 */
  leave?: number;
};

// ── 읽기 모델(화면이 그대로 쓰는 직렬화 가능한 값) ─────────────

export type DayKind = "weekend" | "holiday" | "leave";

export type DayView = {
  iso: string;
  day: number;
  weekdayLabel: string;
  kind: DayKind;
  holidayName?: string;
};

export type BreakOptionView = {
  startIso: string;
  endIso: string;
  startLabel: string;
  endLabel: string;
  length: number;
  leaveCount: number;
  leaveLabels: string[];
  days: DayView[];
};

export type BreakStatus =
  | { kind: "past" }
  | { kind: "ongoing" }
  | { kind: "upcoming"; daysLeft: number };

export type LongBreakView = {
  key: string;
  month: number;
  /** 연휴는 공휴일 이름(「성탄절」), 주말은 「1월 둘째 주말」 — 화면에는 breakLabel 로 「성탄절 연휴」처럼 쓴다 */
  title: string;
  /** 공휴일 덕에 사흘 넘게 쉬는 연휴인가, 평범한 주말인가 */
  kind: "holiday" | "weekend";
  /** 주말이고 이번 주나 다음 주일 때만 — 첫 화면에서 「이번 주말」「다음 주말」로 부른다 */
  when?: WeekendWhen;
  status: BreakStatus;
  base: BreakOptionView;
  extensions: BreakOptionView[];
};

/** 남은 연차로 가장 오래 쉬는 계획 — 연휴마다 고른 방법, 쓴 연차, 쉬는 날 합 */
export type LeavePlanView = {
  leave: number;
  used: number;
  totalDays: number;
  /** name 은 대표 이름 하나(「설날과 대체공휴일(설날)」 → 「설날」) — 여러 연휴를 한 줄에 늘어놓을 때 */
  picks: { key: string; title: string; name: string; option: BreakOptionView }[];
};

type LongBreaksView = {
  year: number;
  /** 고를 수 있는 해 — 올해와 내년 */
  years: number[];
  /** 그 해 공휴일 발표 전이라 자료가 없다 */
  notPublished: boolean;
  holidayCount: number;
  freeBreakCount: number;
  /** 가장 가까운 연휴 — 올해 남은 연휴가 없으면 내년 첫 연휴 */
  next?: LongBreakView;
  breaks: LongBreakView[];
  /** 이번 주말과 다음 주말 — 연휴에 이미 들어 있는 주말은 뺀다. 고른 해와 상관없이 오늘 기준이다 */
  weekends: LongBreakView[];
  leavePlan?: LeavePlanView;
};

// ── 핸들러 ────────────────────────────────────────────

export async function findLongBreaks(
  query: FindLongBreaks,
  repository: HolidayCalendarRepository,
): Promise<LongBreaksView> {
  const years = [query.today.year, query.today.year + 1];
  const year = query.year && years.includes(query.year) ? query.year : query.today.year;

  const calendar = await repository.findByYear(year);
  const planned = planLongBreaks(calendar);
  const breaks = planned.map((b) => toView(b, calendar, query.today));
  const upcoming = breaks.find((b) => b.status.kind !== "past");
  // 올해를 보고 있을 때만 내년으로 넘어간다 — 내년 탭에서는 그 해 목록이 전부다
  const next = upcoming ?? (year === query.today.year ? await firstBreakOfNextYear(query.today, repository) : undefined);
  // 공휴일 발표 전인 해는 계획을 세울 수 없다
  const leavePlan = query.leave === undefined || calendar.isEmpty ? undefined : leavePlanView(planned, calendar, query.today, query.leave);

  return {
    year,
    years,
    notPublished: calendar.isEmpty,
    holidayCount: calendar.holidayCount,
    freeBreakCount: planned.filter((b) => b.isFree).length,
    next,
    breaks,
    weekends: await weekendViews(query.today, repository),
    leavePlan,
  };
}

/**
 * 올해 남은 연휴가 없을 때의 다음 연휴 — 내년 첫 연휴.
 * 신정 연휴는 내년 달력에 속해서, 12월 말에는 올해 목록에 남은 연휴가 없어도 며칠 뒤에 연휴가 있다.
 * 내년 공휴일이 아직 발표되지 않았으면 없다.
 */
async function firstBreakOfNextYear(today: CalendarDate, repository: HolidayCalendarRepository): Promise<LongBreakView | undefined> {
  const calendar = await repository.findByYear(today.year + 1);
  return planLongBreaks(calendar)
    .map((b) => toView(b, calendar, today))
    .find((b) => b.status.kind !== "past");
}

/** 앞으로 올 연휴만 — 이미 시작했거나 지난 연휴는 연차를 더 붙일 수 없다 */
function leavePlanView(planned: readonly LongBreak[], calendar: HolidayCalendar, today: CalendarDate, leave: number): LeavePlanView {
  const upcoming = planned.filter((b) => b.base.start.isAfter(today));
  const picks = bestLeavePlan(upcoming, leave);
  const totals = leavePlanTotals(picks);
  return {
    leave,
    used: totals.leave,
    totalDays: totals.days,
    picks: picks.map(({ longBreak, option }) => ({
      key: longBreak.base.start.iso,
      title: joinWithAnd(longBreak.holidayNames),
      name: longBreak.holidayNames.find((n) => !n.startsWith("대체공휴일")) ?? longBreak.holidayNames[0],
      option: optionView(option, calendar),
    })),
  };
}

/**
 * 주말을 미리 열어 두는 날수 — 이보다 먼 토요일은 주소로 들어와도 열지 않는다.
 * 첫 화면에 나오는 가장 먼 주말은 12일 뒤(월요일에 본 다음 주 토요일)다. 13이라 일요일에 여는 2주 뒤 토요일까지는 받는다.
 */
const WEEKEND_AHEAD_DAYS = 13;

async function weekendViews(today: CalendarDate, repository: HolidayCalendarRepository): Promise<LongBreakView[]> {
  const views = await Promise.all(upcomingWeekends(today).map((w) => weekendView(w.saturday, today, repository)));
  return views.filter((v) => v !== undefined);
}

/**
 * 주말 하나 — 토요일이 아니거나, 다음 주보다 먼 주말이거나, 연휴에 이미 들어 있으면 없다.
 * 지난 주말은 그대로 연다. 저장하거나 공유한 주소가 주말이 지난 뒤에도 열려야 한다.
 */
async function weekendView(start: CalendarDate, today: CalendarDate, repository: HolidayCalendarRepository): Promise<LongBreakView | undefined> {
  if (start.weekday !== SATURDAY || today.daysUntil(start) > WEEKEND_AHEAD_DAYS) return undefined;
  const saturday = start;
  // 작년보다 오래된 주말은 연휴와 마찬가지로 찾지 않는다
  const years = yearsAround(saturday, today);
  if (!years.includes(saturday.year)) return undefined;
  const weekend = weekendBreak(saturday);
  // 1월 첫 주말은 그 해 연휴(신정)에, 12월 마지막 주말은 다음 해 연휴에 걸릴 수 있어 두 해를 다 본다
  const calendars = await Promise.all(years.map((year) => repository.findByYear(year)));
  if (calendars.some((calendar) => coveredByBreak(weekend.base, planLongBreaks(calendar)))) return undefined;

  const calendar = calendars.find((c) => c.year === saturday.year) ?? new HolidayCalendar(saturday.year, []);
  const when = upcomingWeekends(today).find((w) => w.saturday.equals(saturday))?.when;
  return { ...toView(weekend, calendar, today), title: weekendTitle(saturday), kind: "weekend", when };
}

/** 시작일의 해와 다음 해 가운데 작년·올해·내년 안에 드는 해 */
const yearsAround = (start: CalendarDate, today: CalendarDate) =>
  [start.year, start.year + 1].filter((y) => y >= today.year - 1 && y <= today.year + 1);

export type FindLongBreak = {
  /** 연휴 기본 방법(연차를 가장 적게 쓰는)의 시작일 — LongBreakView.key. 주말은 그 토요일 */
  start: CalendarDate;
  today: CalendarDate;
};

/**
 * 연휴 하나 — 연휴가 아니면 평범한 주말(weekendView). 1월 연휴는 전년 12월 말에 시작할 수 있어 시작일의 해와 다음 해를 같이 본다.
 * 작년·올해·내년 밖이면 찾지 않는다 — 작년 연휴도 넣어 해가 바뀌어도 저장·공유한 일정의 링크가 열리게.
 */
export async function findLongBreak(
  query: FindLongBreak,
  repository: HolidayCalendarRepository,
): Promise<LongBreakView | undefined> {
  for (const year of yearsAround(query.start, query.today)) {
    const calendar = await repository.findByYear(year);
    const found = planLongBreaks(calendar).find((b) => b.base.start.equals(query.start));
    if (found) return toView(found, calendar, query.today);
  }
  // 연휴가 아니면 평범한 주말인지 본다
  return weekendView(query.start, query.today, repository);
}

function toView(longBreak: LongBreak, calendar: HolidayCalendar, today: CalendarDate): LongBreakView {
  const { base } = longBreak;
  return {
    key: base.start.iso,
    month: firstHolidayIn(base, calendar)?.month ?? base.start.month,
    title: joinWithAnd(longBreak.holidayNames),
    kind: "holiday",
    status: statusOf(base, today),
    base: optionView(base, calendar),
    extensions: longBreak.extensions.map((o) => optionView(o, calendar)),
  };
}

function statusOf(option: BreakOption, today: CalendarDate): BreakStatus {
  if (option.end.isBefore(today)) return { kind: "past" };
  if (!option.start.isAfter(today)) return { kind: "ongoing" };
  return { kind: "upcoming", daysLeft: today.daysUntil(option.start) };
}

function optionView(option: BreakOption, calendar: HolidayCalendar): BreakOptionView {
  return {
    startIso: option.start.iso,
    endIso: option.end.iso,
    startLabel: option.start.label,
    endLabel: option.end.label,
    length: option.length,
    leaveCount: option.leaveCount,
    leaveLabels: option.leaveDays.map((d) => d.label),
    days: [...option.dates()].map((d) => dayView(d, option, calendar)),
  };
}

function dayView(date: CalendarDate, option: BreakOption, calendar: HolidayCalendar): DayView {
  const holidayName = joinWithAnd(calendar.holidayNamesOn(date)) || undefined;
  const kind: DayKind = option.isLeaveDay(date) ? "leave" : holidayName ? "holiday" : "weekend";
  return { iso: date.iso, day: date.day, weekdayLabel: date.weekdayLabel, kind, holidayName };
}

/** 12월 말 주말에서 시작하는 1월 연휴가 12월에 묶이지 않게, 묶는 달은 공휴일 기준으로 정한다. */
function firstHolidayIn(option: BreakOption, calendar: HolidayCalendar): CalendarDate | undefined {
  return [...option.dates()].find((d) => calendar.isWeekdayHolidayOfYear(d));
}
