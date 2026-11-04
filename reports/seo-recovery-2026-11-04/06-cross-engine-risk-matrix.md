# 검색엔진 공통 위험·보호 URL 매트릭스

기준일: 2026-11-04 KST · Phase1: 모든 운영 변경 금지

## 1. 보호 규칙

**PROTECTED_URL은 현재 저장소/라이브 버전의 title·H1·canonical·slug·hreflang을 기본 고정한다.** 과거 성과가 있다고 해서 9월 이전 문구로 되돌리라는 뜻이 아니다. description·내부링크·본문·스키마도 보호 검토 후 별도 실험 대상이다.

PROTECTED_URL은 현재 순위 유지 보장이 아니라 변경 관리 분류다. 과거 Top30의 `No`는 export 내 행 순서이며 실제 네이버 SERP 순위가 아니다. 데이터가 없는 URL을 성과0·안전 URL로 간주하지 않는다.

아래30개는 4/23~7/19 네이버 Top30 원자료에서 모두 클릭이 있는 URL이다. 월간 현재 성과가 아니라 과거 보호 근거로 사용한다. 수치는 원문 그대로이며 CTR 반올림으로 보호 여부를 바꾸지 않는다.

## 2. 성과 근거가 있는 보호 목록

모든 상대 경로의 호스트는 `https://www.finmaphub.com`이다.

| URL | 과거 네이버 클릭 | 과거 노출 | 분류 |
|---|---:|---:|---|
| /tools/dsr-ltv-calculator | 118 | 34,584 | PROTECTED_URL |
| /tools/cagr-calculator | 95 | 16,270 | PROTECTED_URL |
| /posts/personalFinance/what-is-cagr | 53 | 5,084 | PROTECTED_URL |
| /market/real-estate/seoul-top100 | 43 | 2,837 | PROTECTED_URL |
| /posts/investingInfo/usd-krw-weak-won-sector-map-kospi | 40 | 1,365 | PROTECTED_URL |
| /market/real-estate/magok-top100 | 40 | 1,282 | PROTECTED_URL |
| /market/real-estate/songpa-top100 | 35 | 2,302 | PROTECTED_URL |
| /market/real-estate/gangnam3-top100 | 31 | 471 | PROTECTED_URL |
| /tools/dca-calculator | 22 | 630 | PROTECTED_URL |
| /posts/economicInfo/inflation-rate-basics | 21 | 2,331 | PROTECTED_URL |
| /tools/compound-interest | 20 | 5,298 | PROTECTED_URL |
| /posts/personalFinance/dsr-40-income-loan-limit-table | 18 | 538 | PROTECTED_URL |
| /market/real-estate/gangnam-top100 | 11 | 887 | PROTECTED_URL |
| /posts/personalFinance/annual-vs-monthly-compound | 9 | 332 | PROTECTED_URL |
| /posts/personalFinance/compound-return-3-5-7-10-table | 9 | 84 | PROTECTED_URL |
| /posts/investingInfo/usd-krw-exchange-rate-and-kospi | 7 | 2,985 | PROTECTED_URL |
| /tools/goal-simulator | 7 | 49 | PROTECTED_URL, Google 과거 1클릭도 있음 |
| /tools/fire-calculator | 6 | 118 | PROTECTED_URL |
| /posts/investingInfo/wti-impact-on-korea-kospi | 6 | 100 | PROTECTED_URL |
| /posts/investingInfo/dxy-dollar-index-basics | 5 | 2,575 | PROTECTED_URL |
| /market/real-estate/gyeonggi-apartment-top100 | 5 | 206 | PROTECTED_URL |
| /posts/investingInfo/cagr-7percent-reality-check | 4 | 1,533 | PROTECTED_URL |
| /tools | 4 | 142 | PROTECTED_URL |
| /market/real-estate | 4 | 62 | PROTECTED_URL |
| /market/real-estate/seoul-apartment-top100 | 3 | 328 | PROTECTED_URL |
| /posts/personalFinance/simple-vs-compound | 3 | 253 | PROTECTED_URL |
| /posts/investingInfo/bond-etf-duration-drives-returns | 3 | 151 | PROTECTED_URL |
| /posts/personalFinance/how-much-per-month-for-100m | 3 | 148 | PROTECTED_URL, supporting 역할도 고정 |
| /posts/personalFinance/dca-step-up-ruleset | 3 | 39 | PROTECTED_URL |
| /posts/investingInfo/why-check-cagr-etf | 2 | 1,283 | PROTECTED_URL |

추가 보호3개:

| URL | 근거 | 분류 |
|---|---|---|
| /tools/mortgage-loan-calculator | 9/15 보고서 사용자 제공 노출14,888→15,656, 1페이지 유지 관측 | PROTECTED_URL / 대출군 통제 |
| /tools/home-buying-budget-calculator | 9/15 보고서 노출3,696→882, 구매 query 관측 | PROTECTED_URL / 이미 적용된 의도 분리 유지 |
| / | 7/15~21 GSC page CSV1클릭·10노출 | PROTECTED_URL / 브랜드 정규화 보존 |

합계 **33개 고유 URL**이다. 이 외의 KO80 Monitoring Map은 기존 query/역할·URL 구조를 보존하는 BASELINE_FROZEN이다. 이80개 전부에 검색 성과가 실측됐다는 뜻은 아니다. 새 검색 성과가 발견되면 보호 목록에 추가해야 한다.

## 3. 정책 자체의 보호 목록

