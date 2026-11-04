# Phase 2B 결과와 Phase 3 실행 계획

기준일: 2026-11-04 KST · 작성·검증은 2026-11-05 KST에도 진행

**Overall Verdict: PARTIAL_ANALYSIS_WITH_DATA_GAPS**

실제 파일 수집·정규화·관측 분석은 완료했다. 네이버 노출·클릭 하락과 Google 저노출은 확인됐지만 특정 SEO 작업에 의한 하락 원인은 INSUFFICIENT_EVIDENCE다. Phase 3은 읽기 전용 원인 확인부터 착수할 수 있다. 현재 자료만으로 보호 URL의 일괄 수정이나 운영 배포를 시작할 근거는 부족하다.

## 핵심 결과

| 항목 | 확인 결과 |
|---|---|
| 실제 자료 | CSV 22개 + XLSX 2개. Excel owner lock 1개 제외 |
| 신규 import | GSC 15개·390행, 네이버 3개·150행. 총 18개·540행 |
| GSC 확보 | 8~10월 Daily/Pages/Queries/Device/Country 15/15표, Date 92/92일 |
| 네이버 확보 | 8/6~11/3 일별 90/90일, URL·query Top30 각 30행 |
| 네이버 추세 | 8월 관측 일평균 노출 2,960.5→9월 892.63→10월 687.52. 10월/8월 -76.78% |
| 네이버 클릭·CTR | 8월 관측 클릭/일 13.81→9월 7.33→10월 6.42, CTR 0.47→0.82→0.93% |
| 최근 네이버 | 최신 7일/직전 7일 노출 +14.04%, 최신 28일/이전 28일 -9.72%. 회복 확정 아님 |
| GSC 월별 | 클릭 2→1→2, 노출 125→322→42. 10월 노출 -86.96% |
| GSC query | 보이는 196노출 중 site: 144. 비브랜드 52노출이며 주로 TNX. 전체 비율로 일반화 금지 |
| 보호 정책 | 기존 33개 그대로, 새 실측 9개를 별도 추가해 합집합 42개 보호 |
| 기술 P0 | 새로 확인된 즉시 수정 오류 0건. 현재 색인 상태는 미확인 |

## 보고서와 데이터

1. [가져오기 검증](01-import-validation.md)
2. [네이버 전체·검색어 분석과 원인 후보 TOP5](02-naver-performance-analysis.md)
3. [9월 작업 전후 비교와 인과 한계](03-naver-september-seo-impact.md)
4. [Google 성과와 원인 후보 TOP5](04-google-performance-analysis.md)
5. [보호 URL 42개와 핵심 도구 회복 기준선](05-protected-url-recovery.md)
6. [Google 성장·신규 글·색인 확인 계획](06-google-growth-opportunities.md)
7. [우선 URL TOP10과 양 엔진 위험 매트릭스](07-cross-engine-priority-matrix.md)

원본은 inbox에 그대로 두고 `raw/<sha256>/`에 보존 사본을 만들었다. Excel 변환물은 `derived/<sha256>/`, 정규화 데이터는 기존 `../phase2-data/normalized/`, 분석 CSV·SVG·JSON은 [이번 run](runs/20261104T144807899Z-92a334/analysis-summary.json)에 있다. 새 [기준선](../phase2-data/baselines/20261104T144808172Z-c3d25b/summary.json)은 실제 importId 18개를 명시 선택했다. 이전 보고서·원본·스냅샷은 덮어쓰지 않았다.

## Phase 3 순서와 진입 조건

| 순서 | 실행 범위 | 산출물·판단 조건 | 예상 관찰 기간 |
|---|---|---|---|
| 1 | 보호 필드 고정, 현재 대표 URL 확인 | LTV/DSR·예산·상환액·복리·적립식·CAGR·DCA 고정 query의 시각/기기/대표 URL/순위 기록. Top30 번호 사용 금지 | 먼저 현재 1회, 이후 주기적 14~28일 |
| 2 | 현재 수집·색인 확인 | TOP10의 읽기 전용 Inspection, 네이버 수집 상태, 확인 가능한 Yeti 로그. 의도적 noindex·정상 canonical 대체 분리 | 확인 즉시 분류; 실제 수정 시 재수집 후 관찰 |
| 3 | 9월 배포·재수집 근거 연결 | Git 커밋일과 실제 운영 반영일·재수집일을 분리한 타임라인. 일별 전체 손실을 특정 URL에 배분하지 않음 | 증거 확보 시 비교창 재설계 |
| 4 | P0 존재 시 제한 패치 검토 | 재현 가능한 비의도 차단/5xx/잘못된 noindex 등만 URL별 최소 수정안 작성. 현재 확정 P0는 없음 | 기능 검증 즉시, 검색 효과 7~28일 |
| 5 | P1 핵심 7개 우선 | DSR·Compound·CAGR·Home-buying·Mortgage·DCA·Seoul Top100. 현행 query 경계 유지. 변경 필요성을 URL별 입증 | 14~28일, 저표본 28~42일 |
| 6 | P2 EN TNX·Goal·신규 글 | 현재 색인 확인 후 세부 query·기존 문맥 링크를 검토. EN FX는 후순위 후보. 신규 16개는 3일 자료로 실패 판정 금지 | 28~42일 중심 |
| 7 | P3 CTR·본문 | 같은 query·국가·기기·순위에서 표본이 쌓이고 실제 결과 문구를 확인했을 때만 제한 검토 | 최소 28일, 저표본 연장 |

