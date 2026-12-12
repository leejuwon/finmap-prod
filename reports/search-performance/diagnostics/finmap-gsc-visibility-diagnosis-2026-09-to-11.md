# FinMap Google 검색 노출 진단 · 2026년 9~11월

2026-12-12 KST · **DIAGNOSIS_COMPLETE_WITH_UNRESOLVED_CAUSES**

## Executive Summary

- **9월 19일 이후 실제 property 노출은 낮아졌다.** 9월 1~18일 일평균 17.17회에서 19~30일 1.08회로 93.7% 감소했다. 급증일 네 개를 제외해도 6.29회에서 1.08회로 82.8% 감소한다. 급증이 비교 기준을 높였고 그 영향을 빼도 관측 차이는 남는다. 다만 급증일을 제거하면 통계적 후보일도 바뀌므로 9월 19일을 원인 발생일로 확정할 수 없다.
- **공개 `site:` 검색이 9월 노출을 크게 높였다.** 9월 전체 322회 중 120회가 해당 유형이다. 9월 17일은 31회 중 30회가 `site:www.finmaphub.com`이었다. 9월 18일은 67회 중 공개 `site:`가 12회여서 같은 설명을 적용할 수 없다. 9월에서 10월까지 공개 `site:` 감소량 116회는 property 전체 감소 280회의 약 41% 규모다.
- **핵심 페이지의 관측 노출 감소와 일반 금융 검색 감소의 입증 수준이 다르다.** 복리, FIRE, 목표 계산기와 여러 금융 글의 페이지 노출 감소는 확인됐다. 공개 일반 금융 키워드 후보는 9·10월 각 2회, 11월은 행 미반환이다. 검색어를 분류할 수 없는 노출이 월 22~174회 있어 일반 금융 전체의 방향이나 원인 기여를 판정하기 어렵다.
- **현재 URL 단위 색인 공백과 영문 구조화 데이터 중복을 확인했다.** Google 저장 색인 기준 DSR과 시장지수는 크롤링됨·현재 미색인, 주택 구매 예산은 URL 미인지다. 표본 5개 중 복리와 영문 TNX는 색인 상태다. XML 사이트맵 첫 관측의 502는 재조회에서 200으로 회복됐다. 현재 P0 코드 변경이나 9월 수정 롤백을 지지하는 증거는 없다.

## 데이터 범위와 재현

속성은 `https://www.finmaphub.com/`, 검색 유형은 웹, 날짜는 GSC 미국 태평양 시간이다. `LIVE_API`·`purpose=monthly`·확정 데이터·무필터·정확한 월 범위를 만족하는 스냅샷 3개를 선택하고 저장소의 스냅샷 로더로 manifest·원본·정규화본 해시를 검증했다. 11월 1~7일 연결 테스트 스냅샷은 겹치는 기간의 중복으로 제외했다. 사용자 확인 기준 11월 월간 수치는 UI와 일치하며 9·10월 월간 UI 대조는 미확인이다. 91개 날짜 행이 모두 있고 표의 0은 API에서 실제 반환된 값이다. 페이지·검색어의 미반환 값은 CSV에서 빈 칸으로 보존했다. [실행 식별자와 검증 메타데이터](finmap-gsc-root-cause-evidence.json)

