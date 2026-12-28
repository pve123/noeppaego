import { describe, expect, it } from "vitest";
import { CalendarDate } from "./calendar-date";
import { BreakOption, LongBreak } from "./long-break";
import { coveredByBreak, upcomingWeekends, weekendBreak, weekendTitle } from "./weekend";

const d = CalendarDate.of;
const isoOf = (today: string) => upcomingWeekends(d(today)).map((w) => `${w.when}:${w.saturday.iso}`);

describe("upcomingWeekends", () => {
  it("월요일에는 이번 주와 다음 주 토요일을 준다", () => {
    expect(isoOf("2027-01-04")).toEqual(["this:2027-01-09", "next:2027-01-16"]);
  });

  it("토요일에는 오늘이 이번 주말이다", () => {
    expect(isoOf("2027-01-09")).toEqual(["this:2027-01-09", "next:2027-01-16"]);
  });

  it("일요일에는 어제 시작한 주말을 빼고 다음 주말만 준다", () => {
    expect(isoOf("2027-01-10")).toEqual(["next:2027-01-16"]);
  });
});

describe("weekendBreak", () => {
  it("토요일과 일요일 이틀을 연차 없이 쉬는 방법 하나로 만든다", () => {
    const { base, extensions } = weekendBreak(d("2027-01-09"));
    expect([base.start.iso, base.end.iso, base.length, base.leaveCount]).toEqual(["2027-01-09", "2027-01-10", 2, 0]);
    expect(extensions).toEqual([]);
  });

  it("토요일이 아니면 만들지 않는다", () => {
    expect(() => weekendBreak(d("2027-01-08"))).toThrow();
  });
});

describe("coveredByBreak", () => {
  const weekend = weekendBreak(d("2027-01-02")).base;
  const breakOf = (start: string, end: string, leave: string[] = []) =>
    new LongBreak(["신정"], [new BreakOption(d(start), d(end), leave.map(d))]);

  it("연차 없이 쉬는 연휴에 들어 있으면 가려진다", () => {
    expect(coveredByBreak(weekend, [breakOf("2027-01-01", "2027-01-03")])).toBe(true);
  });

  it("연차를 써야 이어지는 연휴는 주말을 가리지 않는다", () => {
    expect(coveredByBreak(weekend, [breakOf("2026-12-31", "2027-01-03", ["2026-12-31"])])).toBe(false);
  });

  it("같은 토요일에 시작하는 연휴가 있으면 연차를 쓰더라도 가려진다", () => {
    expect(coveredByBreak(weekend, [breakOf("2027-01-02", "2027-01-05", ["2027-01-04"])])).toBe(true);
  });

  it("겹치지 않는 연휴는 상관없다", () => {
    expect(coveredByBreak(weekend, [breakOf("2027-02-06", "2027-02-09")])).toBe(false);
  });
});

describe("weekendTitle", () => {
  it("그 달의 몇째 토요일인지로 부른다", () => {
    expect(weekendTitle(d("2027-01-02"))).toBe("1월 첫째 주말");
    expect(weekendTitle(d("2027-01-09"))).toBe("1월 둘째 주말");
    expect(weekendTitle(d("2027-01-30"))).toBe("1월 다섯째 주말");
  });
});
