"use client";

import { useState } from "react";

/** 「복사했어요」를 보여 주는 시간 */
const COPIED_MS = 2000;

/**
 * 글자를 복사하고 잠깐 「복사했어요」를 보여 주는 버튼의 상태.
 * 복사가 막힌 브라우저(권한 없음, 오래된 브라우저)에서는 직접 복사하도록 창을 띄운다.
 * @returns [방금 복사했는가, 복사하기(복사할 글, 막혔을 때 창에 쓸 안내)]
 */
export function useCopied(): [copied: boolean, copy: (text: string, promptMessage?: string) => Promise<void>] {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string, promptMessage = "이 주소를 복사해 주세요") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      prompt(promptMessage, text);
    }
  };
  return [copied, copy];
}
