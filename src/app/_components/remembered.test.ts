import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appendQuery } from "@/shared/kernel/url";
import { cleanPrefs, rememberOrigin, rememberPrefs, rememberedQuery } from "./remembered";

describe("기억한 선택", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("고른 출발 도시를 다음 주소에 붙인다", () => {
    rememberOrigin("busan");
    expect(appendQuery("/breaks/2027-01-09", rememberedQuery("origin"))).toBe("/breaks/2027-01-09?from=busan");
  });

  it("내 위치의 좌표는 기억하지 않고 앞서 고른 도시를 그대로 둔다", () => {
    rememberOrigin("busan");
    rememberOrigin("here:37.57,126.98");
    expect(rememberedQuery("origin")).toBe("from=busan");
  });

  it("고른 취향을 기억하고, 지우면 잊는다", () => {
    rememberPrefs("with=kids&avoid=seafood&avoid=spicy");
    expect(rememberedQuery("prefs")).toBe("with=kids&avoid=seafood&avoid=spicy");
    rememberPrefs("");
    expect(rememberedQuery("prefs")).toBe("");
  });

  it("기억한 것이 없으면 주소를 그대로 둔다", () => {
    expect(appendQuery("/breaks/2027-01-09", rememberedQuery("origin"))).toBe("/breaks/2027-01-09");
  });

  it("저장소를 못 쓰면 기억만 못 하고 넘어간다", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => { throw new Error("막힘"); },
      setItem: () => { throw new Error("막힘"); },
      removeItem: () => { throw new Error("막힘"); },
    });
    rememberOrigin("busan");
    expect(rememberedQuery("origin")).toBe("");
  });
});

describe("cleanPrefs", () => {
  it("모르는 값과 다른 조건은 버린다", () => {
    expect(cleanPrefs("with=kids&with=nobody&from=seoul&pick=x~y&pace=normal")).toBe("with=kids");
  });
});
