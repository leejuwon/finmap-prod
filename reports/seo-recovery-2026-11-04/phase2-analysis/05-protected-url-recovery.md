# 보호 URL 회복 기준선

기준일: 2026-11-04 KST · 판정: PARTIAL_ANALYSIS_WITH_DATA_GAPS

기존 보호 URL **33개를 모두 유지**한다. 이번 네이버 Top30에서 과거 목록 밖의 9개 URL에도 실제 클릭이 확인되어, 별도 확장 목록에서는 **42개**를 보호한다. 원래 33개 목록과 Monitoring Map의 Query Ownership 80행은 변경하지 않았다.

## 데이터와 보호 범위

- [42개 보호 목록](runs/20261104T144807899Z-92a334/protected-url-registry-expanded.csv): 원래 보호 근거와 신규 관측 근거를 구별한다.
- [보호 URL별 성과](runs/20261104T144807899Z-92a334/protected-url-recovery.csv): 네이버 90일 누적과 GSC 월별 관측을 서로 다른 열에 보관한다.
- [기존 33개 기준선](../phase2-data/baselines/20261104T144808172Z-c3d25b/summary.json): 비교 계획 528셀 중 99셀에는 GSC 월별 export 범위가 생겼고, 나머지 429셀은 결측이다. 99셀 안에서도 URL 행이 없으면 NOT_IN_EXPORTED_ROWS이며 실측 0이 아니다.

보호 URL의 title, H1, slug, canonical, hreflang은 기본 동결한다. 내부링크, 본문, 구조화 데이터도 검색엔진 공통 영향을 줄 수 있어 CROSS_ENGINE_RISK로 평가한다. Google 개선을 이유로 보호 URL을 즉시 수정하는 단계가 아니다.

## 핵심 계산기 6개

네이버 값은 사용자가 확인한 **2026-08-06~11-03** Top30 누적이다. GSC는 각 달의 Pages 집계이며 정확한 property ID는 미확인이다. 노출 옆 괄호는 평균 게재순위다. `미등재`는 표에 행이 없다는 뜻이다.

| URL | 네이버 클릭 / 노출 / CTR | GSC 8월 노출 | GSC 9월 노출 | GSC 10월 노출 | 권고 |
|---|---:|---:|---:|---:|---|
| /tools/dsr-ltv-calculator | 223 / 53,509 / 0.42% | 2 (10.50) | 10 (4.50) | 미등재 | LTV·DSR query별 현재 대표 URL 확인. 보호 필드 유지 |
| /tools/compound-interest | 94 / 20,351 / 0.46% | 12 (8.17) | 47 (7.87) | 3 (8.33) | 일반 복리·적립식 query를 구분해 현재 노출 URL 확인 |
| /tools/cagr-calculator | 16 / 4,161 / 0.38% | 10 (11.10) | 50 (15.14) | 미등재 | CAGR query의 현재 노출 여부를 우선 확인 |
| /tools/dca-calculator | 2 / 253 / 0.79% | 4 (14.50) | 50 (13.40) | 5 (13.60) | 낮은 표본을 이유로 추가 제목 변경 금지. 28일 관찰 |
| /tools/home-buying-budget-calculator | 73 / 4,444 / 1.64% | 미등재 | 미등재 | 미등재 | 현금·구매예산 의도 유지. DSR 분리의 현재 작동 여부 확인 |
| /tools/mortgage-loan-calculator | 283 / 37,460 / 0.76% | 4 (17.50) | 14 (3.50) | 미등재 | 최대 네이버 클릭 URL. 상환액 의도를 유지하며 변경 없는 참고 URL로 추적 |

이 6개는 Top30 클릭의 **87.47%**, 노출의 **96.06%**를 차지한다. 손실을 만들었을 때 영향이 큰 URL이므로 우선 조사 대상으로 정했다. 네이버 월별 URL 데이터가 없어 어느 계산기가 9월 손실을 만들었는지 확정하지 않는다. Mortgage도 실제 월별 안정성이 입증된 통계적 대조군은 아니다.

`ltv계산기`의 33,400노출·3클릭은 query 집계다. 이를 DSR 페이지에 실제로 연결하거나 해당 페이지의 CTR로 대신 사용하지 않는다. Query Ownership은 의도한 소유권이고 실측 query→URL 연결과 다르다.

## 추가 보호 9개

아래 URL은 현재 Top30에서 실제 클릭이 확인된 신규 보호 근거다. 모든 값은 동일한 90일 누적이며 장비 필터는 미확인이다.

| URL | 클릭 | 노출 |
|---|---:|---:|
| /posts/economicInfo/interest-rate-basics | 8 | 553 |
| /posts/personalFinance/salary-40m-mortgage-limit | 5 | 187 |
| /posts/economicInfo/yield-curve-2s10s-3m10y-recession-reading | 4 | 231 |
| /posts/economicInfo/indicator-basics | 3 | 307 |
| /posts/economicInfo/fx-basics | 2 | 83 |
| /posts/personalFinance/cash-100m-200m-300m-apartment-budget | 2 | 36 |
| /posts/economicInfo/geopolitics-to-usd-liquidity-fx | 1 | 96 |
| /market/real-estate/incheon-apartment-top100 | 1 | 75 |
| /posts/economicInfo/real-rates-and-breakevens | 1 | 55 |

## 과거 대비 해석

과거 네이버 URL 참고 기간은 2026-04-23~07-19의 88일이고 현재는 8/6~11/3의 90일이다. 계절·필터·검색어 구성이 달라 9월 변경 전후 실험으로 사용하지 않는다. 예를 들어 Seoul Top100은 과거 43클릭·2,837노출, 현재 1클릭·40노출이어서 재확인 가치가 높지만, 그 차이를 9월 수정의 효과로 계산하지 않는다. CAGR도 과거 95클릭·16,270노출 대비 현재 누적이 작아 조사 우선도가 높다는 수준이다.

Goal Simulator는 네이버 Top30에 없어 NOT_IN_TOP_N이며 클릭 0으로 처리하지 않는다. Google에서는 8월 2클릭이 있어 기존 유입을 유지할 가치가 있다. 10월 8노출·0클릭은 CTR 결함을 판정하기에 작은 표본이다.

## 회복 검증 절차

1. 고정 query를 LTV/DSR, 구매예산, 상환액, 일반 복리, 적립식, CAGR, DCA로 나누어 추적한다. 현재 노출 URL·확인 시각·기기·실제 결과 순위를 기록한다. Top30의 A열 번호는 SERP 순위로 쓰지 않는다.
2. 실제 배포 및 Yeti 재수집 시점을 확인한다. Git 커밋 시점만으로 처리 시점을 정하지 않는다.
3. 같은 query·기기·기간의 노출, 클릭, CTR을 구별한다. 최신 7일과 이전 7일, 최신 28일과 이전 28일을 함께 본다.
4. 변경이 필요한 독립 증거가 생기면 URL 하나와 원인 하나로 좁힌 검토안을 만든다. 보호 필드 변경은 별도 근거와 전후 보존본이 필요하다.
5. 일반 수정은 재수집 후 14~28일, 검색량이 작은 query는 28~42일 관찰을 권장한다. 이는 성과 보장 기간이 아니다.

아파트 상세의 의도적인 noindex와 KO/EN 기존 hreflang opt-out은 보호 정책을 유지한다. 현재 자료에서 즉시 고쳐야 할 P0는 확인되지 않았다.