| 정책 | 대상 | 금지할 오판 |
|---|---|---|
| EXPECTED_NOINDEX | /market/real-estate/apt/* 및 /en/market/real-estate/apt/* | GSC NOINDEX710을 오류로 세어 해제/색인 요청 |
| 실제 번역만 존재 | home-price-by-monthly-mortgage-payment, korea-listed-vs-us-listed-etf-tax-cost 등의 없는 EN | 404를 없애기 위한 KO fallback·가짜 EN hreflang |
| 명시적 opt-out12개 | 아래 목록 | 같은 slug 존재만으로 자동 KO↔EN 연결 |
| DCA 언어별 다른 slug | is-dca-better-in-bear-market ↔ is-dca-better-in-a-bear-market | slug 일치 강제·정상301 제거 |
| 홈 x-default | /와/en만 KO 홈으로 지정 | 모든 글/도구에 일괄 추가 |
| 의미 있는 필터 query | real-estate의 sido/top 등 | 추적 query와 함께 제거·전면 robots 차단 |
| tool 빈 배열 | 새 경제/투자 글 등 tool:[] | 자동 추천 누락 버그로 간주해 강제 CTA 삽입 |
| 1억원 관계 | owner·supporting·table parent | 오래된 Step3만 보고 즉시 merge/title 변경 |

현재 `hreflangEquivalent:false`인 실제 포스트12개:

- /en/posts/personalFinance/how-much-per-month-for-100m
- /posts/personalFinance/apartment-buying-calculator-guide
- /posts/personalFinance/apartment-buying-costs-before-purchase
- /posts/personalFinance/compound-calculator-guide
- /posts/personalFinance/dca-guide
- /posts/personalFinance/first-home-buyer-budget-calculation
- /posts/personalFinance/how-much-monthly-invest-for-100m
- /posts/personalFinance/how-much-per-month-for-100m
- /posts/personalFinance/jeonse-to-home-purchase-cash-needed
- /posts/personalFinance/ltv-dsr-calculator-guide
- /posts/personalFinance/salary-40m-mortgage-limit
- /posts/personalFinance/salary-50m-dsr-40-loan-limit

없는 번역의 alternate를 자동으로 생략하는 조건과 명시적 opt-out은 서로 다르다. 12개 목록에 없는 신규 KO 전용 글도 실제 번역이 없으므로 EN alternate를 만들지 않는다.

## 4. CROSS_ENGINE_RISK 매트릭스

| 변경 유형 | 네이버 영향 가능성 | Google 영향 가능성 | 위험도 | Phase2 기본 판단 |
|---|---|---|---|---|
| 보호 URL title·H1 | query 연관성·기존 snippet/노출 재평가 | query/제목 링크 재평가 | 높음 | 기본 금지, 충분한 실적·통제 실험 없이 변경 안 함 |
| slug·canonical·301 | 대표 URL/축적 신호·수집경로 변경 | canonical 선택·기존 링크·색인 교체 | 매우 높음 | 확인된 오류 외 보류. 1억원 병합도 보류 |
| hreflang·i18n·strict fallback | 언어/중복 URL·없는 페이지에 영향 | 언어별 결과/중복 선택 영향 | 높음 | opt-out·실제 매핑 유지 |
| robots/meta/X-Robots | 수집/색인 직접 영향 | 수집/색인 직접 영향 | 매우 높음 | 확인된 오설정만 개별 교정. apt 정책 제외 |
| 공유 SeoHead/포스트 렌더러 | KO/EN 전체 문서 메타에 영향 | 전체 엔티티·언어 신호에 영향 | 높음 | EN 정리를 위해 전역 렌더러 변경부터 하지 않음 |
| 기존 EN manual Article 정리 | EN도 네이버 노출 가능, KO와 다른 scope | 실제 날짜/headline 정합성 개선 가능 | 중간 | 최신 네이버 실적 확인, EN 소수 URL만 검토 |
| 새 글의 문맥 링크1~2개 | anchor/owner 신호·발견 경로 | 발견·문맥/관련성 신호 | 낮음~중간 | 기존 owner 침범 여부 확인. Google 전용 조치로 부르지 않음 |
| description·본문 첫 답변 | 네이버 snippet/검색 의도 | Google snippet/CTR/내용 이해 | 중간 | 색인/노출 있는 비보호 새 URL에 한 변수 실험 |
| sitemap/lastmod 전면 변경 | 네이버 발견·갱신 신호 | Google 발견·갱신 신호 | 중간~높음 | 현재 정상. 재구성·날짜 부풀리기 불필요 |
| cache/SSR/광고·JS 로딩 | Yeti HTML·사용자 경험 | Googlebot 렌더링·CWV·사용자 경험 | 높음 | 실제 오류/실사용 데이터 전에는 변경 보류 |
| 새 보고서·원자료 분석 | 운영 문서 변화 없음 | 운영 문서 변화 없음 | 낮음 | 현재 허용된 작업 |

## 5. 안전한 확대와 중단 조건

10월 신규16개 URL은 IMPROVEMENT_CANDIDATE_NEW로 분류하되 최근 성과가 미수집이므로 무성과 URL이라고 부르지 않는다. EN도 데이터 확인 전에는 네이버 무영향 영역이 아니다.

Phase2의 기본 단위는 URL1~3개/한 변경 가설이다. 전후 title/H1/canonical/hreflang·query·배포/수집일을 보존하고 동기간에 보호 계산기 문구를 바꾸지 않는다. 변경으로 예상 밖 noindex·canonical·404/5xx가 생기면 해당 변경을 즉시 되돌릴 수 있도록 패치를 분리한다. 검색 성과는 1~2일 잡음으로 롤백하지 않고 같은 query·기기·기간·통제 URL을 대조한다.

보호 query의 owner가 지속적으로 바뀌거나 두 엔진 중 하나에서 손실이 확인되면 확장을 중단하고 해당 실험만 검토한다. 현재 자료가 없는 상태에서 자동 중단 임계값이나 회복률을 약속하지 않는다.
