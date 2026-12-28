"use client";

import { useState } from "react";
import { CHIP } from "./button-styles";
import { CheckIcon, CopyIcon } from "./icons";
import { KAKAO_APP_KEY, loadShareSdk, useCanShare } from "./share-buttons";

/** 카카오 노랑 칩 — CHIP 과 높이·모서리를 맞추고 색만 카카오 것으로 */
const KAKAO_CHIP =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-ink/10 bg-[#fee500] px-4 font-display text-[16px] text-[#191919]";

/**
 * 연차 계획 보내기 — 「연차 6개로 연휴 47일 쉬어요」를 카톡이나 링크로 보낸다.
 * 받은 사람은 같은 계획을 보고 자기 연차 수로 바꿔 볼 수 있다(계획은 주소 ?leave= 에 있다).
 */
export function LeaveShare({ title, description, path }: { title: string; description: string; path: string }) {
  const nativeShare = useCanShare();
  const [kakaoFailed, setKakaoFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const shareUrl = () => `${location.origin}${path}`;

  const sendKakao = async () => {
    try {
      const kakao = await loadShareSdk();
      const url = shareUrl();
      const link = { mobileWebUrl: url, webUrl: url };
      kakao.Share.sendDefault({
        objectType: "feed",
        content: { title, description, imageUrl: `${location.origin}/og.png`, imageWidth: 1200, imageHeight: 630, link },
        buttons: [{ title: "내 연차로 해 보기", link }],
      });
    } catch {
      setKakaoFailed(true);
    }
  };

  const shareNative = async () => {
    try {
      await navigator.share({ title, text: description, url: shareUrl() });
    } catch {
      // 사용자가 공유 창을 닫았다 — 할 일 없음
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("이 주소를 복사해 주세요", shareUrl());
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
        <button type="button" onClick={shareNative} className={`${CHIP} justify-center`}>
          링크 공유
        </button>
      ) : (
        <button type="button" onClick={copy} className={`${CHIP} justify-center ${copied ? "bg-mint/20" : ""}`}>
          {copied ? <CheckIcon className="size-[18px]" /> : <CopyIcon className="size-[18px]" />}
          <span aria-live="polite">{copied ? "복사했어요" : "링크 복사"}</span>
        </button>
      )}
    </div>
  );
}
