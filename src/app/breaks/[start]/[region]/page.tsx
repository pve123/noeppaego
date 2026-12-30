import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CalendarDate, findLongBreak, type LongBreakView } from "@/contexts/calendar";
import { aiSummariesOn, daySummariesOf, planItinerary, type ItineraryView } from "@/contexts/itinerary";
import { rangeText, breakLabel, openHoursNotice } from "@/shared/kernel/korean";
import { ISO_DATE } from "@/shared/kernel/travel-window";
import { PublicDataError } from "@/shared/public-data/public-data";
import { currentUser } from "@/shared/auth/session";
import { SaveBar, SaveCard } from "../../../_components/save-cta";
import { DaySummary, DaySummarySkeleton, ItineraryDay } from "../../../_components/itinerary-day";
import { itineraryHref, parsePicks, REGION_CODE, type Picks } from "../../../_components/itinerary-href";
import { ItineraryMap } from "../../../_components/itinerary-map";
import { mapDaysOf } from "../../../_components/map-days";
import { Notice } from "../../../_components/notice";
import { PageBand } from "../../../_components/page-band";
import { RevealSuspense } from "../../../_components/reveal";
import { ItinerarySkeleton } from "../../../_components/skeletons";
import { SiteFooter, SiteHeader, SiteNotice } from "../../../_components/site-header";
import { SourceError } from "../../../_components/source-error";
import { Steps } from "../../../_components/steps";
import { parsePrefs, prefsEntries } from "../../../_components/trip-prefs";
import { TripPrefsSheet } from "../../../_components/trip-prefs-sheet";

export const metadata: Metadata = {
  title: "여행 일정 | 뇌빼고",
  // 사람마다 다른 일정이라 검색에 올리지 않고, 「바꾸기」 링크도 따라가지 않게 한다(robots.ts·proxy.ts 참고)
  robots: { index: false, follow: false },
};

/** 칸 하나를 바꾼(placeId 가 없으면 되돌린) 뒤의 바꾼 칸들 — 다른 칸에서 바꾼 것은 그대로 둔다 */
function picksAfterChange(picks: Picks, slotKey: string, placeId?: string): Picks {
  const others = Object.fromEntries(Object.entries(picks).filter(([key]) => key !== slotKey));
  return placeId ? { ...others, [slotKey]: placeId } : others;
}

