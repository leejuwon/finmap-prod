# FinMap P1 핵심 URL 색인 공백과 사이트맵 502 진단

2026-12-12 KST · 읽기 전용 · URL-prefix 속성 `https://www.finmaphub.com/`

## 결론

세 대상 모두 **Google에 색인된 출발 페이지 두 곳 이상**의 공개 초기 HTML에서 직접 링크를 확인했다. 현재 링크가 크롤 가능한 형태라는 직접 증거다. Google이 이전 크롤에서도 같은 링크를 봤는지, 해당 링크를 실제 발견 경로로 사용했는지는 미확인이다.

| 대상 | 판정 | 근거와 한계 |
| --- | --- | --- |
| `/tools/dsr-ltv-calculator` | **`INDEXING_NOT_SELECTED_BY_GOOGLE`** | 기존 저장 색인에서 크롤링됨·현재 미색인. HTML 본문·직접 링크·자기 canonical이 있고 차단을 발견하지 못했다. Google의 구체적인 미선택 사유는 미확인이다. |
| `/tools/home-buying-budget-calculator` | **`INSUFFICIENT_EVIDENCE`** | 기존 저장 색인에서는 Google이 URL을 알 수 없다. 현재 색인된 허브와 금융 글에 초기 HTML 링크가 있고 공개 XML에도 포함돼 있어 현재 발견 경로가 약하다는 판정은 유보한다. |
| `/market/indices` | **`RENDERED_CONTENT_REVIEW_REQUIRED`** | 저장 색인에서는 크롤링됨·현재 미색인. 초기 HTML에 KOSPI 소개가 있으나 핵심 데이터·해석·관련 링크가 초기 HTML에 없고 JS와 API에 의존한다. Google 렌더링 실패나 색인 인과관계는 미확인이다. |
| XML 사이트맵 4개 | **502 관측 확인 · 실패 계층 미확인** | 22:31 KST 첫 묶음에서 502, 22:33경 재조회에서 XML 200. 첫 502에는 Ray ID·실패 헤더·본문 원본이 남아 있지 않다. |

현재 표본에서 `TECHNICAL_BLOCK_CONFIRMED` 또는 `DISCOVERY_PATH_WEAK`로 판정한 URL은 없다. 초기 HTML의 시장 콘텐츠 제한과 실측 데이터 날짜 차이는 지금 확인된 사실이다. 2026년 9월의 노출 감소나 사이트맵 502의 원인으로 연결할 증거는 없다. [선행 진단](finmap-gsc-visibility-diagnosis-2026-09-to-11.md) · [기존 HTTP·Google 저장 색인 원자료](finmap-gsc-root-cause-evidence.json)

## 방법과 증거 시점

