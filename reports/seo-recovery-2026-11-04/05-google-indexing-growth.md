# Google 색인·노출·클릭 성장 계획

기준일: 2026-11-04 KST · 판정: **INSUFFICIENT_EVIDENCE_FOR_CURRENT_GOOGLE_CAUSE**

## 1. 실적과 테스트 데이터의 구분

7월 실측 export/사용자 주간 요약은 존재하지만 8~10월과 최신 확정 성과는 없다. `reports/search-performance/normalized/2026-08-06/`의 example.com 데이터는 fixture이므로 Google 실적·국가·기기 근거에서 제외한다. 현재 Google 실적을 0이라고 판정하지 않는다.

| 과거 자료 | 클릭 / 노출 | 해석 |
|---|---:|---|
| gsc-daily-2026-04-23_2026-07-19.csv | 0 / 168 | 실제 Date 행은6/17~7/19의33개. 4~7월 전체 일별0으로 확장 금지 |
| 같은 기간 gsc-pages CSV | 0 / 196 | 페이지33행. daily와 집계 단위·필터 차이 확인 필요 |
| 같은 기간 gsc-queries CSV | 0 / 23 | query5행. 익명 query/집계 차이 등으로 총합과 같지 않을 수 있음 |
| 7/15~21 사용자 GSC 요약 | 2 / 414, 평균9.9위 | 7월 과거 집계. 정확한 export 범위 대조 필요 |
| 7/22~28 사용자 GSC 요약 | 0 / 30, 평균15위 | 0클릭은 이 표본에서 관측된0. 최신 성과 미수집과 다름 |
| 7/15~21 page export 합 | 2 / 550 | 홈1클릭·Goal1클릭. 요약414노출과 불일치 |
| 7/22~28 page export 합 | 0 / 232 | 요약30노출과 불일치. 동일 모수 추정 금지 |

과거 주간 보고서의 입력 진단에도 불일치가 기록돼 있다. 파일이 있다는 이유로 일별·페이지·query 값을 혼합하지 않는다. `site:www.finmaphub.com` 관측은 일반 비브랜드 수요나 전체 색인 수의 대체 지표가 아니다.

## 2. 8/14 미색인 자료의 올바른 해석

원본6개 xlsx가 로컬 ignored raw 폴더에 있고, 기존 inventory는884행이다. [당시 감사](../gsc-page-indexing-audit-2026-08-14.md)의 판정을 보존한다.

| GSC 제외 사유 | 당시 행 수 | 해석 |
|---|---:|---|
| NOINDEX | 710 | 아파트 상세 중심의 의도된 정책. 일괄 복구 금지 |
| Crawled – currently not indexed | 62 | 그중 INTENDED_INDEX40. 나머지는 의도된 제외/대체 등을 구분 |
| Discovered – currently not indexed | 58 | INTENDED_INDEX58, 당시 source blocker0·고아 후보0 |
| Alternate with proper canonical | 42 | 대체 URL일 수 있음. canonical이 적절한 경우 수정하지 않음 |
| Redirect | 8 | 정규화 출발 URL 제외는 정상일 수 있음 |
| Not found | 4 | legacy404 매핑 검토/수정 이력 있음 |

desired_index 기준 전체는 EXPECTED_NOINDEX646, EXPECTED_CANONICAL_ALT123, INTENDED_INDEX99, EXPECTED_REDIRECT10, LEGACY_404 4, MALFORMED_URL1, NEEDS_REVIEW1이다. GSC 사유별 행 수와 정책 분류 수는 서로 다른 집계다. INTENDED_INDEX99 모두 당시 소스 검사 정상이며 **현재 미색인99개라고 말할 수 없다**. 58+40 이외의 정책 분류 행도 있으므로 단순 합으로 총99를 수정하지 않는다.

## 3. Google 원인 후보 TOP5와 검증

| 순서 | 후보 | 현재 상태 | 확인·반증 방법 |
|---|---|---|---|
| G1 | 의도된 색인 URL의 미색인 지속 | 역사적 증거, 현재 미확인 | 최신 Page Indexing과 URL Inspection의 coverage/lastCrawl/googleCanonical 비교 |
| G2 | 검색 수요·의도·경쟁력의 부족 | 가설 | 색인된 URL의 query·국가·기기별 노출과 실제 경쟁 결과. 콘텐츠가 길다는 이유로 우수/저품질 단정 금지 |
| G3 | 일부 글의 발견·문맥 연결 약함 | 본문 링크 부족은 현재 확인, 수집 영향 미확인 | 카테고리/related 포함 전체 링크 경로·수집일과 소규모 문맥 링크 실험 |
| G4 | 신규 글 관찰 기간이 짧음 | 10/29발행16URL 모두200·sitemap포함 | 14~28일 재수집·색인 관찰. 9월 이전 부진의 설명으로 사용 금지 |
| G5 | 기존 EN 스키마의 중복·불일치 | 부분 라이브 확인, 영향 미확인 | 날짜/headline의 실제 원본과 스키마 일치, 검색 표시 관찰 |

