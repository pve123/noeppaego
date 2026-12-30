import { describe, expect, it } from "vitest";
import { appendQuery } from "./url";

describe("appendQuery", () => {
  it("조건이 없던 주소에는 ? 로, 있던 주소에는 & 로 잇는다", () => {
    expect(appendQuery("/breaks/2027-01-01", "from=busan")).toBe("/breaks/2027-01-01?from=busan");
    expect(appendQuery("/breaks/2027-01-01?reach=2h", "from=busan")).toBe("/breaks/2027-01-01?reach=2h&from=busan");
  });

  it("#조각은 맨 뒤에 둔다", () => {
    expect(appendQuery("/t/abc#save", "saved=1")).toBe("/t/abc?saved=1#save");
  });

  it("붙일 것이 없으면 그대로", () => {
    expect(appendQuery("/breaks/2027-01-01#next", "")).toBe("/breaks/2027-01-01#next");
  });
});