- 12/12 **22:55 KST 시작**. 15개 공개 HTML URL, `robots.txt`, 자식 XML 1개를 각 1회 GET했다. JavaScript를 실행하지 않고 네트워크 최초 HTML을 파싱했다. 링크는 실제 `<a href>`만 인정했고 정확한 KO URL·문맥 위치를 비교했다. 영문 3개는 reciprocal hreflang 검사에 사용했다. [Google의 크롤 가능한 링크 기준](https://developers.google.com/search/docs/crawling-indexing/links-crawlable)
- 시장 화면의 공개 읽기용 `dashboard`·`grade-stats` 응답을 표본 확인했다. 최신 행과 기본 선택 행을 구별하려고 `dashboard`의 날짜 필드만 한 번 더 대조했다. 브라우저 전체 렌더링, ETF 패널, Googlebot의 API 요청은 확인하지 않았다.
- 대상 3개의 Google 상태는 **22:34 KST 선행 진단의 저장 색인**을 인용했다. 추가 GSC 호출은 **22:57 KST 출발 페이지 여섯 개**의 저장 색인 판정에 한정했다. 대상 3개와 등록 사이트맵 API는 재조회하지 않았다. 색인 요청이나 사이트맵 제출도 하지 않았다. [Google URL Inspection API](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect)

## 발견 경로

다음 수는 초기 HTML의 정확한 목적지 `href` 개수다. 동일 페이지 내의 반복 링크가 포함되므로 발견 경로의 독립성은 출발 페이지 수로 판단했다.

| 출발 페이지 | Google 저장 색인 · 마지막 크롤 UTC | DSR | 구매 예산 | 시장지수 | 초기 HTML 위치 |
| --- | --- | ---: | ---: | ---: | --- |
| [홈](https://www.finmaphub.com/) | 색인됨 · 11/30 21:05 | 0 | 0 | 0 | 메인 탐색에 `/tools`와 `/market` 링크 각 1개. 대상은 허브를 통해 두 단계 |
| [계산기 허브](https://www.finmaphub.com/tools) | 색인됨 · 11/30 04:02 | 1 | 1 | 0 | 본문 카드 |
| [DSR 40% 연봉별 한도 글](https://www.finmaphub.com/posts/personalFinance/dsr-40-income-loan-limit-table) | 색인됨 · 10/28 05:01 | 8 | 2 | 0 | 본문 텍스트·CTA·도구 카드 |
| [아파트 구매 계산기 가이드](https://www.finmaphub.com/posts/personalFinance/apartment-buying-calculator-guide) | 발견됨·현재 미색인 · 크롤일 미제공 | 4 | 4 | 0 | 본문 링크·CTA·도구 카드. 색인된 출발 페이지 수에서는 제외 |
| [시장 허브](https://www.finmaphub.com/market) | 색인됨 · 12/12 08:14 | 0 | 0 | 1 | 본문 시장 데이터 카드 |
| [달러인덱스 글](https://www.finmaphub.com/posts/investingInfo/dxy-dollar-index-basics) | 색인됨 · 10/15 20:13 | 0 | 0 | 1 | 본문 환율 문맥 |
| [아파트 대시보드 로드맵](https://www.finmaphub.com/posts/personalFinance/apt-dashboard-home-goal-roadmap) | 이번 표본의 색인 상태 미조회 | 3 | 0 | 0 | 본문과 관련 도구 |
| [채권 ETF·듀레이션 글](https://www.finmaphub.com/posts/investingInfo/bond-etf-duration-drives-returns) | 이번 표본의 색인 상태 미조회 | 0 | 0 | 1 | 본문 TNX 문맥 |

HTML 문서목록은 `/tools`로 연결되며 대상 직링크는 이 표본에서 발견하지 못했다. DSR↔구매 예산의 본문 링크는 양방향으로 각각 3개였다. 두 목적지의 기존 저장 색인 상태를 고려해 서로를 색인된 출발점으로 세지 않았다. 홈페이지 직링크를 추가해야 할 정도의 발견 경로 부족은 관측되지 않았다.

## URL별 렌더링 및 색인 조건

### DSR/LTV

- **정상 확인** — KO 공개 GET 200, 리디렉션 없음, 자기 canonical 1개, HTTP·HTML noindex 미관측, KO/EN 자기 canonical과 양방향 hreflang 확인. 자식 XML `<loc>`에 KO/EN 모두 포함. 기존 Google 저장 기록은 robots 허용·fetch 성공, Google canonical과 사이트 canonical이 일치하며 마지막 크롤은 **2026-06-04 14:23 UTC**다.
- **초기 HTML** — 입력 10개와 예시 표 2개, DSR 기준 월상환·대출 한도 설명, 예시와 FAQ를 확인했다. 폼을 조작하지 않아도 도구가 풀려는 문제와 계산 전제가 보인다.
- **문제 후보 및 근거 수준** — 현재 미색인은 직접 증거다. 6월 이후 재크롤이 왜 잡히지 않았는지, 과거 저장 HTML이 현재와 같았는지는 미확인이다. Googlebot 로그와 저장 Inspection의 발견·참조 페이지를 먼저 확인한다. 현 표본은 FAQ·링크·canonical을 수정할 근거를 제공하지 않는다. [라이브 DSR/LTV](https://www.finmaphub.com/tools/dsr-ltv-calculator)

### 주택 구매 예산

- **정상 확인** — KO/EN 200, 각각 자기 canonical, 양방향 hreflang, noindex 미관측, 자식 XML `<loc>`에 포함. 기존 Google 저장 Inspection은 **URL 미인지**이고 마지막 크롤 및 Google canonical은 미제공이다. 저장 응답에서 sitemap이 비어 있는 것과 공개 XML의 현재 포함은 서로 다른 증거다.
- **초기 HTML** — 입력 10개, 예시 표 1개. 보유·예비 현금, 거래 부대비용, 현금 부족 여부와 살 수 있는 가격대 설명이 응답에 있었다. 계산기 가이드가 미색인이어도 별도의 색인된 허브와 DSR 40% 글이 직링크를 제공한다.
- **유사성 검토** — 두 계산기는 같은 `DsrLtvCalculator`를 쓰며 일부 필드·출력이 겹친다. 소스는 `variant="dsrLtv"`와 `variant="homeBuying"`을 구분하며 실제 KO HTML에서도 DSR은 대출 한도, 구매 예산은 거래 비용 차감 후 필요한 현금을 먼저 설명한다. Google의 중복 선택을 보여주는 기록은 없다. 발견·크롤 기록을 확인하기 전 두 페이지의 병합이나 canonical 변경을 보류한다. [라이브 주택 구매 예산](https://www.finmaphub.com/tools/home-buying-budget-calculator)

### 시장지수

- **정상 확인** — KO/EN 200, 리디렉션 없음, 각각 자기 canonical, 양방향 hreflang, noindex 미관측, 자식 XML에 포함. 기존 Google 저장 기록에서 robots 허용, fetch 성공, 두 canonical 일치, 마지막 크롤 **2026-09-24 17:47 UTC**를 확인했다. 이 시각은 색인에서 제외된 시각을 의미하지 않는다.
- **직접 확인한 초기 HTML 제한** — KO 본문에 H1, KOSPI 가격·성장 등급과 유사 과거 사례를 설명하는 **1개 문단**, 날짜 입력 및 로딩 문구가 있었다. H2·표·유사 사례·관련 금융 글 링크는 없었으며 본문의 사이트 내부 링크는 시장 허브로 가는 **1개**였다. EN도 같은 형태였다. 본문이 완전히 비어 있지는 않으나 검색 엔진이 JS 실행 전 사용할 수 있는 내용은 제한적이다.
- **소스에서 확인한 의존성** — `pages/market/indices.js`의 `useEffect`가 dashboard와 등급 통계를 차례로 읽는다. 결과 영역과 `RELATED_LINKS` 4개는 `!loading && !error && dashboard` 분기 안에 있다. 두 주요 API 중 하나가 실패하면 catch에서 dashboard를 비워 결과와 관련 링크가 함께 사라질 수 있다. 이 동작 경로를 소스에서 확인했으며 실제 장애를 재현하지는 않았다.
- **현재 데이터 표본** — dashboard와 주요 등급 통계는 각각 200·`ok:true`. 선택일 10/09, 지표 8개, 해당 등급 표본 4건이다. 추가 조회의 `latestDate=2026-12-11`, `latestUsableDate=2026-10-09`, `date=2026-10-09`는 **기본 표시일이 최신 행 날짜보다 63일 앞선다**는 것을 보여준다. 기본 조회는 유효 등급과 전일종가·시가·종가가 있는 최신 행을 우선하는 소스와 부합한다. 어떤 조건이 이후 행에서 충족되지 않았는지와 원본·수집 파이프라인 원인은 별도 자료가 필요하다. [라이브 시장지수](https://www.finmaphub.com/market/indices) · [Google JavaScript 렌더링 설명](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)

소스 참조 · [시장 초기 로드 및 렌더링 분기](../../../pages/market/indices.js) · [최신 사용 가능 행 조건](../../../lib/stockIndexCore.js) · [DSR 라우트](../../../pages/tools/dsr-ltv-calculator.js) · [구매예산 라우트](../../../pages/tools/home-buying-budget-calculator.js)

## 사이트맵 502의 실패 계층

| 시각 KST · 2026-12-12 | 관측 | 증거 범위 |
| --- | --- | --- |
| 22:31:48 묶음 시작 | `/sitemap.xml`, `/sitemap-0.xml`, `/sitemap-ko.xml`, `/sitemap-en.xml` 모두 HTTP 502·HTML. 같은 묶음 `robots.txt`와 HTML 표본은 200 | URL별 정확한 실패 시각, 실패 Ray ID, `Server`, `cf-error-type`·`cf-error-origin`, 에러 본문 원본이 미보존 |
| 22:33:57 묶음 시작 | 네 경로 모두 200·XML. 전체·자식·KO·EN 각각 1·228·121·107개 loc. Cloudflare 성공 Ray ID가 있고 모두 HKG | 성공 요청의 정보이며 502 요청과 직접 매칭할 수 없음 |
| 22:34 GSC 저장 자료 | 등록 전체 XML·EN XML(`/en/sitemap.xml`) 모두 오류·경고 0. 마지막 다운로드는 각각 12/8·12/12 KST | 등록된 두 URL의 마지막 기록. 오류 묶음 시각의 Googlebot fetch 결과는 제공하지 않음 |
| 22:55 이후 후속 표본 | 자식 XML만 1회 추가 GET, 200·228 loc. 대상 3개의 KO/EN 포함 확인 | 자식 현재 정상 표본. 나머지 세 XML은 선행 기록 재사용 |

소스에서 `postbuild`가 XML을 정적 산출물로 생성하고, `web.js`는 `public`을 루트 정적으로 서빙하며, `proxy.js`는 XML·TXT를 일반 URL 정규화 전에 통과시킨다. 이 코드 경로에는 네 XML을 동적으로 DB에서 생성하거나 일괄 502로 응답하는 분기가 보이지 않는다. Git에서 확인할 수 있는 앱 설정으로는 당시 운영 배포본, 호스팅 프록시나 Cloudflare 캐시·Workers·Origin Rules 상태를 판정할 수 없다. 저장소의 PM2 선언에는 `finmap`과 `finmap-crawler`가 있지만 22:31의 운영 로그는 이 작업 환경에서 확인할 수 없었다.

**확정** · 일시적인 XML 502가 관측됐다. **미확정** · Cloudflare edge 자체 오류, 원본 프록시가 보낸 502, upstream 연결 실패, XML 요청 경로별 정책 또는 조사 클라이언트 경로 문제 중 어느 쪽인지는 증거가 부족하다. 회복 응답의 Cloudflare 헤더나 원본 상태 0만으로 실패 계층을 판정하지 않는다. [Cloudflare 502/504 분류](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-502-504/) · [Cloudflare 오류 진단 헤더](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-error-headers/) · [Edge·Origin 응답 비교](https://developers.cloudflare.com/speed/origin-analytics/)

### 운영 담당자가 확보할 로그

**2026-12-12 13:30–13:35 UTC / 22:30–22:35 KST**, 호스트 `www.finmaphub.com`, 위 XML 4개 경로를 먼저 필터링한다. 비교군은 동일 시각의 `/robots.txt`와 일반 HTML이다.

1. 기존 Cloudflare HTTP 요청 로그 또는 해당 기능의 내보내기가 있으면 `EdgeStartTimestamp`, `ClientRequestHost`, `ClientRequestPath` 또는 `ClientRequestURI`, `RayID`, `EdgeResponseStatus`, `OriginResponseStatus`, colo, cache 상태, `RequestSource`, 가용한 원본 연결·응답 시간을 대조한다. edge 502와 원본 502가 동일 요청으로 묶이는지 확인하고, 원본 상태가 0이면 요청이 실제 원본으로 향했는지와 캐시/Worker 등 경로를 같이 본다. 실패 응답이 다시 채집되면 `Date`, `Server`, `cf-ray`, `cf-error-type`, `cf-error-origin`, `content-type`도 보존한다. [Cloudflare HTTP 요청 로그 필드](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/zone/http_requests/)
2. 호스팅의 HTTP access/error 로그에서 같은 시간·경로를 찾고, 요청이 존재하면 상태·upstream 상태/시간·Ray ID가 있는지 확인한다. 같은 창의 PM2 앱 재시작·Next prepare 오류·프로세스 예외·기존 배포 시각을 대조한다. 운영에 Nginx 등을 쓴다는 사실이나 로그 위치를 가정하지 않고 호스팅 패널의 실제 경로를 사용한다. 아래는 **Combined 형식 access 로그**와 보존된 PM2 로그가 있을 때의 읽기 예시다.

```bash
# $ACCESS_LOG는 운영에서 확인한 access 로그 파일 경로
awk '$4 ~ /12\/Dec\/2026:(13|22):3[0-5]:/ &&
     (($4 ~ /:13:/ && $5 == "+0000]") || ($4 ~ /:22:/ && $5 == "+0900]")) &&
     $7 ~ /^\/(sitemap(-0|-ko|-en)?\.xml|robots\.txt)(\?|$)/ {
     split($7, path, "?")
     print $4, $5, path[1], $9
   }' "$ACCESS_LOG"

# 실제 PM2 로그에 타임스탬프가 붙고 해당 날짜가 보존된 경우
rg -n '2026-12-12[T ](13|22):3[0-5]:' "$APP_OUT_LOG" "$APP_ERROR_LOG"
```

마지막 명령은 운영 환경에서 필요한 행을 찾는 용도다. 보고서에는 예외 종류·시간·상태만 옮기고 자격증명·연결문자열·IP 등 원문 식별 정보는 제외한다. 당시 로그가 없으면 계층 미확인 판정을 유지한다.

## 수동 GSC 자료와 후속 우선순위

과거 사유별 Page Indexing과 Crawl Stats의 호스트/5xx 시계열은 **`MANUAL_GSC_DATA_REQUIRED`**다.

- **Page Indexing** — 크롤링됨·미색인, 발견됨·미색인, 서버 오류 5xx의 날짜별 그래프와 예시 URL. 전체 알려진 URL 및 제출 URL 범위를 표시한다.
- **Crawl Stats** — URL-prefix에 해당하는 호스트의 Host status, Server error(5xx), 응답 시간, robots 가져오기 문제와 제공되는 예시. 9월 날짜가 UI 기간 밖이면 이전 내보내기나 실제 Googlebot 로그로 대체한다. [Page Indexing](https://support.google.com/webmasters/answer/7440203) · [Crawl Stats](https://support.google.com/webmasters/answer/9679690/crawl-stats-report)
- **대상별 저장 Inspection 및 읽기 자료** — DSR·구매 예산은 발견/참조 페이지와 마지막 접근 흔적, 시장지수는 Google에게 보이는 HTML·스크린샷 및 자원 로드 결과를 확인한다. 필요할 경우 조회용 실시간 테스트만 사용하고 색인 제출은 하지 않는다. 현재 확인된 최신 행과 사용 가능 행의 날짜 차이는 수집·등급 산정 로그로 조사한다.

| 우선순위 | 수정 없이 가능한 조치 | 향후 최소 변경을 고려할 조건 |
| --- | --- | --- |
| **P0** | 현재 코드 수정 없음. 사이트맵 5xx가 실제 Googlebot 요청에서도 반복되는지 기존 로그부터 확인 | 지속된 5xx와 실패 계층이 확인될 때 그 계층의 결함만 처리 |
| **P1** | DSR·구매 예산의 발견/크롤 로그 대조. 시장지수의 Google 렌더링과 최근 행의 등급·시가·종가 자격 조사. XML 502 시간대 대조 | 시장지수의 렌더링 제약이 Google 표본에서도 확인되면 기존 KOSPI 등급 설명과 관련 글 링크를 로딩·오류 분기 밖으로 이동하는 작은 변경부터 검토. 동적 통계를 고정값으로 넣지 않음 |
| **P2** | 두 계산기의 현금 기준과 대출 기준 구분을 유지하며 저장 색인 및 쿼리 증거 누적 | Google이 실제로 두 URL을 중복으로 선택한다는 자료가 나올 때 해당 설명이나 역할만 보완 |
| **HOLD** | 홈·허브 링크 구조, canonical·hreflang, 사이트맵 구성, 기존 SEO 개선 유지 | 이번 증거로 롤백, 병합, 사이트맵 재제출, 색인 요청을 권하지 않음 |

운영 코드, 기존 보고서와 스냅샷, 데이터베이스 및 SEO 설정은 변경하지 않았다.
