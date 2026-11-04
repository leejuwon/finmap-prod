# 필요한 외부 데이터와 수집 방법

기준일: 2026-11-04 KST · Phase1에서는 인증 파일 생성·API 설정 변경·색인 요청을 하지 않았다.

## 1. 지금 확보된 자료와 신뢰도

| 경로 / 자료 | 실제/fixture | 기간·차원 | 이번 사용 |
|---|---|---|---|
| reports/search-performance-input/gsc-{daily,pages,queries,filter}-2026-04-23_2026-07-19.csv | 과거 실제 export | 파일명 기간과 실제 Date행 구분. daily는6/17~7/19의33행 | 과거 제한 표본, 최신 월간 비교에는 사용 불가 |
| 같은 폴더 naver-daily / pages-top30 / queries-top30 | 과거 실제 export | 4/23~7/19, daily88일·URL/query각Top30 | 보호 URL 근거. 전체/부분표 합계 차이는 보류 |
| reports/search-growth-90d-p1-1a-naver-daily-normalized.csv | 위 자료의 파생 정규화 | 88행. 연도·날짜는 파일명/열 순서로 복원했다고 명시 | raw wide표와 대조, daily623클릭/83,117노출 |
| reports/search-weekly-input/2026-07-22_2026-07-28/ | 과거 실제 CSV + 사용자 요약 | 주간 page/query와 summary. country/device 없음 | 실측0클릭과 합계불일치 확인 |
| reports/naver-search-visibility-regression-audit-2026-09-15.md 등 | 당시 사용자 제공 관측의 보고 | 최근30/7일·일부URL·수동SERP | 과거 하락 근거. 월간9월 전체 수치로 바꾸지 않음 |
| reports/naver-ko-final-monitoring-baseline-2026-09-17.{csv,json} | 구조적 모니터링 기준선 | KO80개. owner/query·중요도는 있음, 성과값은 외부수집필요 | rank/노출/클릭/CTR 미수집, 실제0 아님 |
| reports/search-performance/normalized/2026-08-06/ | **fixture** | example.com GSC/GA4/Bing. 국가·기기 표도 fixture | FinMap 실적에서 전부 제외 |
| 같은 날짜 manifests / weekly | fixture 실행 산출물 | credentialConfigured=false, example.com discovery | READY를 실제 연결 성공으로 해석하지 않음 |
| reports/search-performance/raw/gsc/page-indexing/2026-08-14/ | 실제 GSC xlsx6개 | 제외사유별 URL 자료. 클릭/노출 자료 아님 | 파일 존재·크기 확인, 기존inventory884행과 감사 참조 |
| reports/gsc-page-indexing-inventory-2026-08-14.csv | 기존 실제 자료의 분류 결과 | desired_index·기술 소스 상태 | 기대noindex/alternate와 색인대상99개 구분 |

검색 대상 reports 하위의 CSV/JSON/MD 및 ignored raw 디렉터리까지 확인했다. 10월 신규 글 검증 JSON은 콘텐츠/브라우저 검사 자료이며 검색 성과 자료가 아니다. 검색 수치가 없는 보고서를 실적0으로 바꾸지 않는다.

네이버 원본 일부는 CP949/EUC-KR로 읽어야 정상이다. UTF-8로 강제 해석하면 헤더가 깨지므로 인코딩을 확인했다. 네이버 daily는 날짜가 열인 wide표여서 일반 행 CSV 합산기를 적용하지 않고 기존 정규화와 원본 열 합을 대조해야 한다. 최초 범용 검사에서 산출된0 합계는 형식 불일치 결과로 폐기했다.

## 2. 요청 월간 비교표 — 현재 전부 MISSING_DATA

| 엔진 / 지표 | 2026-08-01~31 | 2026-09-01~30 | 2026-10-01~31 | 최신 확정 구간 |
|---|---|---|---|---|
| GSC 클릭·노출·CTR·평균순위 | MISSING_DATA | MISSING_DATA | MISSING_DATA | MISSING_DATA |
| GSC URL·query | MISSING_DATA | MISSING_DATA | MISSING_DATA | MISSING_DATA |
| GSC 국가·기기 | MISSING_DATA | MISSING_DATA | MISSING_DATA | MISSING_DATA |
| GSC query×URL×date | MISSING_DATA | MISSING_DATA | MISSING_DATA | MISSING_DATA |
| 네이버 클릭·노출·CTR | MISSING_DATA | MISSING_DATA | MISSING_DATA | MISSING_DATA |
| 네이버 상위URL·상위query | MISSING_DATA | MISSING_DATA | MISSING_DATA | MISSING_DATA |
| 네이버 수집/색인 진단 | MISSING_DATA | MISSING_DATA | MISSING_DATA | MISSING_DATA |

