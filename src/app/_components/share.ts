"use client";

import { useBrowserValue } from "./use-browser-value";

/** 지도와 같은 카카오 JavaScript 키 — 카카오 개발자 콘솔 「플랫폼 > Web」에 사이트 도메인이 등록돼 있어야 보내진다 */
export const KAKAO_APP_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;
const SDK_URL = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.3/kakao.min.js";
const SDK_INTEGRITY = "sha384-oroumrnFVE0xtgqyDZJARgERibXg2C28380uaUZz2kHDS5CR7tu20eGiOU6GkTpy";

/** 카카오 버튼 색 — 카카오 디자인 가이드의 노랑과 글자색 */
export const KAKAO_COLORS = "bg-[#fee500] text-[#191919]";

type KakaoShareSdk = {
  isInitialized(): boolean;
  init(key: string): void;
  Share: { sendDefault(settings: object): void };
};

let sdk: Promise<KakaoShareSdk> | undefined;

/** 카카오 SDK 는 「카톡 보내기」를 처음 누를 때 한 번만 불러온다 */
function loadShareSdk(): Promise<KakaoShareSdk> {
  sdk ??= new Promise<KakaoShareSdk>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.integrity = SDK_INTEGRITY;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      const kakao = (window as unknown as { Kakao?: KakaoShareSdk }).Kakao;
      if (!kakao || !KAKAO_APP_KEY) return reject(new Error("카카오 SDK 없음"));
      if (!kakao.isInitialized()) kakao.init(KAKAO_APP_KEY);
      resolve(kakao);
    };
    script.onerror = () => reject(new Error("카카오 SDK 를 불러오지 못함"));
    document.head.append(script);
  }).catch((e) => {
    sdk = undefined; // 다음에 누르면 다시 시도
    throw e;
  });
  return sdk;
}

/** 카톡으로 보낼 카드 — 그림(1200×630) 아래 제목과 설명, 버튼 하나 */
type KakaoFeed = { title: string; description: string; url: string; imageUrl: string; buttonTitle: string };

/** 카톡 보내기 창을 연다. SDK 를 못 불러오면 던진다 — 부르는 쪽이 버튼을 숨긴다 */
export async function sendKakaoFeed({ title, description, url, imageUrl, buttonTitle }: KakaoFeed): Promise<void> {
  const kakao = await loadShareSdk();
  const link = { mobileWebUrl: url, webUrl: url };
  kakao.Share.sendDefault({
    objectType: "feed",
    content: { title, description, imageUrl, imageWidth: 1200, imageHeight: 630, link },
    buttons: [{ title: buttonTitle, link }],
  });
}

/** 휴대폰 공유 창(navigator.share)이 있는가 — 서버와 첫 그림에서는 없다고 본다 */
export const useCanShare = () => useBrowserValue(() => typeof navigator.share === "function", false);

/** 휴대폰 공유 창을 연다 */
export async function shareNatively(data: { title: string; text: string; url: string }): Promise<void> {
  try {
    await navigator.share(data);
  } catch {
    // 사용자가 공유 창을 닫았다 — 할 일 없음
  }
}
