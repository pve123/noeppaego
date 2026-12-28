import { describe, expect, it } from "vitest";
import { isPageTraversal } from "./scroll-to-top";

describe("isPageTraversal", () => {
  it("다른 페이지로 가는 뒤로 가기는 브라우저가 위치를 되살리게 둔다", () => {
    expect(isPageTraversal("/", "/breaks/2027-01-01")).toBe(true);
  });

  it("같은 페이지 안의 #앵커나 조건 바꾸기는 뒤로 가기로 치지 않는다", () => {
    expect(isPageTraversal("/", "/")).toBe(false);
    expect(isPageTraversal("/breaks/2027-01-01", "/breaks/2027-01-01")).toBe(false);
  });
});
