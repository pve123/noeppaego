"use client";

import { useState } from "react";
import { BAND_BUTTON, BAND_OUTLINE, BAND_ROW } from "./band-button";
import { CopyLinkButton } from "./copy-link-button";
import { googleCalendarUrl, type CalendarTrip } from "./google-calendar";
import { KAKAO_APP_KEY } from "./kakao-key";
import { KAKAO_COLORS, sendKakaoFeed, shareNatively, useCanShare } from "./share";

/**
 * 공유 페이지의 보내기 버튼 — 카톡 보내기 · 링크 공유(휴대폰은 공유 창, 없으면 복사) · 캘린더에 추가(구글 캘린더).
 * 휴대폰에서는 카톡을 한 줄 가득, 아래에 링크·캘린더를 반씩 둔다(360px 에서도 줄바꿈 없이).
 * 주소는 누를 때 지금 페이지 주소로 만든다(서버는 배포 주소를 모른다).
 */
export function ShareButtons({
  id,
  title,
  description,
  calendar,
}: {
  id: string;
  title: string;
  description: string;
  calendar: Omit<CalendarTrip, "url">;
}) {
  const nativeShare = useCanShare();
  const [kakaoFailed, setKakaoFailed] = useState(false);
  const shareUrl = () => `${location.origin}/t/${id}`;

  const sendKakao = async () => {
    try {
      await sendKakaoFeed({
        title,
        description,
        url: shareUrl(),
        imageUrl: `${location.origin}/t/${id}/opengraph-image`,
        buttonTitle: "일정 보기",
      });
    } catch {
      setKakaoFailed(true);
    }
  };

  return (
    <div className={BAND_ROW}>
      {KAKAO_APP_KEY && !kakaoFailed && (
        <button type="button" onClick={sendKakao} className={`${BAND_BUTTON} col-span-2 ${KAKAO_COLORS}`}>
          카톡 보내기
        </button>
      )}
      {nativeShare ? (
        <button type="button" onClick={() => shareNatively({ title, text: description, url: shareUrl() })} className={`${BAND_BUTTON} ${BAND_OUTLINE}`}>
          링크 공유
        </button>
      ) : (
        <CopyLinkButton className={`${BAND_BUTTON} ${BAND_OUTLINE}`} />
      )}
      <button
        type="button"
        onClick={() => window.open(googleCalendarUrl({ ...calendar, url: shareUrl() }), "_blank", "noopener")}
        className={`${BAND_BUTTON} ${BAND_OUTLINE}`}
      >
        캘린더에 추가
      </button>
    </div>
  );
}