외부 링크·브랜드 수요·경쟁 사이트 대비 평가 자료도 없다. 이를 보완하지 않고 도메인 권위 부족이나 패널티를 사실로 보고하지 않는다.

## 4. URL별 색인 확인 우선 대상

아래는 기존8/14 보고서의 확인 대상 중 대표 URL이다. 여기서 우선 대상이라는 의미는 **읽기 전용 확인**이며 색인 요청 실행 지시가 아니다. 당시 보고서의 P0라는 명칭을 이번의 확인된 기술 장애 P0로 옮기지 않는다.

| URL 경로 | 당시 상태 | 11/4 직접 확인 범위 | Phase2 판단 |
|---|---|---|---|
| /en/tools/compound-interest | Crawled not indexed | 200·self·정상 HTML | indexed이면 유지. 미색인이면 canonical 선택·최근 수집일 확인 |
| /en/tools/goal-simulator | Crawled not indexed | 200·self·정상 HTML | 같은 절차 |
| /tools/home-buying-budget-calculator | Discovered not indexed | 200·self·정상 HTML, PROTECTED_URL | 순위 보호 후 확인. 제목/의도 재수정 보류 |
| /en/tools/home-buying-budget-calculator | Discovered not indexed | 200·self·정상 HTML | EN 국가/수요 분리 |
| /en/market/real-estate | Crawled not indexed | 200·설명/링크 HTML | 데이터가 필요한 query는 기존 SSR landing과 역할 구분 |
| /en/posts/investingInfo/tnx-basics | Crawled not indexed | 200·본문·스키마 확인 | 등가 Article 중복만으로 장애 확정 금지 |
| /en/posts/personalFinance/simple-vs-compound | Crawled not indexed | 200·본문, headline 차이 확인 | 색인 상태와 스키마 정리 분리 |
| /en/posts/personalFinance/apt-dashboard-home-goal-roadmap | Discovered not indexed | 200, 날짜/headline 불일치 확인 | 실제 발행일 확인 후 EN 한정 정리 검토 |
| /en/posts/economicInfo/inflation-rate-basics | Crawled not indexed | 현재 소스/sitemap 확인, 개별 라이브 GET 미실행 | URL Inspection + 해당 URL 직접 GET 추가 |
| /en/posts/personalFinance/personal-finance-3pillars | Crawled not indexed | 현재 소스/sitemap 확인, 개별 라이브 GET 미실행 | 같은 절차 |
| /en/posts/personalFinance/what-is-cagr | Crawled not indexed | 현재 소스/sitemap 확인, 개별 라이브 GET 미실행 | 같은 절차 |
| /posts/personalFinance/apt-dashboard-home-goal-roadmap | Discovered not indexed | 현재 소스/sitemap 확인, 개별 라이브 GET 미실행 | 네이버 성과 먼저 대조 |

URL Inspection은 Google이 저장한 색인 상태와 live fetch 결과를 구분해 읽는다. 실제 googleCanonical이 self와 달라도 이유를 확인한 뒤 대응한다. 정당한 대체·redirect·noindex URL을 INDEXED로 만드는 것이 목표가 아니다.

## 5. 페이지 유형별 성장·보호 분석

