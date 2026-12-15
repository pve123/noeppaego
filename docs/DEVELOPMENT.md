# 개발 안내

뇌빼고를 내 컴퓨터에서 실행하고 고치고 배포할 때 필요한 것을 적는다. 운영 주소는 https://noeppaego.com 이다.

기능과 규칙은 [`PRD.md`](PRD.md)에 있고 코드 구조와 데이터 흐름과 바깥 서비스는 [`ARCHITECTURE.md`](ARCHITECTURE.md)에 있다. 앱을 쓰는 사람을 위한 짧은 소개는 [`README.md`](../README.md)에 있다.

## 스택

- Next.js 16 App Router 와 Turbopack, `use cache`
- React 19 와 Tailwind CSS 4
- Drizzle ORM 과 Postgres
- Vitest
- Vercel 서울 리전 `icn1`

## 로컬에서 실행

Node 24 이상이 필요하다.

```bash
cp .env.example .env.local     # 아래 「환경변수」를 채운다
docker run -d --name holiday-trip-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=holiday_trip -p 54329:5432 postgres:17-alpine
npm install
npm run db:migrate             # .env.local 의 DATABASE_URL 에 스키마를 만든다
npm run dev                    # http://localhost:3000
```

DB 없이도 날짜와 갈 곳과 일정 화면은 뜬다. 로그인과 저장과 찜만 DB를 쓴다. Docker 를 다시 켰거나 맥을 재시작해서 DB 컨테이너가 멈췄다면 `docker start holiday-trip-db` 로 다시 켠다.

비 오는 날 화면은 실제 예보가 있어야 보인다. `.env.local` 에 `WEATHER_PREVIEW=mixed` 나 `WEATHER_PREVIEW=rain` 을 넣고 dev 서버를 다시 켜면 기상청 대신 가짜 날씨로 채운다. Vercel 에서는 이 값을 무시한다.

## 환경변수

로컬은 `.env.local` 에 넣고 배포는 Vercel 프로젝트의 Environment Variables 에 넣는다. `.env*` 는 `.gitignore` 에 있으니 키 값은 커밋하지 않는다.

| 이름 | 필요할 때 | 쓰임 |
|---|---|---|
| `DATA_GO_KR_SERVICE_KEY` | 항상 | 공공데이터포털 일반 인증키. 코드가 URL 인코딩을 하므로 「Decoding」 키를 넣는다. |
| `NEXT_PUBLIC_KAKAO_MAP_KEY` | 항상 | 카카오 JavaScript 키. 지도와 카카오톡 공유에 같이 쓴다. 브라우저에 공개되므로 카카오 콘솔에서 사이트 도메인을 제한한다. |
| `KAKAO_REST_API_KEY` | 선택 | 카카오 REST 키. 맛집과 카페 찾기, 차 이동 시간, 로그인에 쓴다. 없으면 맛집과 카페는 관광공사 음식점으로 찾고 이동은 직선 거리로만 보여 주며 로그인 버튼을 숨긴다. |
| `KAKAO_CLIENT_SECRET` | 로그인 | 카카오 콘솔 「보안 → Client Secret」. |
| `AUTH_SECRET` | 로그인 | 세션 쿠키 서명 키. `openssl rand -base64 32` 로 만든 32자 이상의 무작위 값이다. 없으면 로그인 버튼을 숨긴다. |
| `DATABASE_URL` | 저장 | Postgres 주소. 운영은 Vercel Storage 의 Neon 이 넣어 준다. |
| `OPENAI_API_KEY` | 선택 | 하루 소개 글. 서버에서만 쓰고 OpenAI 대시보드에서 월 사용 한도를 걸어 둔다. |
| `WEATHER_PREVIEW` | 로컬 전용 | `rain` 이나 `mixed`. 위 「로컬에서 실행」을 본다. |

카카오 콘솔에는 두 가지를 등록한다. 둘 다 로컬 주소 `http://localhost:3000` 과 운영 주소를 같이 넣는다.

- 「플랫폼 → Web → 사이트 도메인」에 등록한 도메인에서만 지도가 뜨고 카카오톡 공유가 보내진다.
- 로그인 Redirect URI 는 `<사이트 주소>/api/auth/kakao/callback` 이다. 받는 정보는 필수 동의로 받는 회원 번호와 닉네임뿐이다.

## 검사

```bash
npm run typecheck   # 라우트 타입 생성 + tsc
npm run lint        # ESLint(레이어 의존 규칙 포함)
npm test            # Vitest(도메인·유스케이스)
```

DB 스키마는 `src/shared/db/schema.ts` 에 있다. 바꾸면 `npm run db:generate` 로 `drizzle/` 에 마이그레이션을 만들고 `npm run db:migrate` 로 적용한다. 운영 DB 인 Neon 에 적용할 때는 그 주소를 `DATABASE_URL` 로 넣고 같은 명령을 돌린다.

## 지키는 것

- 인증키는 서버에서만 쓴다. 공공데이터 URL 에는 키가 들어가므로 URL 과 에러 메시지를 로그에 남기지 않는다.
- `use cache` 함수는 실패를 던지지 않고 값으로 돌려준다. 던진 에러는 캐시 경계를 넘으면서 종류와 메시지를 잃기 때문이다.
- 바깥 API 가 실패해도 화면은 뜨고 그 정보만 빠진다. 저장하다 실패하면 일정 화면으로 돌아가 다시 저장하라고 알린다.
- 로그인이나 저장 뒤에 돌아갈 주소는 우리 사이트 안의 경로만 받는다. 이 검사는 `safeNext` 가 한다.
- 저장이나 찜 전에 계정이 아직 있는지 본다. 다른 기기에서 탈퇴한 세션은 끝내고 다시 로그인하게 한다.
- 카카오 검색과 길찾기 결과는 저장하지 않는다. 이유와 캐시 기준은 `ARCHITECTURE.md` 5.3에 있다.
- 날짜는 `2026.12.25(금)` 처럼 쓴다. 화면 문구는 해요체로 쓰고 줄표나 쉼표나 가운뎃점 대신 조사로 이으며, 조사 고르기는 `shared/kernel/korean` 이 돕는다.

## 안드로이드 앱

`android/` 는 운영 사이트를 감싸는 TWA(Trusted Web Activity) 프로젝트다. Bubblewrap 으로 만들었고 설정은 `android/twa-manifest.json` 에 있으며 패키지는 `com.hosunglee.holidaytrip` 이다. 화면은 웹과 같아서 웹을 배포하면 앱도 바뀐다.

- 앱이 주소창 없이 열리려면 `public/.well-known/assetlinks.json` 에 서명 키 지문이 있어야 한다. Play 앱 서명을 쓰면 Play Console 의 앱 서명 키 SHA-256 도 넣는다.
- 서명 키(keystore)는 저장소 밖에 두고 커밋하지 않는다.
- 스토어 등록 이미지와 스크린샷은 `store/` 에 있다.
