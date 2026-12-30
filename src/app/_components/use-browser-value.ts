"use client";

import { useSyncExternalStore } from "react";

/** 보는 동안 바뀌지 않는 값이라 구독할 것이 없다 */
const neverChanges = () => () => {};

/**
 * 브라우저에서만 알 수 있는 값(기기, 저장소, 지금 시각) — 서버와 첫 그림에서는 serverValue 를 쓰고, 붙은 뒤 read 로 읽는다.
 * 서버가 그린 화면과 첫 그림이 같아야 해서 처음부터 읽지 않는다.
 * read 는 같은 값이면 같은 것을 돌려줘야 한다(글자·숫자·참거짓) — 매번 새 객체를 만들면 끝없이 다시 그린다.
 */
export function useBrowserValue<T>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(neverChanges, read, () => serverValue);
}
