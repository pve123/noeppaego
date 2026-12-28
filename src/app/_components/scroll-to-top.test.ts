import { describe, expect, it } from "vitest";
import { hashOf, isFreshVisit, isPageTraversal } from "./scroll-to-top";

describe("isPageTraversal", () => {
  it("다른 페이지로 가는 뒤로 가기는 브라우저가 위치를 되살리게 둔다", () => {
    expect(isPageTraversal("/", "/breaks/2027-01-01")).toBe(true);
  });

  it("같은 페이지 안의 #앵커나 조건 바꾸기는 뒤로 가기로 치지 않는다", () => {
    expect(isPageTraversal("/", "/")).toBe(false);
    expect(isPageTraversal("/breaks/2027-01-01", "/breaks/2027-01-01")).toBe(false);
  });
});

describe("isFreshVisit", () => {
  it("링크로 새로 들어왔을 때만 앵커 자리를 기다린다", () => {
    expect(isFreshVisit("navigate")).toBe(true);
  });

  it("새로고침과 뒤로 가기는 브라우저가 보던 자리를 되살리게 둔다", () => {
    expect(isFreshVisit("reload")).toBe(false);
    expect(isFreshVisit("back_forward")).toBe(false);
    expect(isFreshVisit(undefined)).toBe(false);
  });
});

describe("hashOf", () => {
  it("#을 떼고 한글 앵커도 읽는다", () => {
    expect(hashOf("#leave-plan")).toBe("leave-plan");
    expect(hashOf("#%EC%97%B0%ED%9C%B4")).toBe("연휴");
    expect(hashOf("")).toBe("");
  });

  it("깨진 값은 없는 것으로 본다", () => {
    expect(hashOf("#%E0%A4%A")).toBe("");
  });
});
