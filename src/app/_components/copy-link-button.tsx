"use client";

import { useCopied } from "./use-copied";

/** 지금 페이지 주소를 복사한다 — 공유 페이지에서. 방금 저장했다는 표시(saved=1)는 떼고 준다 */
export function CopyLinkButton({ className }: { className: string }) {
  const [copied, copy] = useCopied();
  return (
    <button type="button" onClick={() => copy(location.href.replace(/[?&]saved=1/, ""))} className={className}>
      {copied ? "복사했어요" : "링크 공유"}
    </button>
  );
}
