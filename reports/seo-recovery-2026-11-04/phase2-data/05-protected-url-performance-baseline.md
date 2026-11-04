# 보호 URL 검색 성과 기준선

기준일: 2026-11-04 KST · 보호 목록/정책은 Phase1에서 변경하지 않음

## 결과

- 보호 URL **33개 전부를 정확한 경로로 등록**했다. 과거 네이버 Top30의30개 + Mortgage/Home-buying + Google 클릭 근거의 홈이다.
- 기존 page export의 보호 URL 관측 **67행**을 연결했다. 이는 여러 기간/엔진에 걸친 관측 행이며 보호 URL67개라는 뜻이 아니다.
- 8~11월 및 변경 전후창의 현재 성과는 미확보다. **528개 계획 셀 모두 MISSING_DATA**, 지표는null이다.
- 9월 Monitoring Map **80개 원래 query ownership·역할·판정을 보존**했다. 실제 rank/노출/클릭을 새로 만들어 채우지 않았다.

[보호 등록표](baselines/20261104T135033076Z-589eec/protected-url-registry.csv), [현재 성과 기준선](baselines/20261104T135033076Z-589eec/protected-url-performance.csv), [과거 관측](baselines/20261104T135033076Z-589eec/protected-url-historical-observations.csv), [ownership 원본 사본](baselines/20261104T135033076Z-589eec/query-ownership-preserved.json).

## 핵심6개 도구의 추적 상태

| URL | 과거 근거 | 현재 실측 | 보호할 의도 |
|---|---|---|---|
| /tools/dsr-ltv-calculator | 과거 Top30 118클릭/34,584노출, 9월 손실 관측 | MISSING_DATA | LTV/DSR·대출 한도 |
| /tools/home-buying-budget-calculator | 9월 보고서3,696→882노출 | MISSING_DATA | 현금·부대비용·구매 예산 |
| /tools/mortgage-loan-calculator | 9월 보고서14,888→15,656노출 | MISSING_DATA | 원리금·월상환액, 대출군 통제 |
| /tools/compound-interest | 과거 Top30 20클릭/5,298노출, 9월 손실 관측 | MISSING_DATA | 복리 계산 도구 |
| /tools/cagr-calculator | 과거 Top30 95클릭/16,270노출, 9월 손실 관측 | MISSING_DATA | CAGR·연평균 성과 |
| /tools/dca-calculator | 과거 Top30 22클릭/630노출, 9월 긍정 관측 | MISSING_DATA | 적립식 투자 도구 |

위 수치는 각기 다른 과거 구간이며 현재 월별 결과와 혼합하지 않는다. DSR/Home-buying의 의도 분리는9/15에 이미 적용됐다. 현재 자료 없이 재수정·제목 복원·URL 통합을 제안하지 않는다.

## 비교 창

| ID | 구간 | 일수 / 사용 목적 |
|---|---|---|
| 2026-08 | 8/1~31 | 월간 기준선 |
| 2026-09 | 9/1~30 | 월간, 여러 변경이 포함돼 단일 효과로 해석 금지 |
| 2026-10 | 10/1~31 | 월간, 월말 신규 글 반영 별도 표시 |
| 2026-11-latest | 11/1~엔진별 실제 확정 끝점 | 끝점 미확인. 네이버는 아직 미제공일 수 있음 |
| before-sep03 | 8/6~9/2 | 28일, 9/3 이전 참고 |
| sep03-to-sep14 | 9/3~14 | 12일,9/15 전 참고. 28일과 단순 총합 비교 금지 |
| sep15-to-sep17-transition | 9/15~17 | 3일 전환 구간 |
| after-sep17 | 9/18~10/15 | 28일, 앞선28일과 같은 길이의 관측 비교 |

8창×2엔진×33URL=528행이다. 월간과 비교 창은 겹칠 수 있으므로 합산하지 않는다. Git commitDate는 기록하되 deployedAt은null이며 실제 배포/재수집 시점이 필요하다. 어느 창도 자동으로 순수한 실험군으로 정의하지 않았다.

## 자료를 매핑하는 규칙

정확히 같은 기간의 Pages export를 우선한다. 날짜별 Page 원자료가 있으면 해당 창의 실제 날짜행으로 집계할 수 있다. 월간 Pages 총합을 날짜 비율로 분배하거나 Page×Query의 제한된 합을 전체 page 성과로 바꾸지 않는다.

두 export가 같은engine·기간에 들어오면 합치거나 마지막 파일을 자동 선택하지 않고 AMBIGUOUS_MULTIPLE_EXPORTS를 표시한다. 이는 다른 property/기기 필터를 섞는 것을 막기 위한 보수적 처리다. 제공된 자료 중 어느 표를 기준으로 삼을지 검토해야 한다.

보호 URL이Top30에 없으면 NOT_IN_EXPORTED_ROWS이며0노출이 아니다. 정상 기간에 전체 자료를 조회한 실제0과 결측은 별도 상태다. query/기기/국가 데이터는 동일 필터를 확인한 뒤 별도로 비교하고 가짜 교차분포를 만들지 않는다.

## query ownership 관찰

[최신 관측 표](baselines/20261104T135033076Z-589eec/query-ownership-observations.csv)는 아직0행이다. 최신 joint 자료가 없기 때문이다. Page×Query가 들어오면 원래80개 primaryQuery와 정확히 맞는 query만 원래 owner와 대조한다. 다른 URL이 보이면 OWNER_DIFFERENCE_REQUIRES_REVIEW로 기록하고 실제 카니발라이제이션이라고 자동 판정하지 않는다.

1억원 owner/supporting/table 관계, Query Ownership CLEAR79/REVIEW1, TRUE_CANNIBALIZATION0·QUERY_BOUNDARY_WEAK1의 기존 판정은 유지한다. 도구6개의 의도도 기존 Phase1 설명을 따른다. Pages와Queries 별도 표만 들어오면 QUERY_URL_JOINT_DATA_MISSING으로 표시한다.

## 네이버 보호 경계

33개 보호 URL의 title·H1·canonical·slug·hreflang은 변경하지 않았다. EN도 네이버 영향이 없다고 가정하지 않는다. 현재 단계는 데이터 준비이며 description·본문·내부링크·스키마 수정도 하지 않았다. 정책 원문은 [Phase1 위험 매트릭스](../06-cross-engine-risk-matrix.md)다.

