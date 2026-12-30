"use client";

import { useState } from "react";
import { CHIP } from "./button-styles";
import { CheckIcon, CopyIcon } from "./icons";
import { KAKAO_APP_KEY } from "./kakao-key";
import { KAKAO_COLORS, sendKakaoFeed, shareNatively, useCanShare } from "./share";
import { useCopied } from "./use-copied";

/** 카카오 노랑 칩 — CHIP 과 높이·모서리를 맞추고 색만 카카오 것으로 */
const KAKAO_CHIP = `inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-ink/10 px-4 font-display text-[16px] ${KAKAO_COLORS}`;

/**
 * 연차 계획 보내기 — 「연차 6개로 연휴 47일 쉬어요」를 카톡이나 링크로 보낸다.
 * 받은 사람은 같은 계획을 보고 자기 연차 수로 바꿔 볼 수 있다(계획은 주소 ?leave= 에 있다).
 */
export function LeaveShare({ title, description, path }: { title: string; description: string; path: string }) {
  const nativeShare = useCanShare();
  const [kakaoFailed, setKakaoFailed] = useState(false);
  const [copied, copy] = useCopied();
  const shareUrl = () => `${location.origin}${path}`;

  const sendKakao = async () => {
    try {
      await sendKakaoFeed({ title, description, url: shareUrl(), imageUrl: `${location.origin}/og.png`, buttonTitle: "내 연차로 해 보기" });
    } catch {
      setKakaoFailed(true);
    }
  };

  return (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      {KAKAO_APP_KEY && !kakaoFailed && (
        <button type="button" onClick={sendKakao} className={KAKAO_CHIP}>
          카톡 보내기
        </button>
      )}
      {nativeShare ? (
        <button type="button" onClick={() => shareNatively({ title, text: description, url: shareUrl() })} className={`${CHIP} justify-center`}>
          링크 공유
        </button>
      ) : (
        <button type="button" onClick={() => copy(shareUrl())} className={`${CHIP} justify-center ${copied ? "bg-mint/20" : ""}`}>
          {copied ? <CheckIcon className="size-[18px]" /> : <CopyIcon className="size-[18px]" />}
          <span aria-live="polite">{copied ? "복사했어요" : "링크 복사"}</span>
        </button>
      )}
    </div>
  );
}
