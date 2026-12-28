import { describe, expect, it } from "vitest";
import { CalendarDate } from "../domain/calendar-date";
import { HolidayCalendar } from "../domain/holiday-calendar";
import type { HolidayCalendarRepository } from "../domain/holiday-calendar-repository";
import { findLongBreak, findLongBreaks } from "./find-long-breaks";

const d = CalendarDate.of;

/** 2027-01-01(금) 신정만 있는 달력 — 01.01(금)부터 01.03(일)까지가 연차 없는 연휴다 */
const repository: HolidayCalendarRepository = {
  findByYear: async (year) => new HolidayCalendar(year, year === 2027 ? [{ date: d("2027-01-01"), name: "신정" }] : []),
};

describe("findLongBreaks 의 주말", () => {
  it("연휴에 들어 있는 이번 주말은 빼고 다음 주말만 준다", async () => {
    const view = await findLongBreaks({ today: d("2026-12-28") }, repository);

    expect(view.weekends.map((w) => [w.key, w.when, w.title, w.kind])).toEqual([["2027-01-09", "next", "1월 둘째 주말", "weekend"]]);
    expect(view.weekends[0].base).toMatchObject({ endIso: "2027-01-10", length: 2, leaveCount: 0 });
  });

  it("연휴와 겹치지 않으면 이번 주말과 다음 주말을 준다", async () => {
    const view = await findLongBreaks({ today: d("2027-01-11") }, repository);

    expect(view.weekends.map((w) => [w.key, w.when])).toEqual([
      ["2027-01-16", "this"],
      ["2027-01-23", "next"],
    ]);
  });
});

describe("findLongBreak 의 주말", () => {
  const today = d("2027-01-11");

  it("다음 주 토요일까지는 주말로 찾는다", async () => {
    const view = await findLongBreak({ start: d("2027-01-23"), today }, repository);
    expect(view).toMatchObject({ key: "2027-01-23", kind: "weekend", title: "1월 넷째 주말", status: { kind: "upcoming", daysLeft: 12 } });
  });

  it("그보다 먼 주말은 찾지 않는다", async () => {
    expect(await findLongBreak({ start: d("2027-01-30"), today }, repository)).toBeUndefined();
  });

  it("지난 주말은 찾는다 — 저장한 일정의 주소가 열려야 한다", async () => {
    const view = await findLongBreak({ start: d("2027-01-09"), today }, repository);
    expect(view).toMatchObject({ kind: "weekend", when: undefined, status: { kind: "past" } });
  });

  it("작년보다 오래된 주말은 찾지 않는다", async () => {
    expect(await findLongBreak({ start: d("2025-06-07"), today }, repository)).toBeUndefined();
  });

  it("연휴에 들어 있는 토요일은 주말로 찾지 않는다", async () => {
    expect(await findLongBreak({ start: d("2027-01-02"), today }, repository)).toBeUndefined();
  });

  it("토요일이 아닌 날은 찾지 않는다", async () => {
    expect(await findLongBreak({ start: d("2027-01-22"), today }, repository)).toBeUndefined();
  });

  it("연휴 시작일은 그대로 연휴로 찾는다", async () => {
    expect(await findLongBreak({ start: d("2027-01-01"), today }, repository)).toMatchObject({ kind: "holiday", title: "신정" });
  });
});

describe("findLongBreaks 의 다음 연휴", () => {
  it("올해 남은 연휴가 없으면 내년 첫 연휴를 준다 — 12월 말의 신정 연휴", async () => {
    const view = await findLongBreaks({ today: d("2026-12-28") }, repository);

    expect(view.year).toBe(2026);
    expect(view.next).toMatchObject({ key: "2027-01-01", title: "신정", status: { kind: "upcoming", daysLeft: 4 } });
  });

  it("내년을 골라 보고 있을 때는 그 해의 연휴만 본다", async () => {
    const view = await findLongBreaks({ today: d("2027-06-01"), year: 2028 }, repository);
    expect(view.next).toBeUndefined();
  });

  it("내년 공휴일이 아직 없으면 다음 연휴도 없다", async () => {
    const view = await findLongBreaks({ today: d("2027-06-01") }, repository);
    expect(view.next).toBeUndefined();
  });
});
