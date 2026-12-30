"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** 앵커 자리가 그려지기를 기다리는 가장 긴 시간 */
const ANCHOR_WAIT_MS = 4000;
/** 사람이 직접 화면을 움직였다는 신호 */
const USER_MOVES = ["wheel", "touchmove", "keydown"] as const;

/** 주소의 #앵커 이름 — 깨진 값이면 없는 것으로 본다 */
export function hashOf(raw: string): string {
  try {
    return decodeURIComponent(raw.replace(/^#/, ""));
  } catch {
    return "";
  }
}

/** 이 화면을 어떻게 열었나 — 주소를 열었으면 navigate, 새로고침은 reload, 뒤로·앞으로는 back_forward */
function navigationType(): string | undefined {
  return (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
}

/** 링크나 주소로 새로 들어왔는가 — 새로고침·뒤로 가기는 브라우저가 보던 자리를 되살리므로 아니다 */
export function isFreshVisit(type: string | undefined): boolean {
  return type === "navigate";
}

/**
 * 다른 페이지로 넘어가면 맨 위에서 시작한다.
 * Next 는 새 페이지가 화면에 보이면 스크롤 위치를 그대로 두는데, 새 페이지는 짧은 뼈대부터 그려서
 * 목록 아래쪽 카드를 누르면 뼈대의 푸터(정보 출처)부터 보였다.
 * 뒤로·앞으로 가기(브라우저가 위치를 되살린다)와 같은 페이지 안 바꾸기(주소만 바뀜)는 건드리지 않는다.
 * 같은 페이지 안에서 #앵커를 누르거나(「가장 가까운 연휴 보기」) 뒤로 가서 주소의 조건만 바뀐 것은 페이지가 그대로라 「뒤로 가기」로 치지 않는다 —
 * 브라우저는 이때도 popstate 를 보내는데, 그걸 뒤로 가기로 기억해 두면 다음에 누른 링크가 맨 위로 가지 않는다(갈 곳 화면이 중간에서 열렸다).
 * #앵커(예: /#breaks)로 넘어가면 그 자리가 늦게 그려져(Suspense) 브라우저가 못 찾으니, 그려질 때까지 잠깐 기다렸다 그리로 간다.
 * 링크로 처음 들어올 때도 같다 — 연차 계획 공유 링크(/?leave=5#leave-plan)를 열면 계획이 늦게 그려져 첫 화면 맨 위에 머물렀다.
 * 새로고침과 뒤로 가기로 다시 연 화면은 브라우저가 보던 자리를 되살리니 건드리지 않는다.
 */
export function ScrollToTop() {
  const pathname = usePathname();
  const isFirstRender = useRef(true);
  /** 방금 온 popstate 가 다른 페이지로 가는 뒤로·앞으로 가기였다 */
  const cameByTraversal = useRef(false);
  /** 지금 화면에 그려진 페이지 — popstate 가 왔을 때 페이지가 바뀌는지 견준다 */
  const shown = useRef(pathname);

  useEffect(() => {
    const onPop = () => {
      cameByTraversal.current = isPageTraversal(window.location.pathname, shown.current);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    shown.current = pathname;
    const hash = hashOf(window.location.hash);
    let frame = 0;
    const stop = () => cancelAnimationFrame(frame);
    /** 앵커 자리가 그려질 때까지 기다렸다 그리로 간다 — 그사이 사람이 직접 움직이면 그만둔다(끌려가지 않게) */
    const seekAnchor = (onlyFromTop: boolean) => {
      const until = performance.now() + ANCHOR_WAIT_MS;
      const seek = () => {
        const target = document.getElementById(hash);
        if (target) {
          // 처음 들어온 화면은 아직 맨 위일 때만 옮긴다 — 브라우저가 이미 갔거나 사람이 내려 본 뒤면 그대로 둔다
          if (!onlyFromTop || window.scrollY < 1) target.scrollIntoView({ block: "start" });
        } else if (performance.now() < until) {
          frame = requestAnimationFrame(seek);
        }
      };
      seek();
      for (const type of USER_MOVES) window.addEventListener(type, stop, { once: true, passive: true });
    };
    const cleanup = () => {
      stop();
      for (const type of USER_MOVES) window.removeEventListener(type, stop);
    };

    if (isFirstRender.current) {
      isFirstRender.current = false;
      // 링크로 처음 들어왔다 — 앵커 자리가 늦게 그려지면 브라우저가 못 가고 맨 위에 머문다
      if (!hash || !isFreshVisit(navigationType())) return;
      seekAnchor(true);
      return cleanup;
    }
    if (cameByTraversal.current) {
      cameByTraversal.current = false;
      return;
    }
    if (!hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    seekAnchor(false);
    return cleanup;
  }, [pathname]);

  return null;
}

/**
 * popstate 가 다른 페이지로 가는 뒤로·앞으로 가기인가 — 경로가 그대로면(#앵커, 주소 조건만 바뀜) 아니다.
 * 경로가 그대로면 위 효과가 돌지 않아 표시를 지울 기회가 없으니 처음부터 세우지 않는다.
 */
export function isPageTraversal(nextPath: string, shownPath: string): boolean {
  return nextPath !== shownPath;
}
