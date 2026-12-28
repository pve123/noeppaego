import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Jua, Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { AppIntro, AppIntroScript } from "./_components/app-intro";
import { ServiceWorker } from "./_components/service-worker";
import { InstallPrompt } from "./_components/install-prompt";
import { ScrollToTop } from "./_components/scroll-to-top";
import { TabBar } from "./_components/tab-bar";
import { WebAnalytics } from "./_components/web-analytics";

// 한글 글꼴은 subset 이 커서 미리 받지 않는다(preload: false) — 쓰는 글자만 그때 받는다.
const jua = Jua({ weight: "400", subsets: ["latin"], preload: false, variable: "--font-jua" });
const noto = Noto_Sans_KR({
  weight: ["400", "500", "700", "800"],
  subsets: ["latin"],
  preload: false,
  variable: "--font-noto",
});

const DESCRIPTION = "공휴일과 주말을 이어서 연차는 적게 쓰고 오래 쉬는 날을 찾아 드려요. 갈 곳과 하루 일정도 짜 드려요.";

export const metadata: Metadata = {
  metadataBase: new URL("https://noeppaego.com"),
  // Google Search Console 소유권 확인(https://noeppaego.com URL 접두어 속성) — 플레이 콘솔 「웹사이트」 확인에 쓴다. 공개돼도 되는 값이다
  verification: { google: "cgFlUnepjTHJc5Jf7VcyoqmJ_4qBqoEAsNK8Z_M-clI" },
  title: "뇌빼고",
  description: DESCRIPTION,
  openGraph: {
    title: "뇌빼고",
    siteName: "뇌빼고",
    description: DESCRIPTION,
    locale: "ko_KR",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "언제 떠나면 가장 길게 쉴까?" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export const viewport: Viewport = {
  // 주소창·상태바 색 — 화면 바탕(globals.css 의 --cream)과 같게, 어두운 화면이면 밤바다
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf5ec" },
    { media: "(prefers-color-scheme: dark)", color: "#1f3340" },
  ],
  // 밝은·어두운 화면을 둘 다 직접 그린다고 알린다 — 브라우저가 화면을 멋대로 어둡게 칠하지 않게
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning — 시작 애니메이션 스크립트가 그리기 전에 <html data-intro> 를 붙인다
    <html lang="ko" className={`${jua.variable} ${noto.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <AppIntroScript />
      </head>
      <body className="min-h-full overflow-x-hidden">
        <AppIntro />
        {children}
        <ServiceWorker />
        <WebAnalytics />
        {/* 주소(usePathname)를 읽어서 — 감싸지 않으면 페이지를 미리 만들어 두지 못한다 */}
        <Suspense>
          <InstallPrompt />
          <ScrollToTop />
          <TabBar />
        </Suspense>
      </body>
    </html>
  );
}
