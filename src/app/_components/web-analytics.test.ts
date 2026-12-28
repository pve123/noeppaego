import { describe, expect, it } from "vitest";
import { withoutQuery } from "./web-analytics";

describe("withoutQuery", () => {
  it("줄인 좌표가 든 조건을 떼고 화면 경로만 남긴다", () => {
    const sent = withoutQuery({ type: "pageview", url: "https://noeppaego.com/breaks/2027-01-09?from=here:37.57,126.98&reach=2h#d1" });
    expect(sent.url).toBe("https://noeppaego.com/breaks/2027-01-09");
  });

  it("조건이 없으면 그대로 둔다", () => {
    expect(withoutQuery({ type: "pageview", url: "https://noeppaego.com/t/abc" }).url).toBe("https://noeppaego.com/t/abc");
  });
});
