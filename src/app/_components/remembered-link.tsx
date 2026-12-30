"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { appendQuery } from "@/shared/kernel/url";
import { rememberedQuery } from "./remembered";
import { useBrowserValue } from "./use-browser-value";

/**
 * 기억한 선택을 주소에 미리 붙이는 링크 — 갈 곳 화면에는 마지막 출발 도시(origin), 일정 화면에는 마지막 여행 취향(prefs).
 * 서버와 첫 그림에서는 그냥 주소고, 붙은 뒤에 기억한 값을 읽어 붙인다(서버는 브라우저 저장소를 모른다).
 */
export function RememberedLink({ href, remember, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string; remember: "origin" | "prefs" }) {
  const query = useBrowserValue(() => rememberedQuery(remember), "");
  return <Link href={appendQuery(href, query)} {...rest} />;
}
