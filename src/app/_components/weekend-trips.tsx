import { RememberedLink } from "./remembered-link";
import type { LongBreakView } from "@/contexts/calendar";
import { periodText } from "./break-text";

const WHEN_LABEL = { this: "이번 주말", next: "다음 주말" } as const;

/**
 * 첫 화면의 주말 여행 — 연휴가 멀어도 이번 주말과 다음 주말에 1박 2일로 다녀올 곳을 짜 준다.
 * 연휴에 이미 들어 있는 주말은 오지 않는다(위 「다음 연휴」와 아래 연휴 카드가 보여 준다). 둘 다 그러면 이 칸은 그리지 않는다.
 */
export function WeekendTrips({ weekends }: { weekends: LongBreakView[] }) {
  if (weekends.length === 0) return null;
  return (
    <section aria-labelledby="weekend-title" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <h2 id="weekend-title" className="font-display text-[clamp(26px,3.4vw,36px)] leading-tight">
        주말에 잠깐 다녀올까요?
      </h2>
      <p className="mt-1 text-[15px] text-muted">연휴가 아니어도 1박 2일 일정을 짜 드려요.</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {weekends.map((weekend) => (
          <li key={weekend.key} className="min-w-0">
            {/* 주마다 주소가 새로 생긴다 — 검색 로봇이 따라가 축제 조회를 늘리지 않게 nofollow */}
            <RememberedLink
              remember="origin"
              href={`/breaks/${weekend.key}`}
              rel="nofollow"
              className="group flex h-full items-center justify-between gap-4 rounded-3xl border border-ink/10 bg-surface px-5 py-4 shadow-pop transition-transform hover:-translate-y-1 focus-visible:-translate-y-1"
            >
              <span className="min-w-0">
                <span className="block font-display text-[22px] leading-tight">{weekend.when ? WHEN_LABEL[weekend.when] : weekend.title}</span>
                <span className="mt-1 block text-[15px] text-muted">{periodText(weekend.base)}</span>
              </span>
              <span className="shrink-0 font-display text-lg">
                갈 곳 보기 <span aria-hidden>→</span>
              </span>
            </RememberedLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