Phase 3의 권장 첫 작업은 **코드 변경 없는 TOP10 현재 상태 및 query→URL 확인**이다. 그 뒤 근거가 확인된 URL만 수정안을 작성한다. 이번 단계는 운영 코드 수정·콘텐츠 재작성·배포의 승인이나 실행을 포함하지 않는다.

## 추가 자료 — 이미 받은 월별 CSV 재다운로드 불필요

| 필요한 항목 | 현재 상태 | 최소 확보 방법·용도 |
|---|---|---|
| GSC 정확한 property 이름 | PROPERTY_UNVERIFIED | 현재 선택한 속성의 문자열만 확인. sc-domain/URL-prefix 추정 금지, 키·토큰 불필요 |
| 네이버 기기 선택 | FILTER_UNVERIFIED | 두 Top30과 daily에서 선택한 PC/모바일/전체 조건 확인. 일치하면 Top30/전체 비율 비교 신뢰도 개선 |
| 최신 색인 | MISSING_DATA | TOP10 우선 URL Inspection 또는 최신 Page Indexing 자료. 색인 요청은 하지 않음 |
| 현재 네이버 대표 URL·결과 순위 | MISSING_DATA | 고정 query별 현재 결과와 수집 진단. query와 URL을 임의 결합하지 않음 |
| 실제 배포·재수집일 | MISSING_DATA | 기존 배포 이력·Search Advisor·가능한 크롤러 로그에서 확인. Git 날짜만으로 인과 판단 금지 |
| 네이버 월별 URL/query 추세 | MISSING_DATA | 제공되는 범위의 기존 내보내기나 보관 화면이 있으면 사용. 제공되지 않는 query×URL×date·평균순위 생성 금지 |
| GSC Page×Query·11월 및 그 이후 관측 | MISSING_DATA | 현재 3개월 CSV만으로는 확보 불가. 이후 필요 범위만 수집 계획. 이미 받은 CSV의 재제출 요구 없음 |

사용자가 Top30 기간을 8/6~11/3이라고 확인했으므로 PERIOD_UNVERIFIED는 해소했다. 장비·속성·현재 색인까지 확인됐다는 뜻은 아니다. API 인증 없이 실제 CSV 분석을 진행했으며 서비스 계정·키·토큰을 생성하거나 출력하지 않았다.

## 데이터 도구 변경과 검증

| 파일 | 변경 이유 |
|---|---|
| scripts/search-analytics/phase2-data.js | 기존 CSV 흐름을 유지하며 명시적인 property/기간 미확인 처리와 실제 관측 baseline 판정 지원 |
| scripts/search-analytics/phase2-excel.js | 원본을 바꾸지 않는 XLSX adapter. 시트·헤더 유무·CTR 숫자서식·목록번호 보존 |
| scripts/search-analytics/phase2-analysis.js | 실제 파일을 헤더로 탐색, 독립 import, 별도 run·baseline 및 비교 CSV 생성 |
| scripts/search-analytics/phase2-excel.test.js | 신규 14개 검증. 기존 phase2-data.test.js의 20개는 변경 없이 유지 |

실행 명령은 `node --check scripts/search-analytics/phase2-data.js`, `node --check scripts/search-analytics/phase2-excel.js`, `node --check scripts/search-analytics/phase2-analysis.js`, `node --test scripts/search-analytics/phase2-data.test.js scripts/search-analytics/phase2-excel.test.js`, `node scripts/search-analytics/phase2-analysis.js`다. 분석 명령은 기존 baseline 함수를 importId 18개로 호출하므로 다른 baseline을 자동 선택하지 않는다.

최종 검증은 **기존 20개+신규 14개, 총 34개 테스트 통과**, 데이터 도구 3개의 구문 검사 통과다. `node reports/seo-recovery-2026-11-04/phase2-analysis/evidence/verify-artifacts.js`로 원본·기존 보고서·스냅샷 111개의 해시 유지, 실제 자료 사본 24개, 중복 import 추가 0개, 18개 import/540행, 보호 33+9개와 결측 처리, 보고서 8개·로컬 링크 45개·SVG 2개를 확인했다. 임시 Excel lock 1개는 원본 보존 대조에서 제외했다. [전체 검증 증거](evidence/final-verification.json).

`git diff --check`도 통과했지만 이번 신규 파일은 untracked이므로 해당 명령만으로는 검증되지 않는다. 별도 보고서 공백·링크·UTF-8 및 데이터 검사를 함께 수행했다. 운영 앱을 바꾸지 않아 Next.js build·postbuild는 실행하지 않았다.

현재 결과로 특정 SEO 개선의 효과나 순위 회복을 보장하지 않는다. 기존 정상 canonical/hreflang/sitemap 판정, KO JSON-LD 판정, 아파트 noindex, 언어 opt-out, Query Ownership 80개를 유지한다.