월별 스냅샷에 없던 결합 차원은 기존 읽기 전용 OAuth로 9월 2·4·17·18일 및 19~30일만 추가 조회했다. Search Analytics 논리 요청은 `date,query` 5개, `date,page` 2개, 6개 URL로 제한한 `date,page,query` 2개다. 두 날짜 그룹에서 응답 집계를 검증했고, 각 응답은 첫 페이지에 들어왔다. 이 증거는 월별 스냅샷과 별도로 JSON에 보존했다. 저장된 원본과 배포 상태를 변경하지 않았다. [Search Analytics 요청·집계 명세](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) · [Google의 데이터 한도 및 상세 차원 제약](https://developers.google.com/webmaster-tools/v1/how-tos/all-your-data)

## Search Visibility Timeline

| 월 | 클릭 | property 노출 | CTR | 월간 평균 위치 |
| --- | ---: | ---: | ---: | ---: |
| 9월 | 1 | 322 | 0.31% | 12.47 |
| 10월 | 2 | 42 | 4.76% | 38.17 |
| 11월 | 1 | 99 | 1.01% | 34.97 |

| 기간 | 클릭 | 노출 | 일평균 | 중앙값 | 0노출 일수 | 최소–최대 | 지정 급증일 제외 평균 | 직전 구간 일평균 대비 |
| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| 9/1–14 | 0 | 208 | 14.86 | 5.5 | 0 | 1–71 | 7.08 | — |
| 9/15–18 | 1 | 101 | 25.25 | 16.5 | 0 | 1–67 | 1.50 | +70.0% |
| 9/19–30 | 0 | 13 | 1.08 | 1 | 5 | 0–3 | 1.08 | −95.7% |
| 10/1–31 | 2 | 42 | 1.35 | 1 | 11 | 0–7 | 1.35 | +25.1% |
| 11/1–30 | 1 | 99 | 3.30 | 2 | 6 | 0–41 | 3.30 | +143.6% |

- 9월 2·4·17·18일에 221회가 집중됐다. 전체 9월의 68.6%, 9월 1~18일의 71.5%다. 9월 15~18일에서 급증일 두 개를 제외하면 1.50회/일이며, 이 짧은 구간은 이미 19일 이후와 가깝다.
- 주말/평일 평균은 9월 1~18일 각각 9.25/19.43회, 19~30일 1.25/1.00회다. 두 유형 모두 감소했지만 급증일 상당수가 평일이었고 9월 15~18일에는 주말이 없다. 요일 효과를 분리할 표본이 작다.
- 11월 증가는 11월 6일의 41회에 크게 의존한다. 그날을 제외해도 58회/29일, 일평균 2.00회로 10월 1.35회를 웃돈다. 11월 클릭은 1회이고, 이 반등을 지속 회복으로 평가하기엔 표본이 작다.
- **변화점 판정 `INSUFFICIENT_EVIDENCE`.** 최소 7일씩 요구하는 단일 분할의 구간 내 제곱오차를 비교하면 9월 원계수·log1p와 전체 기간 log1p에서 9/19가 최소다. 9월 급증 네 날짜를 빼고 log1p를 사용하면 9/15가 최소이며 9/19는 5위다. 이 탐색은 유의성 검정이 아니며 불연속 표본, 요일, 자기상관과 검색어 구성이 통제되지 않았다. [91일 원자료와 7일 이동평균](finmap-gsc-daily-timeline-2026-09-to-11.csv)

## Search Query Analysis

아래는 **검색어 차원에서 반환된 행**이다. 각 셀은 노출 / 클릭 / 노출 가중 평균 위치다.

| 유형 | 9월 | 10월 | 11월 |
| --- | --- | --- | --- |
| `site:` | 120 / 0 / 11.58 | 4 / 0 / 8.50 | 6 / 0 / 6.00 |
| 브랜드·도메인 | 미반환 | 미반환 | 미반환 |
| TNX 문자열 포함 | 25 / 0 / 86.36 | 13 / 0 / 88.08 | 37 / 0 / 84.24 |
| 일반 금융 키워드 후보 | 2 / 0 / 51.50 | 2 / 0 / 18.50 | 미반환 |
| 기타 공개 | 1 / 0 / 75.00 | 1 / 0 / 88.00 | 미반환 |
| property와 반환 쿼리 합의 차이 | 174 / 1 / — | 22 / 2 / — | 56 / 1 / — |

분류 우선순위는 `site:` → 브랜드 → TNX → 금융 규칙 → 기타다. TNX 문자열이 있더라도 미 국채 의도를 자동 확정하지 않았고, 일반 금융 그룹은 규칙 기반 후보로 취급했다. 유입을 식별할 수 있는 검색어 원문은 결과물에 남기지 않았다. 잔여는 익명화와 상세 집계 미반환을 포함한 산술 차이다. 그 전체를 금융 검색 또는 익명 검색으로 단정할 수 없다. [월별 검색어 분류 CSV](finmap-gsc-query-classification.csv) · [Google 성과 데이터 필터와 익명화 설명](https://developers.google.com/search/blog/2022/10/performance-data-deep-dive)

| 구간 | property 전체 노출 | 정확한 `site:www.finmaphub.com` | 모든 반환 `site:` | 반환 검색어 합 |
| --- | ---: | ---: | ---: | ---: |
| 9/2 | 71 | 13 | 13 | 17 |
| 9/4 | 52 | 3 | 3 | 6 |
| 9/17 | 31 | 30 | 30 | 30 |
| 9/18 | 67 | 10 | 12 | 13 |
| 9/19–30 | 13 | 미반환 | 미반환 | 5 |

급증일 네 개의 221회 중 정확한 `site:`는 56회(25.3%), 모든 공개 `site:`는 58회(26.2%)였다. 공개 쿼리 전체는 66회이며 155회의 쿼리 유형은 미할당이다. 9월 전체의 `site:` 120회는 property 322회의 37.3%다. 월별 `site:` 감소량과 총량 감소의 규모 비교는 산술 비교다. 9/19~30 공개 금융 후보 1회와 TNX 4회는 관측됐으나, 9/18 하루와 비교해 일반 금융 수요의 감소를 판단할 수 없다.

## URL Impact Analysis

페이지 차원의 월별 노출 합은 1,584 → 172 → 292회다. 여러 URL이 같은 검색 결과에 나오면 property 결과와 다른 방식으로 계산되므로 property 노출과 합치지 않았다. KO 페이지 합은 1,334 → 128 → 198회, EN은 250 → 44 → 94회다. 두 언어에서 10월 감소 후 11월 반등이 관측됐다.

### 9→10월 노출 감소 상위 10개

두 달 모두 반환된 URL을 감소량으로 정렬했다. 행 미반환 URL은 변화량을 계산하지 않았다.

| URL | 9월 | 10월 | 11월 | 9→10월 |
| --- | ---: | ---: | ---: | ---: |
| `/category/economicInfo` | 72 | 3 | 3 | −69 |
| `/` | 71 | 5 | 6 | −66 |
| `/disclaimer` | 66 | 3 | 7 | −63 |
| `/tools` | 61 | 6 | 6 | −55 |
| `/en/posts/investingInfo/tnx-basics` | 75 | 23 | 46 | −52 |
| `/sitemap-pages` | 55 | 3 | 7 | −52 |
| `/market` | 51 | 3 | 5 | −48 |
| `/posts/investingInfo/tnx-basics` | 51 | 3 | 1 | −48 |
| `/market/real-estate` | 49 | 2 | 3 | −47 |
| `/privacy` | 51 | 5 | 6 | −46 |

### 핵심 계산기와 콘텐츠

| URL 또는 실제 라우트 | 9월 → 10월 → 11월 노출 | 해석 |
| --- | --- | --- |
| `/tools/compound-interest` | 47 → 3 → 4 | 낮은 구간 지속. 9/18 8회 중 공개 정확한 `site:` 4회. 현재 색인 확인 |
| `/tools/fire-calculator` | 35 → 4 → 3 | 3개월 모두 반환된 지속 감소. 9/18 8회 중 공개 정확한 `site:` 4회 |
| `/tools/goal-simulator` | 32 → 8 → 12 | 11월 1클릭과 평균 위치 8.88→3.83. 9/18 8회 중 공개 정확한 `site:` 4회, 9/27 페이지 1회 |
| `/tools/dsr-ltv-calculator` | 10 → — → — | 9/18 페이지 4회, 대상 공개 결합 행 미반환. 현재 Inspection 미색인 |
| `/tools/home-buying-budget-calculator` | — → — → — | 3개월 페이지 행 미반환. 현재 Inspection URL 미인지 |
| `/tools/mortgage-loan-calculator` | 14 → — → 2 | 11월 재관측. 10월 0으로 처리할 근거 없음 |
| `/market/indices` | 63 → — → — | 9/18 7회. 현재 Inspection 미색인 |
| `/en/posts/investingInfo/tnx-basics` | 75 → 23 → 46 | 현재 색인, 11월 노출 일부 반등. 위치는 36.99 → 58.22 → 70.72로 숫자가 커짐 |
| `/en/posts/investingInfo/indicator-marketinfo` | 39 → 7 → 7 | 10월 대비 정체. 중복 Article 확인 |
| `/posts/economicInfo/inflation-basics` | 40 → 6 → 4 | 3개월 지속 감소. KO 환율·코스피 글은 34→6→4, KO 금리 글은 4→1→4 |

CSV는 실제 반환된 URL 97개와 누락 여부를 추적할 주요 URL, 보호·기대 소유 URL을 합친 141행이다. 보호 URL 42개와 Query Ownership 80건은 기존 파일을 재사용했다. 10개 URL에 3개월 연속 감소가 관측됐고, 23개 URL은 10→11월 두 행이 존재하면서 증가했다. 37개 URL은 9월 미반환 후 처음 반환됐으며 색인 시작을 의미하지 않는다. 예를 들어 EN 부동산 허브는 —→2→11, EN ETF·TNX 글은 —→—→4다. 97개 URL에는 클릭 0인 관측월이 적어도 한 번 있었고, 100개 URL에는 월별 미반환 구간이 적어도 한 번 있었다. [전체 141행과 상태 분류](finmap-gsc-page-monthly-comparison.csv)

9/18의 `date,page` 응답은 43개 URL에 노출 275회, 9/19~30은 6개 URL의 10개 날짜·페이지 행에 14회였다. 9/18은 계산기뿐 아니라 홈·허브·면책·개인정보·문서목록도 같은 날 같이 노출됐다. 19일 이후 페이지 노출 14회 중 영문 TNX가 10회였고, 대상 결합 쿼리에서는 그중 4회가 TNX 문자열로 연결됐다. 9/18의 복리·목표·FIRE에 각각 4회, 문서목록에 3회로 확인된 공개 `site:` 페이지 노출은 같은 검색에 여러 URL이 포함될 수 있어 property `site:` 노출로 합산하지 않았다.

영문 TNX를 **페이지 구성 비교용으로만** 제외하면 위치 평균은 9·10·11월 10.12 / 14.64 / 6.83이며, 포함한 경우 11.40 / 20.47 / 16.90이다. 영문 TNX는 페이지 평균 위치를 더 나쁜 방향으로 움직였으나 property 총노출과 property 평균 위치에 대한 정확한 기여율은 구할 수 없다. 개별 URL의 평균 위치도 쿼리·국가·기기 조합에 따라 달라진다.

### Query Ownership

80건 원본은 CLEAR 79, REVIEW 1이다. 월별 공개 검색어와 대표 문구의 정확 일치는 각 월 0건이었고 월별 page-query 결합 스냅샷은 없다. 제한된 추가 페이지 표본에서는 9/18의 `site:` 다중 URL과 9/19~30의 영문 TNX 실측 연결을 확인했다. 이 정보만으로 KO 일반 쿼리가 EN URL에 나가는 문제, 계산기 표현의 부재, 금융 콘텐츠 의도 충돌을 판정할 수 없다. 이전에 해결된 의도 분리 및 cannibalization 결론을 유지하며 이번 조회에서 `NEW_EVIDENCE_REVIEW_REQUIRED`로 승격할 새 일반검색 충돌은 식별되지 않았다. [기존 작업 이력과 최종 판정](../../seo-recovery-2026-11-04/02-historical-change-timeline.md)

## Technical SEO Findings

| 판정 | 현재 확인 내용 | 9월과의 관계 |
| --- | --- | --- |
| 정상 샘플 | 공개 HTML 요청의 홈·6개 핵심 계산기·허브·포스트 표본에 200, 자기 canonical 1개, H1 1개 및 설명 메타. 해당 표본에 인덱싱 방지 meta 또는 `X-Robots-Tag` 미관측. 복리·TNX·물가·지표 글과 홈 주요 KO/EN 짝에서 응답 hreflang을 왕복 확인 | 현재 공개 HTML 상태. 9월 배포본에 소급할 수 없음 |
| 정상 정책 | `robots.txt` 200. 공개 경로 일반 허용, API·관리·비공개 등의 제외. 소스 `proxy.js`의 API noindex와 아파트 상세의 의도적 제외 정책 확인. 소문자 `/category/economicinfo`는 대표 경로로 301 | 조사한 9월 Git 범위에 공통 차단 설정 변경 없음. 환경·CDN 당시의 정책은 미검증 |
| 일시적 오류 | KST 22:31경 XML 4개 첫 확인 502, 22:33경 같은 4개와 EN 별도 경로는 200·XML. 확인된 live 항목 수는 인덱스 1, 자식 228, KO 121, EN 107. GSC에 등록된 두 XML은 오류·경고 0, 마지막 다운로드는 각각 12/8 KST(전체)와 12/12 KST(EN) | 현재 간헐 응답의 신호. 요청 경로나 원 서버 문제인지 미확인. 11/5 KST 기존 공개 검증에서도 주요 XML 200 |
| 현재 마크업 정리 후보 | EN TNX와 EN 지표 글의 JSON-LD가 각각 템플릿 `BlogPosting`과 본문 `Article`을 함께 보냄. 파싱 오류는 없으며 같은 글을 기술하는 중복 엔터티. KO TNX 표본은 해당 중복 없음 | 현재 소스·라이브 직접 증거. 노출 감소, 색인 제외 또는 리치 결과 손실의 직접 증거는 없음 |
| 내부링크 | `/tools` 및 HTML 문서목록에 금융 도구·게시물 링크를 확인. EN TNX와 EN 지표 글에도 콘텐츠·도구 링크가 렌더링됨 | 개별 링크 추가·유지가 9월 실적에 미친 효과는 미확인 |

라우트명은 `pages/tools/dsr-ltv-calculator.js`, `home-buying-budget-calculator.js`, `mortgage-loan-calculator.js` 및 파일 기반 KO/EN 포스트 경로로 확인했다. 요청의 추적 URL에서 경로 교체가 필요한 항목은 없었다. 로컬 XML에서 아파트 상세 URL과 파일 내부 중복은 확인되지 않았다. [공개 robots.txt](https://www.finmaphub.com/robots.txt) · [공개 사이트맵](https://www.finmaphub.com/sitemap.xml) · [HTTP 및 GSC 상세 증거](finmap-gsc-root-cause-evidence.json)

### Google 저장 색인 표본 · 12월 12일

| URL | URL Inspection 상태 | 마지막 크롤 UTC | 해석 |
| --- | --- | --- | --- |
| 복리 | Submitted and indexed | 12/12 04:21 | Google canonical과 사용자 canonical 일치 |
| DSR/LTV | Crawled – currently not indexed | 6/4 14:23 | fetch 성공·robots 허용. 현재 공백의 시작일은 미확인 |
| 주택 구매 예산 | URL is unknown to Google | — | API에 크롤/Google canonical 없음. 공개 200이며 로컬 자식 XML에는 포함 |
| 시장지수 | Crawled – currently not indexed | 9/24 17:47 | fetch 성공·robots 허용·Google canonical 일치. 9/19 이후 크롤은 확인되지만 날짜가 곧 색인 상태 변경일은 아님 |
| EN TNX | Submitted and indexed | 11/29 23:33 | Google canonical과 사용자 canonical 일치 |

기존 OAuth 읽기 범위로 저장 색인 상태 5개를 조회했다. API의 개별 결과는 URL별 Google 저장 정보다. 사이트 전체의 과거 Page Indexing 및 Crawl Stats 추세는 별도 자료가 필요하다. [공식 URL Inspection API](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect)

## SEO Change Correlation

| 시기 | Git에서 확인된 변경 | 증거 수준 |
| --- | --- | --- |
| 9/1–14 | 9/3 `d8037a4`, `ed06d22` 복리·CAGR·DCA와 관련 글·링크 보강. 첫 대형 급증은 9/2 | `TEMPORAL_CORRELATION_ONLY` |
| 9/15–16 | `4e9f987` DSR/구매예산의 메타·의도 분리, `6e73e1d` 복리·부동산 랜딩, `4012d8f` Goal/FIRE | `TEMPORAL_CORRELATION_ONLY` |
| 9/17–18 | `ce2d81b` KO 글 및 Query Ownership, 내부링크, hreflang·마크업 정리, 정적 사이트맵 갱신. 9/17 KST 커밋은 GSC 기준 9/16 PT 밤 | `TEMPORAL_CORRELATION_ONLY` |
| 9/19–30 | 조사한 Git 이력에 커밋 없음. 운영 외부 설정·실배포와 크롤은 Git만으로 확인할 수 없음 | `NO_EVIDENCE` |

네 구간 모두 `DEPLOYMENT_TIME_NOT_VERIFIED`. 공개 응답에서 확인한 12월 기술 항목과 현재 저장 색인에는 직접 증거가 있으나, 9월 하락을 유발한 결함은 찾지 못했다. [9월 이력과 기존 작업 근거](../../seo-recovery-2026-11-04/02-historical-change-timeline.md)

## 원인 가설 평가

| 가설 | 신뢰 | 설명하는 현상 | 설명하지 못하는 현상과 추가 증거 |
| --- | --- | --- | --- |
| H1 `site:` 기준선 상승 | HIGH | 9월 기준 증가, 특히 9/17의 30/31. | 나머지 급증과 급증일 제외 후 감소. 같은 기간·범위의 UI 확인 및 익명화 경계 유지 |
| H2 일반 금융도 감소 | INSUFFICIENT | 공개 금융 행의 낮은 관측량. | 전체 방향은 미검증. 고정 쿼리·기기·국가의 동일 길이 구간 필요. `ROOT_CAUSE_NOT_ESTABLISHED` |
| H3 핵심 계산기 가시성 감소 | HIGH | 복리·FIRE·Goal의 9→10월 실제 페이지 노출 감소. | 일반 쿼리·색인·의도 중 어느 요인인지 미검증. 대상별 쿼리·색인 이력 필요 |
| H4 영문 TNX 구성 영향 | MEDIUM | 페이지 평균 위치의 구성 효과, 11월 일부 노출 반등. | property 평균 위치 및 총량의 정확한 기여. 동일 쿼리·국가·기기 확인 필요 |
| H5 SEO 변경 결함 | LOW | 시간상 근접 및 확인할 변경 파일의 후보. | 시기별 운영 결함과 인과관계 미검증. 배포·HTTP·canonical 이력 필요. `ROOT_CAUSE_NOT_ESTABLISHED` |
| H6 색인 문제 | HIGH | 표본 3개 URL의 현재 색인 공백. | 사이트 전역 또는 9월 하락의 색인 인과관계 미검증. 색인 사유 그래프·당시 로그 필요 |
| H7 핵심 검색어 경쟁력 부족 | INSUFFICIENT | 낮은 공개 일반 금융 노출과 관련될 수 있음. | 비교 SERP 및 충분한 일반 쿼리 표본 부재. `ROOT_CAUSE_NOT_ESTABLISHED` |

[가설별 반대 근거와 확인 자료](finmap-gsc-root-cause-evidence.json)

## Prioritized Next Actions

| 순위 | 영향 URL과 근거 | 예상 방향·변경 위험 | 검증 |
| --- | --- | --- | --- |
| P0 | 확인된 즉시 코드 수정 없음. XML 첫 502는 재조회 200, GSC 등록 2개 오류 0 | 현재 수정·롤백을 보류해 검증된 페이지를 보호. 502가 지속·반복되면 운영 장애 우선순위를 상향 | 동일 URL의 정상 XML/HTTP와 GSC 마지막 다운로드·오류, CDN 원본 로그를 대조 |
| P1 | DSR, 주택 구매 예산, 시장지수. 현재 Inspection 3개 색인 공백 | 색인 제약의 범위와 원인 확인. 먼저 대표 URL·내부 링크와 재크롤 기록을 확인하는 변경 없는 검증 | URL Inspection 저장 상태, Page Indexing 예시, 실제 Googlebot 요청과 응답을 대조 |
| P1 | 복리·FIRE·Goal·물가·KO 환율. 관측 노출 감소 또는 일부 반등 | `site:`와 일반 검색 의도를 분리해 잘못된 개편 방지. 지표 비교만 수행 | 동일 국가·기기의 고정 query와 URL로 9월 전후 및 최근 28일 UI export 확인 |
| P1 | `/sitemap.xml`, 자식, KO·EN XML. 첫 조회 502 기록 | 재발하면 크롤 발견 가능성이 영향을 받을 수 있음. 역사 자료 확보 전 사이트맵 구성은 유지 | 같은 오래된 5xx의 시각·경로·CDN/오리진·Googlebot 에러를 함께 대조 |
| P2 | EN TNX·EN 지표 글. 두 Article 계열 엔터티 중복 | 페이지당 1개 주 Article 정보로 명확화 후보. 변경 시 FAQ·breadcrumb 또는 자동 Article 필드의 손실 위험 | 별도 변경 승인 후 렌더링 비교와 Rich Results Test, 기존 canonical 및 hreflang 회귀 확인 |
| HOLD | Goal 32→8→12 및 11월 1클릭, EN TNX 75→23→46, 양 언어 표본 정상 | 회복 신호와 노출 구성의 변화를 관찰. 순위·클릭 효과 수치 보장 없음 | Goal과 EN TNX를 별도 페이지·쿼리·기기 기준으로 28일 추적. 허브·정책 URL도 비교 기준으로 관찰 |

추가 수동 자료 우선순위는 ① 9/1~30 Page Indexing 사유 시계열과 Crawl Stats의 host/5xx·robots.csv 또는 화면 기록, ② 실제 배포 시각·Googlebot/CDN 로그, ③ 9·10월 월간 UI 대조와 고정 금융 쿼리의 페이지·날짜·국가/기기 export다. URL Inspection 현재 표본은 이미 확보했으므로 같은 화면 반복보다 과거 기록이 우선이다.

## 산출물

- [91일 property 일별 타임라인](finmap-gsc-daily-timeline-2026-09-to-11.csv)
- [141개 URL 월별 비교](finmap-gsc-page-monthly-comparison.csv)
- [월별 검색어 분류](finmap-gsc-query-classification.csv)
- [스냅샷·추가 읽기 조회·기술·가설 증거](finmap-gsc-root-cause-evidence.json)