9월 보고서의 이동30일/일부 URL 관측은 위의 완전한9월 표를 채우지 못한다. 8/14 xlsx는 색인 제외 자료이므로8월 클릭/노출을 채우지 못한다. 현재 공개 GET 정상도 Search Console의 INDEXED 판정을 대신하지 못한다.

## 3. 인증·권한 확인 결과 — 값은 출력하지 않음

기존 runner가 읽는 `.env.search.local`·`.env.search`와 프로세스 환경만 점검했다. 일반 운영 `.env` 전체를 읽거나 출력하지 않았다.

| 항목 | 이번 환경 결과 | 의미 |
|---|---|---|
| .env.search.local | 없음 | runner 전용 로컬 설정 없음 |
| .env.search | 없음 | 같은 의미 |
| GOOGLE_APPLICATION_CREDENTIALS | 미설정 | 서비스계정 경로·키 내용 확인 불가 |
| GSC_PROPERTIES | 미설정 | 실제 접근 가능한 property 미확인 |
| GA4_PROPERTY_ID | 미설정 | GA4 읽기 연결 없음 |
| BING_SITE_URL / BING_WEBMASTER_API_KEY | 미설정 | Google/네이버 실적의 대체 근거로 쓰지 않음 |
| 실제 sites.list / property 권한 | 미검증 | 권한이 없다고 확정한 것이 아니라 인증이 준비되지 않음 |
| 네이버 Search Advisor 인증 세션 | 도구/로컬 자료에서 사용 가능한 연결 없음 | 로그인·쿠키 추출·세션 재사용 시도 안 함 |

서비스계정 키·토큰·쿠키·비밀번호는 보고서나 채팅으로 요청하지 않는다. 사이트에 공개 소유확인 파일이 있다는 사실도 계정/API 접근 권한을 증명하지 않는다.

## 4. 기존 수집 도구의 능력과 한계

`scripts/search-analytics/run.js`, `config/search-analytics/{tracked-pages,query-families,thresholds}.json`, `docs/search-analytics-api-setup.md`, package.json의 search 명령을 확인했다.

| 도구/기능 | 구현 확인 | 이번 판단 |
|---|---|---|
| search:discover:gsc | sites.list 전용, webmasters.readonly | 읽기 API. manifest 기록 경로가 있으므로 현재 실행 안 함 |
| search:fetch:gsc | daily, pages, queries, devices, countries, page_query | 필요한 기본 차원 구현. 실제 인증 없으므로 수집 미실행 |
| pagination | rowLimit25000, startRow 증가, 상한100만 | API가 top rows만 반환할 수 있어 전체 query 보장 아님 |
| final 자료 | API request에 dataState 생략 | 공식 API는 생략 시 finalized 반환. 코드 변경 필수로 분류하지 않음 |
| 날짜/시차 | GSC America/Los_Angeles, 기본 lag3일 | 최종 반환일을 확인해야 함. lag3만으로 마지막0일을 미수집/결측 판정 금지 |
| freshness() | 최신 row 날짜와 end 비교 | 무노출일은 row가 없을 수 있음. PARTIAL_RANGE 표지만으로 수집 장애 확정 금지 |
| property별 저장 | normalized 파일명이 property마다 동일 | 여러 property를 동시에 수집하면 뒤의 값이 덮을 수 있음. 단일 대표property 수집 또는 별도 보존 필요 |
| page_query | 기간 전체 page+query | 일별 query×URL을 얻으려면 날짜별 호출 또는 별도 export 필요. 현재명령이date+page+query라고 가정 금지 |
| GA4 분석 | channels/landings/events 등 읽기 수집 | 검색 노출·순위의 대체값 아님. organic landing 보조검증에만 사용 |
| 네이버 수집 | CSV 수동 입력·정규화 도구 | 현재 runner에 Search Advisor 성과 API 자동 수집 없음 |

