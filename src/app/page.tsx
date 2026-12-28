import type { Metadata } from "next";
import { connection } from "next/server";
import { CalendarDate, findLongBreaks } from "@/contexts/calendar";
import { PublicDataError } from "@/shared/public-data/public-data";
import { BreakList } from "./_components/break-list";
import { BreaksSkeleton } from "./_components/skeletons";
import { Hero } from "./_components/hero";
import { HolidaySubscribe } from "./_components/holiday-subscribe";
import { LeavePlan, leaveOf } from "./_components/leave-plan";
import { RevealSuspense } from "./_components/reveal";
import { NextBreak } from "./_components/next-break";
import { WeekendTrips } from "./_components/weekend-trips";
import { SiteFooter, SiteHeader, SiteNotice } from "./_components/site-header";
import { SourceError } from "./_components/source-error";
import { YearTabs } from "./_components/year-tabs";
import { EMPTY_BOX } from "./_components/empty-box";

const SUMMARY_TAG = "inline-flex items-center gap-1.5 rounded-lg bg-ink/5 px-2.5 py-1 font-bold sm:gap-2 sm:px-3 sm:py-1.5";

/**
 * 연차 계획 링크(?leave=)를 메신저에 붙이면 미리보기 제목이 그 계획을 말하게 한다.
 * 숫자만 주소에서 읽는다 — 며칠 쉬는지는 여는 날에 따라 달라져서 제목에 넣지 않는다.
 */
export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const leave = leaveOf((await searchParams).leave);
  if (leave === undefined) return {};
  const title = `남은 연차 ${leave}개로 가장 길게 쉬기`;
  const description = "어느 연휴에 연차를 몇 개 쓰면 가장 오래 쉬는지 짜 드려요.";
  return {
    title: `${title} | 뇌빼고`,
    description,
    // openGraph 는 통째로 바뀐다 — 레이아웃의 이미지와 사이트 이름을 다시 적는다
    openGraph: {
      title,
      description,
      siteName: "뇌빼고",
      locale: "ko_KR",
      type: "website",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: "언제 떠나면 가장 길게 쉴까?" }],
    },
  };
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <SiteHeader />
      <SiteNotice />
      <main>
        <Hero />
        <RevealSuspense fallback={<BreaksSkeleton />}>
          <Breaks searchParams={searchParams} />
        </RevealSuspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function Breaks({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { year, leave } = await searchParams;
  await connection(); // 「오늘」은 요청 시각 기준
  const today = CalendarDate.todayIn("Asia/Seoul", new Date());

  let view;
  try {
    view = await findLongBreaks({ year: Number(year) || undefined, today, leave: leaveOf(leave) });
  } catch (e) {
    if (e instanceof PublicDataError) return <SourceError subject="공휴일 정보" failure={e.failure} code={e.code} />;
    throw e;
  }

  return (
    <>
      {/* 첫 화면 버튼과 앱 바로가기가 #next 로 온다 — 보여 줄 연휴가 없어도(내년 공휴일 발표 전) 갈 자리는 둔다 */}
      {!view.next && <div id="next" className="scroll-mt-4" />}
      {view.next && (
        <NextBreak
          item={view.next}
          upcomingLabel={view.year === today.year ? "다음 연휴까지" : `${view.year}년 첫 연휴까지`}
        />
      )}

      <WeekendTrips weekends={view.weekends} />

      <section id="breaks" aria-labelledby="all-breaks" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="all-breaks" className="font-display text-[clamp(30px,4vw,44px)] leading-tight">
            {view.year}년 연휴
          </h2>
          <YearTabs years={view.years} selected={view.year} />
        </div>
        {!view.notPublished && (
          <ul className="mt-4 flex flex-wrap gap-1.5 text-[14px] sm:gap-2 sm:text-[15px]">
            {/* 요약 숫자 — 버튼과 헷갈리지 않게 알약 대신 옅은 바탕의 네모 태그. 색은 날짜 칸과 같다 */}
            <li className={SUMMARY_TAG}>
              <span aria-hidden className="size-2.5 rounded-full bg-coral" />
              공휴일 {view.holidayCount}일
            </li>
            <li className={SUMMARY_TAG}>
              <span aria-hidden className="size-2.5 rounded-full bg-mint" />
              연차 없이 3일 이상 쉬는 연휴 {view.freeBreakCount}번
            </li>
          </ul>
        )}

        {view.notPublished ? (
          <p className={`mt-8 ${EMPTY_BOX} font-display text-[22px]`}>
            {view.year}년 공휴일은 아직 발표되지 않았어요. 보통 전년도 여름에 나와요.
          </p>
        ) : (
          <>
            <LeavePlan year={view.year} plan={view.leavePlan} />
            <BreakList breaks={view.breaks} nextYear={view.years.at(-1)!} />
            <HolidaySubscribe />
          </>
        )}
      </section>
    </>
  );
}