export default function ItineraryPage({ params, searchParams }: PageProps<"/breaks/[start]/[region]">) {
  return (
    <>
      <SiteHeader />
      <SiteNotice />
      <main>
        <RevealSuspense fallback={<ItinerarySkeleton />}>
          <Itinerary params={params} searchParams={searchParams} />
        </RevealSuspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function Itinerary({ params, searchParams }: PageProps<"/breaks/[start]/[region]">) {
  const { start, region } = await params;
  const query = await searchParams;
  const picks = parsePicks(query.pick);
  const prefs = parsePrefs(query);
  const prefsQuery = prefsEntries(prefs);
  const saveFailed = query.save === "failed";
  const base = `/breaks/${start}/${region}`;
  if (!ISO_DATE.test(start) || !REGION_CODE.test(region)) notFound();
  await connection(); // 「오늘」은 요청 시각 기준
  const today = CalendarDate.todayIn("Asia/Seoul", new Date());

  let longBreak: LongBreakView | undefined;
  let plan: ItineraryView | undefined;
  try {
    longBreak = await findLongBreak({ start: CalendarDate.of(start), today });
    if (!longBreak) notFound();
    plan = await planItinerary({
      start: longBreak.base.startIso,
      end: longBreak.base.endIso,
      regionCode: region,
      today: today.iso,
      picks,
      prefs,
    });
  } catch (e) {
    if (e instanceof PublicDataError) return <SourceError subject="여행 정보" failure={e.failure} code={e.code} back={{ href: "/#breaks", label: "연휴 목록 보기" }} />;
    throw e;
  }
  if (!plan) notFound();

  const loggedIn = Boolean(await currentUser());
  const prefsOnly = itineraryHref(base, prefsQuery, {});
  const saveTarget = { start, region, picks, prefs: new URLSearchParams(prefsQuery).toString(), here: itineraryHref(base, prefsQuery, picks) };

  // 소개 글은 기다리지 않는다 — 날마다 Suspense 로 늦게 채운다(호출은 한 번).
  // 사용자가 바꾸거나 취향을 고른 일정에는 붙이지 않는다 — 바꿀 때마다 부르면 조합 수만큼 비용이 는다.
  // 키를 빼 AI 를 꺼 두었으면 자리(「AI가 소개를 쓰는 중」)와 안내도 그리지 않는다
  const ai = aiSummariesOn();
  const summaries = daySummariesOf(plan);
  const noWeather = plan.days.every((d) => !d.weather);

  const mapDays = mapDaysOf(plan.days);

  return (
    <>
      <Steps current={3} hrefs={["/#breaks", `/breaks/${start}`]} />
      <PageBand
        eyebrow={breakLabel(longBreak.title)}
        title={`${plan.regionName} ${plan.lengthLabel}`}
        sub={
          <>
            {rangeText(plan.startLabel, plan.endLabel)} 일정이에요.
            <br />
            가까운 곳끼리 이어서 짰어요.
          </>
        }
      />

      <div className="mx-auto max-w-6xl px-4 pb-28 pt-10 sm:px-6 sm:pb-10">
        <div className="mb-8 grid gap-5 lg:grid-cols-2">
          <TripPrefsSheet
            base={base}
            prefs={prefs}
            hasPicks={Object.keys(picks).length > 0}
          />
          <SaveCard loggedIn={loggedIn} target={saveTarget} />
        </div>
        <div className="mb-8 space-y-3">
          {saveFailed && <Notice tone="highlight">여행 정보를 잠깐 불러오지 못해 저장하지 못했어요. 잠시 뒤 다시 저장해 주세요.</Notice>}
          {plan.customized && (
            <Notice
              tone="highlight"
              action={
                <Link
                  href={prefsOnly}
                  scroll={false}
                  className="inline-flex h-10 items-center rounded-full border border-ink/15 bg-surface px-4 font-display"
                >
                  처음 일정으로
                </Link>
              }
            >
              {ai ? "직접 바꾼 칸이 있어요. 바꾼 일정에는 AI 소개가 붙지 않아요." : "직접 바꾼 칸이 있어요."}
            </Notice>
          )}
          {/* 카카오 장소 정보에는 영업시간이 없다 — 가기 전에 확인하게 한 번 알린다(연휴면 쉬는 곳이 많다는 까닭을 붙인다).
              날씨 안내와 한 상자에 둬 1일차가 덜 밀리게 한다 */}
          <Notice>
            <span className="block">{openHoursNotice(longBreak.kind === "weekend")}</span>
            {noWeather && <span className="mt-1 block font-medium text-muted">날씨는 출발 10일 전부터 일정에 반영해요.</span>}
          </Notice>
        </div>

        <div className="space-y-12">
          {plan.days.map((day, i) => (
            <ItineraryDay
              key={day.dayNumber}
              dayCount={plan.days.length}
              day={day}
              hrefFor={(slotKey, placeId) => itineraryHref(base, prefsQuery, picksAfterChange(picks, slotKey, placeId))}
              summary={
                ai && (
                  <Suspense fallback={<DaySummarySkeleton />}>
                    <DaySummary summaries={summaries} index={i} />
                  </Suspense>
                )
              }
            />
          ))}
        </div>

        <div className="mt-14">
          <ItineraryMap days={mapDays} regionName={plan.regionName} />
        </div>
      </div>
      <SaveBar loggedIn={loggedIn} target={saveTarget} />
    </>
  );
}