GSC Search Analytics는 HTTP POST 형태지만 데이터 조회 API다. 색인 요청 API와 다르다. 이번에는 둘 다 실행하지 않았다. [Google 공식 요청·차원·확정자료 설명](https://developers.google.com/webmaster-tools/v1/searchanalytics/query).

config:check·weekly·fetch·discover는 보고서/manifest를 기록하며 일부는 기존 고정 이름 보고서를 덮는다. 읽기 전용 API라는 이유로 이 CLI들을 무조건 Phase1에서 실행하지 않았다. fixture 실행도 이전 산출물을 바꿀 수 있어 재실행하지 않았다.

## 5. 필요한 외부 데이터 — 우선 요청 목록

| 우선 | 자료 / 기간 | 필수 필드 | 목적 |
|---|---|---|---|
| 1 | GSC 8·9·10월 및 최신 finalized 구간의 원본 export | 속성·기간·검색유형web·필터, 일별clicks/impressions/CTR/position | 하락·회복 시점과 월간/주간 추세 |
| 1 | 같은 기간 GSC URL/query/country/device | 각 차원별 clicks/impressions/CTR/position | 언어·국가·기기·브랜드/비브랜드 구분 |
| 1 | 네이버 같은 기간 daily·상위URL·상위query | 기간·호스트·노출·클릭·CTR, 상위표 제한 | 보호 URL의 실제 손실/회복 확인 |
| 1 | 현재 GSC Page Indexing와 우선URL Inspection | coverageState/indexingState/robotsTxtState/lastCrawlTime/userCanonical/googleCanonical 등 제공되는 필드 | 8월99개 중 현재 미색인 확인 |
| 1 | 네이버 수집/색인 진단과 오류 이력 | URL·진단일·수집일·응답/차단 사유, 제공 범위의 집계 | Yeti 접근 장애와 순위문제 구분 |
| 2 | query×URL×date, 가능하면 device | query·정규URL·date·clicks/impressions/position | owner 교체·카니발라이제이션 검증 |
| 2 | 실제 배포 및 수집일 | commit·배포시각·대표URL·engine lastCrawl | 9/3·15·17,10/29~30 변화와 연결 |
| 2 | GSC Crawl Stats·CWV·sitemap 처리 상태 | host availability, response/time, issue group, 처리일 | 과거 서버/수집·실사용 성능 가설 검증 |
| 2 | verified bot 로그/WAF 요약 | 날짜·공개URL·status·응답시간·검증된bot 종류·차단사유 | UA시뮬레이션의 한계 보완. 방문자IP/쿠키/비밀값 제거 |
| 3 | 수동 네이버 SERP 기록 | query·URL·기기·위치·시각·로그인·결과섹션·관측위치 | export에 없는 실제 순위·의도 관찰 |
| 3 | GA4 organic landing 보조자료 | date·source/medium·landingPage·sessions·engagement | Google/네이버 유입 교차확인. 검색 노출 대신 사용 금지 |

네이버가 query×URL 교차표나 평균순위를 제공하지 않는다면 AVAILABLE_NOT_SUPPORTED로 기록하고 상위표와 수동SERP로 보완한다. 별도 URL표·query표를 같은 행 순서로 join하거나 두 표로 정확한 교차표를 추정하지 않는다.

외부 링크·브랜드 수요·경쟁 결과 비교는 주요 가설을 좁힌 후 추가할 수 있다. 첫 단계에서 유료도구 구매를 전제로 하지 않는다.

## 6. 최소 수집 방법

### A. 원본 export 우선

GSC의 실제 대표 속성을 선택하고 검색유형·기간·필터 화면과 함께 CSV를 export한다. 네이버도 실제 등록된 대표 호스트의 동일 기간 자료를 export한다. 자료명에 기간·차원·속성을 식별할 수 있게 하고 읽기 전용 원본과 정규화본을 분리한다. 현재 보고서8개는 덮지 않는다.

최신 확정일 D_final은 플랫폼이 반환한 확정자료 범위와 처리 상태로 확인한다. 11/4 기준 기존 CLI의 lag3을 적용하면11/1을 보수적인 요청 끝점으로 검토할 수 있으나 **이번에11/1 확정자료가 존재한다고 확인한 것은 아니다**. 11/4 당일·최근48시간을 완전자료로 간주하지 않는다. GSC 날짜는 PT이므로 네이버 KST 일별값과 단순 하루단위 일치도 강요하지 않는다.

월간8월31일/9월30일/10월31일은 총합과 일평균을 함께 표시한다. 최신7일/28일은 확정된 끝점을 기준으로 같은 일수·요일 구성을 비교한다. 필요한 자료가 미보관/보존기간 밖이라면 화면복원 가능 여부를 확인하고 끝내 확보할 수 없는 구간은 MISSING_DATA로 남긴다.

### B. 기존 읽기 전용 API 연결은 다음 단계에서

소유자가 기존 [설정 가이드](../../docs/search-analytics-api-setup.md)에 따라 로컬 환경에서 자격증명을 준비한 뒤 사용한다. 키JSON은 저장소 밖에 보관하고 GSC에 필요한 최소 읽기 권한을 부여한다. 인증파일 생성은 이번Phase1에서 수행하지 않았다.

다음은 **향후 수집 예시이며 이번 실행 명령이 아니다**. 이 명령들은 보고서 파일을 기록하므로 출력·기존파일 덮어쓰기 범위를 검토한 뒤 별도 데이터 수집 작업에서 실행한다.

```powershell
npm.cmd run search:discover:gsc -- --date=2026-11-04
npm.cmd run search:fetch:gsc -- --date=2026-11-04 --start-date=2026-08-01 --end-date=2026-08-31
```

실제 sites.list에 나타난 속성 하나만 선택한다. 예시 속성이나 example.com을 사용하지 않는다. 여러 속성의 중첩 데이터를 더하지 않으며, 현재 collector는 같은 날짜의 normalized 출력명을 재사용하므로 각 월 수집 사이에 출력물을 별도로 보존해야 한다. 9월·10월·최신범위도 같은 주의가 필요하다. 이 보존/경로 개선은 필요 시 Phase2에서 작은 변경으로 검토한다.

현재 runner의 page_query는 기간 집계다. query별 전후 변화가 필요하면 각 기간을 별도로 수집하고, 일별매핑은 일자별 query 또는 별도 조회로 보완한다. 사이트맵 제출·URL 색인 요청·설정 변경 API는 수집 범위에 포함하지 않는다.

## 7. 결측·실제0·부분자료 판정

| 상태 | 기록법 |
|---|---|
| 인증/권한/파일 없음 | MISSING_DATA 또는 AUTHENTICATION_NOT_CONFIGURED. 숫자null |
| 알려진 fixture | FIXTURE_EXCLUDED. 합계·성장률 계산에서 제외 |
| 정상조회·올바른속성/기간·필터·확정범위에서0클릭 관측 | OBSERVED_ZERO_CLICKS. 기간·노출 모수 함께 기록 |
| 전체확정조회에서 노출0 확인 | OBSERVED_ZERO_IMPRESSIONS. 익명query 누락·상위표 밖과 구분 |
| query/URL이 Top30에 없음 | NOT_IN_TOP_N. 0노출/0순위 아님 |
| 일별 row가 없음 | 조회 성공·완결성·필터 확인 전 MISSING_ROW. 자동0 금지 |
| 검색어 익명화/상위행 제한 | PARTIAL_DIMENSION_DATA. 사이트합계와 일치 강요 금지 |
| 최근확정 전 또는 일부 실패 | PROVISIONAL/PARTIAL. 확정기간 비교에서 제외/별도표시 |
| 날짜 없는 이동30일 관측 | HISTORICAL_ROLLING_SNAPSHOT. 월간자료로 재분류 금지 |

CTR은 합클릭/합노출, 평균순위는 같은집계 내 노출가중으로 계산한다. 기간·필터가 다른 export, domain/URL-prefix 중첩 속성, daily/page/query의 다른 집계를 합쳐 분모를 만들지 않는다. 상세차원 합계가 전체와 다른 현상은 데이터설명과 함께 남기며 임의로 숫자를 보정하지 않는다.

## 8. 실제 실행한 검증과 남은 수동 확인

실행: `git status --short/--porcelain`, `git log`, `git show`, `git diff`, `git diff --check`, `rg/rg --files`, `Get-Content -Encoding UTF8`, 임시 Node stdin의 파일·CSV·sitemap·기존HTML 분석, 승인된 공개 GET, `node scripts/validate-jsonld.js`.

결과: JSON-LD 파싱/FAQ 기본구조 PASS, 주요 HTTP/정규화/정책 표본 PASS. 최초 샌드박스 GET EACCES·일회성 stdin 정규식 인코딩 오류·존재하지 않는 middleware wildcard 조회 오류는 수정된 조회 방식으로 해결했다. 자세한 범위는 [기술 감사](03-technical-seo-audit.md)에 기록했다.

최종 산출물 검사도 PASS다. 요청한 보고서 8개, 실제 라이브 결과 표 56행, 과거 Top30 보호 표 30행, 유효한 로컬 문서 링크 27개를 확인했다. 신규 파일은 이 디렉터리의 8개뿐이며 tracked 파일 변경 0, 문서 줄끝 공백 0, `git diff --check` 오류 0이다. Git diff 검사는 untracked 문서를 포함하지 않으므로 문서 자체의 UTF-8·줄끝·링크는 별도 읽기 전용 Node 검사로 검증했다.

미실행: build/lint, 기존 보고서를 쓰는 감사 CLI, 실제 GSC/네이버 계정 조회, 색인 요청, 사이트맵 제출, 배포, DB 조회/수정, 브라우저의 조회수 POST, 커밋/푸시. 코드 변경이 없고 읽기 전용 제약을 보존하기 위한 선택이다.

남은 수동 확인은 최신 외부 데이터 확보, 실제 로봇 로그, 전체 URL의 검색엔진 색인 상태, 필요 시 읽기 전용 조건을 충족하는 모바일/CWV 검증이다. 원인 후보는 자료 확보 후 갱신하고 근거가 부족하면 INSUFFICIENT_EVIDENCE를 유지한다.
