import type { BreakOptionView, LeavePlanView } from "@/contexts/calendar";
import { joinWithAnd, rangeText } from "@/shared/kernel/korean";
import { CalendarIcon } from "./icons";

/** `2026.01.02(금)` → `01.02(금)` — 같은 해 안에서는 연도를 한 번만 쓴다 */
const withoutYear = (label: string) => label.replace(/^\d{4}\./, "");

/** 「2026.12.25(금)부터 12.27(일)까지」 — 끝날이 같은 해면 연도를 뺀다(해를 넘기면 그대로) */
export function periodText(option: BreakOptionView): string {
  const sameYear = option.startIso.slice(0, 4) === option.endIso.slice(0, 4);
  return rangeText(option.startLabel, sameYear ? withoutYear(option.endLabel) : option.endLabel);
}

/**
 * 기간 줄 — 달력 아이콘과 굵은 글씨로 「언제」를 먼저 읽히게. 색은 놓인 바탕을 따른다(currentColor).
 * 연차 줄(LeaveLine)과 같은 높이·간격으로 위아래 짝을 맞춘다.
 */
export function PeriodLine({ option, className = "" }: { option: BreakOptionView; className?: string }) {
  return (
    <p className={`flex items-center gap-2 font-bold ${className}`}>
      <CalendarIcon className="size-[18px] shrink-0" />
      {periodText(option)}
    </p>
  );
}

/**
 * 연차 줄 — 문장 대신 태그로 먼저 보여 준다: [연차 없이 쉬어요] 또는 [연차 1일] 01.02(금).
 * 태그 색은 날짜 칸(DayStrip)과 같다 — 연차는 노랑, 연차 없음은 민트.
 */
export function LeaveLine({ option, className = "" }: { option: BreakOptionView; className?: string }) {
  // 버튼(알약)과 헷갈리지 않게 네모 태그 — 누를 수 없는 정보다
  const badge = "shrink-0 rounded-md px-2 py-0.5 text-[13px] font-bold text-ink";
  if (option.leaveCount === 0) {
    return (
      <p className={`flex items-center ${className}`}>
        <span className={`${badge} bg-mint`}>연차 없이 쉬어요</span>
      </p>
    );
  }
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${className}`}>
      <span className={`${badge} bg-yellow`}>연차 {option.leaveCount}일</span>
      <span>{joinWithAnd(option.leaveLabels.map(withoutYear))}</span>
    </p>
  );
}

/**
 * 연차 계획을 보낼 때 쓰는 제목과 설명 — 화면의 결과 문장과 같은 말로.
 * 「연차 6개로 연휴 47일 쉬어요」, 연차를 하나도 안 쓰면 「연차 없이 연휴 30일 쉬어요」.
 */
export function leaveShareText(year: number, plan: Pick<LeavePlanView, "leave" | "used" | "totalDays">): { title: string; description: string } {
  const how = plan.used > 0 ? `연차 ${plan.used}개로` : "연차 없이";
  return {
    title: `${how} 연휴 ${plan.totalDays}일 쉬어요`,
    description: `${year}년 남은 연차 ${plan.leave}개를 어느 연휴에 쓰면 가장 길게 쉬는지 짜 봤어요.`,
  };
}
