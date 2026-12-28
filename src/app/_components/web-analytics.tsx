"use client";

import { useSyncExternalStore } from "react";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/**
 * 방문 통계를 모으기 시작하는 때 — 개인정보처리방침에 적은 시행일(2027년 1월 4일)과 같다.
 * 방침은 바뀌기 7일 전에 알린다고 약속했으니, 그 전에 배포돼도 이 날 전에는 아무것도 보내지 않는다.
 */
const STARTS_AT = Date.parse("2027-01-04T00:00:00+09:00");

/**
 * 주소의 조건(?…)과 조각(#…)은 보내지 않는다.
 * 「내 위치로」를 누르면 줄인 좌표가 `?from=here:위도,경도` 로 주소에 들어가는데, 통계에는 어느 화면인지만 있으면 된다.
 */
export function withoutQuery(event: BeforeSendEvent): BeforeSendEvent {
  return { ...event, url: event.url.split(/[?#]/)[0] };
}

/** 서버와 첫 그림에서는 꺼 두고, 붙은 뒤 날짜를 본다 — 미리 만들어 둔 화면에 「지금」이 섞이지 않게 */
const useStarted = () =>
  useSyncExternalStore(
    () => () => {},
    () => Date.now() >= STARTS_AT,
    () => false,
  );

/** Vercel Web Analytics — 쿠키 없이 화면 조회만 센다. 어느 단계에서 사람들이 떠나는지 보려고 붙였다 */
export function WebAnalytics() {
  return useStarted() ? <Analytics beforeSend={withoutQuery} /> : null;
}
