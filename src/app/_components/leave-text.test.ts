import { describe, expect, it } from "vitest";
import { leaveShareText } from "./leave-text";

describe("leaveShareText", () => {
  it("쓴 연차 수와 쉬는 날수를 화면 문장과 같은 말로 적는다", () => {
    expect(leaveShareText(2027, { leave: 10, used: 6, totalDays: 47 })).toEqual({
      title: "연차 6개로 연휴 47일 쉬어요",
      description: "2027년 남은 연차 10개를 어느 연휴에 쓰면 가장 길게 쉬는지 짜 봤어요.",
    });
  });

  it("연차를 하나도 쓰지 않으면 「연차 없이」라고 적는다", () => {
    expect(leaveShareText(2027, { leave: 0, used: 0, totalDays: 30 }).title).toBe("연차 없이 연휴 30일 쉬어요");
  });
});