| 유형 | 색인/중복·의도 현황 | 내부링크·콘텐츠·유입 가능성 | 권장 방향 |
|---|---|---|---|
| 메인·브랜드 / 및 /en | 라이브200, 언어별 self·홈 x-default 정상 | 주제/도구 탐색 링크 제공. 구조화 데이터가 없다는 이유로 장애 아님 | 브랜드/비브랜드 성과 분리. 홈은 Google 과거 클릭 있어 보호 |
| 금융 계산기 | KO/EN 모두200·본문/폼 HTML·self. 복리/DCA/Goal 의도 구분 | 실제 도구 입력·표·세금/수수료 가정은 차별화 근거. 헤드 query 경쟁 정도는 미측정 | 기존 KO 보호. 색인된 EN은 국가/query 중심으로 성장 실험 후보 선별 |
| 부동산 정보·계산기 | 메인 허브와 SSR Top100, 대출한도/원리금/현금예산 구분 | 거래 데이터 탐색→예산→상환액 흐름. 단지명·지역 query는 기존 landing 활용 | 기존 서울/경기/인천 흐름 유지. 상세 noindex 확대 금지 |
| 재테크45KO/35EN | 같은 언어 title/description 중복0. 1억원 WEAK1만 관찰 | 신규 도구 선택/급여 설계/월상환예산은 기존 hub와 다른 질문. 일부 신규 본문 유입0 | 도구 owner를 침범하지 않는 롱테일 질문. 적은 수의 새 글 간 문맥 연결 검토 |
| 경제정보20KO/20EN | 개념/지표/전이 경로, 신규 생활비/고용 사례 구분 | 실제 숫자 사례·출처·시장 도구 연결은 자산. 일부 EN 스키마의 과거 headline 잔존 | query별 색인/노출 확인. 금융·경제 내용의 시점/가정 검증을 유지 |
| 투자정보24KO/23EN | ETF 비용/총수익/시장·계좌 비교의 의도 구분 | 신규 사례·비교표·공식 출처가 있음. 결과를 세무/투자 수익 보장으로 표현하지 않음 | 낮은 성과가 확인된 새 URL만 한 번에 하나의 실험. 기존 환율/CAGR owner 보호 |
| KO/EN 공통 | 실제 번역만 hreflang. opt-out12개·다른 slug 매핑 정상 | EN은 USD/해외 독자 예시로 별도 작성. 단순 번역이라는 판정 근거 없음 | 국가·기기·언어별 실적 분리, KO로 EN canonical 통합 금지 |

새 사이트/계산기/블로그 전체를 저품질로 점수화하지 않았다. 문서의 긴 분량·FAQ·그림 수는 검색 의도 충족의 대체 지표가 아니다. 직접 결과·가정·출처·유용한 다음 행동이 실제 query에 맞는지 평가해야 한다.

## 6. 신규 글의 문맥 링크 후보

원문 본문 그래프에서 inbound0인 신규7개:

- /posts/personalFinance/four-account-salary-automation
- /en/posts/personalFinance/four-account-salary-automation
- /posts/personalFinance/compound-vs-dca-calculator-guide
- /en/posts/personalFinance/compound-vs-dca-calculator-guide
- /posts/personalFinance/home-price-by-monthly-mortgage-payment
- /posts/economicInfo/low-unemployment-hard-to-find-job
- /posts/investingInfo/korea-listed-vs-us-listed-etf-tax-cost

이미 카테고리·related·사이트맵에서 발견 가능한 URL이다. 무차별 footer링크나 보호 글 전체의 앵커 수정은 하지 않는다. Phase2는 실제 최근 성과와 전체 렌더링 링크를 대조하고, 관련된 비보호 신규 페이지에서 유용한 문맥 링크1~2개를 검토한다. 자동 tool CTA의 빈 배열 opt-out도 보존한다.

## 7. 성과 평가와 금지할 지름길

성장 지표는 의도된 색인 URL 수, 비브랜드 query/노출의 폭, 국가·기기별 clicks/CTR, 올바른 owner 노출이다. 전체 노출 합과 query 합·페이지 합을 직접 같다고 놓지 않는다. Google API는 finalized 자료·차원별 집계를 구분한다. [공식 Search Analytics API](https://developers.google.com/webmaster-tools/v1/searchanalytics/query).

색인 정상화·문맥 링크 실험은 14~28일, 작은 표본의 CTR/콘텐츠 실험은 28~42일 관찰을 권장한다. 이는 보장 시간이 아니며 재수집이 늦으면 연장한다. sitemap 제출 횟수 확대·당일 색인 보장·키워드 대량 삽입·FAQ rich result를 이용한 CTR 상승 약속은 하지 않는다. Google은 sitemap의 색인 보장을 명시적으로 부정하며, FAQ rich result는 2026년5월 종료했다. [sitemap 설명](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview), [공식 변경 이력](https://developers.google.com/search/updates).

Phase1에서는 색인 요청을 실행하지 않았다. Phase2에서도 protected URL metadata 변경을 전제로 시작하지 않는다. [후보별 실행 계획](07-prioritized-action-plan.md).
