# 네이버 순위 보호와 회복 진단

기준일: 2026-11-04 KST · 판정: **INSUFFICIENT_EVIDENCE_FOR_CURRENT_RANKING_CAUSE**

## 1. 과거에 확인된 하락과 현재 미확인 상태

현재 네이버 계정의 Search Advisor 화면·export·수집/색인 진단에는 연결되어 있지 않다. 네이버 SERP를 자동 수집하지 않았다. 현재 실제 순위, 8~10월 월간 성과, 9월 작업 이후 회복 여부는 MISSING_DATA다.

과거 실측 CSV와 당시 사용자 제공 관측은 있으므로 검색 실적이 전혀 없었다고 볼 수도 없다.

| 자료 | 사용할 수 있는 사실 | 한계 |
|---|---|---|
| 4/23~7/19 네이버 daily | 88일, 623클릭 / 83,117노출, CTR 약0.750% | 과거 기간, 원본 wide CSV를 기존 normalized CSV와 대조 |
| 같은 이름의 Top30 URL CSV | 30개 URL 모두 클릭 있음. 합630클릭 / 84,267노출 | daily 합과 불일치. 기간·집계·필터 재확인 필요. 전체 성과로 합산 금지 |
| 같은 기간 Top30 query CSV | 상위 검색어 표, 합283클릭 / 25,780노출 | 제한된 상위 검색어만 포함. 전체 query 또는 일별 자료 아님 |
| 7/22~7/28 사용자 주간 요약 | 네이버92클릭/15,108노출, 직전7일74/15,844 | 원화면 기반 과거 요약. 최신 추세로 연장 금지 |
| 9/3·9/15 감사 보고서 | 최근30일 약420→320클릭, 약88,000→62,000노출, CTR 약0.5% | 이동 기간이 겹칠 수 있음. 정확한 시작/종료일이 없어 독립된 전후 실험 아님 |
| 9/17 Monitoring Map | KO80개의 owner/query·보호 구조 | 성과 필드는 MANUAL_OR_EXTERNAL_BASELINE_REQUIRED. 0건/0순위가 아님 |

9/15 보고서의 페이지별 과거 관측:

| URL | 앞선 노출 | 뒤의 노출 | 차이 | 현재 처리 |
|---|---:|---:|---:|---|
| /tools/dsr-ltv-calculator | 49,344 | 33,225 | -16,119 | PROTECTED_URL, 9/15 의도 분리 후 효과 확인 필요 |
| /tools/mortgage-loan-calculator | 14,888 | 15,656 | +768 | PROTECTED_URL, 통제 페이지 |
| /tools/compound-interest | 12,724 | 7,149 | -5,575 | PROTECTED_URL, query별 9/3·9/15 작업 관찰 |
| /tools/home-buying-budget-calculator | 3,696 | 882 | -2,814 | PROTECTED_URL, 현금·구매 예산 의도 유지 |
| /tools/cagr-calculator | 4,159 | 2,228 | -1,931 | PROTECTED_URL, CAGR query 추적 |

선택된 Top5 순감소25,671 중 DSR 감소는 약62.8%다. 이는 당시 선택 표본의 손실 귀속이며 전체 사이트 손실 비율 또는 11월 현재 비율이 아니다. Mortgage 증가와 DCA 1페이지 관측은 당시 사이트 전체 차단 가설에 반대되는 근거다. 현재 기술 검사도 전면 장애를 지지하지 않지만 과거 간헐 장애를 배제할 수는 없다.

## 2. 이미 적용된 개선을 반복하지 않는다

- DSR/Home-buying의 title·주요 의도·결과/CTA variant는 9/15에 분리됐다. 현재 라이브도 대출 한도 vs 구매 예산으로 구분된다. 공유 컴포넌트를 쓴다는 이유로 URL 병합·canonical 교체를 제안하지 않는다.
- Compound/CAGR/DCA는 9/3, Compound 추가 보강은 9/15에 적용됐다. DCA의 과거 긍정 관측을 무시하고 같은 작업을 일괄 롤백하지 않는다.
- Goal/FIRE의 검색 의도·폼 배치는 9/16 개선됐다. 과거 10페이지 내 미관측은 기존 검색 성과 회복과 새 시장 확장을 구분할 근거다.
- KO 글의 Query Ownership, Cannibalization, hreflang, canonical, sitemap, JSON-LD는 9/17 최종 판정을 우선한다. 1억원 supporting만 QUERY_BOUNDARY_WEAK이며 TRUE_CANNIBALIZATION으로 승격하지 않는다.

## 3. 네이버 원인 후보와 반증 조건

| 순서 | URL / 원인 후보 | 현재 증거 수준 | 확정하려면 필요한 증거 | 반증 또는 보류 조건 |
|---|---|---|---|---|
| N1 | DSR/Home-buying/Mortgage query별 URL 선택 변화 | 과거 근거 있음, 현재 원인은 미확인 | 같은 query에서 owner가 교체되거나 두 URL 노출 분산 후 합계 감소 | 분리 이후 원래 owner로 안정화했다면 재수정 금지 |
| N2 | Compound/CAGR 헤드 query 경쟁력·노출폭 축소 | 과거 하락 관측, 현재 미확인 | 고정 query의 순위 악화/노출 손실과 경쟁 결과 변화 | 해당 query는 유지되고 수요만 감소하면 metadata 수정 근거 부족 |
| N3 | 검색 수요·기기·검색 결과 섹션 변화 | 가설, 낮은 근거 | query/device별 노출·CTR와 같은 조건의 수동 SERP | 노출 query 집합이 같고 실제 수집 장애가 확인되면 기술 조사 우선 |
| N4 | 1억원 owner/supporting 잔여 경계 | WEAK1은 과거 확인, 실제 손실 미확인 | 세 글의 query→URL 교체와 손실 동시 발생 | 역할별 query가 분리돼 있으면 제목·merge 수정 불필요 |
| N5 | 일시적인 Yeti/WAF/응답 장애 | 현재 GET 정상, 과거 로그 부재 | verified Yeti 로그의 403/429/5xx, 수집 오류 시점 일치 | 정상 수집 이력이라면 원인 우선순위 하향 |

검색엔진 알고리즘 업데이트, 패널티, 경쟁자 증가를 FinMap 하락의 확정 원인으로 지칭하지 않는다. 외부 업데이트 발표가 있더라도 해당 URL/query 데이터와의 연결이 필요하다.

## 4. 보호할 query→URL 의도

| query군 | owner | 보호할 관계 |
|---|---|---|
| LTV 계산기 / DSR 계산기 / 대출 가능액 | /tools/dsr-ltv-calculator | 대출 제약·한도 중심 |
| 아파트 구매 계산기 / 보유 현금 / 필요 현금 | /tools/home-buying-budget-calculator | 현금·부대비용·구매 예산 중심 |
| 주담대 원리금 / 월상환액 | /tools/mortgage-loan-calculator | 통제 페이지. 다른 계산기로 canonical 연결 금지 |
| 복리 계산기 / 월복리 | /tools/compound-interest | 도구와 설명 포스트의 역할 구분 |
| CAGR 계산기 / 연평균 수익률 | /tools/cagr-calculator | what-is-cagr·성과 해석 글과 구분 |
| DCA 계산기 / 적립식 투자 계산 | /tools/dca-calculator | dca-guide는 개념/실행 hub |
| 목표 금액 / 필요 월 투자금 | /tools/goal-simulator | FIRE 은퇴 생활비와 구분 |
| 은퇴자금 / FIRE / 출금률 | /tools/fire-calculator | 목표금액 역산과 구분 |
| 1억원 만들기 월 투자금 | /posts/personalFinance/how-much-monthly-invest-for-100m | owner 유지 |
| 1억 모으기 매달 얼마 | /posts/personalFinance/how-much-per-month-for-100m | supporting의 좁은 문맥 유지 |
| 목표금액별 월 투자금 표 | /posts/personalFinance/monthly-investment-for-100m-table | 비교표 parent 유지 |

현재 query 소유권의 설계표이며 최신 실제 SERP 분포라고 주장하지 않는다.

## 5. 측정 및 회복 판단 절차

1. 8·9·10월과 최신 확정일까지의 네이버 노출·클릭·CTR, URL·query 상위 표, 수집·색인 상태를 원본으로 보존한다. 제공되지 않는 query×URL 교차표/평균순위를 만들어내지 않는다.
2. 수동 SERP는 동일 query·기기·로그인 조건·관찰 위치·검색 결과 섹션을 기록한다. 페이지 번호와 실제 위치를 구분하고 자동 다량 조회는 하지 않는다.
3. 9/3 이전, 9/15 의도 분리, 9/17 KO 일괄 반영, 10/29~30 신규 글을 변경점으로 표시한다. Git 시각 대신 실제 배포/수집일을 추가한다.
4. 원자료가 허용하는 같은 일수·같은 요일의 기간과 고정 query 집합으로 비교한다. CTR=합클릭/합노출이며 행별 CTR 단순평균은 금지한다.
5. Mortgage를 대출군 통제로, DCA를 별도 추세 참고로 둔다. DCA는 수정된 페이지이므로 무변경 실험 통제라고 부르지 않는다. 다른 query의 상승으로 하락 query를 가리지 않는다.
6. 기술 장애가 없다면 14일의 단기 관찰과 28일의 주판단 창을 둔다. 표본이 작거나 재수집이 확인되지 않으면 4~6주로 연장한다. 관찰 시작은 실제 변경/배포/수집일에 연결한다.

회복 신호는 단순 사이트 총클릭 증가가 아니라 보호 query의 올바른 owner 노출, 비브랜드 노출폭, 클릭/CTR와 통제 URL의 안정성을 함께 보는 것이다. 1~2클릭 등 저표본의 변화율만으로 성공·실패를 확정하지 않는다.

## 6. 변경 허용 경계

이번 Phase1은 모두 변경 금지다. Phase2에서도 PROTECTED_URL의 title·H1·canonical·slug·hreflang은 기본 고정한다. description·내부링크·FAQ·구조화 데이터도 두 엔진에 영향을 줄 수 있다. Google용이라는 이유로 네이버 보호 검토를 생략하지 않는다.

원자료 없이 대규모 리라이트, 새 hub 강제 추가, owner/supporting 병합, 아파트 noindex 해제, 언어 opt-out 해제, 전역 sitemap/redirect 개편을 하지 않는다. 네이버 공식 문서도 검색 노출을 위한 잦은 제목 변경을 경계한다. [콘텐츠 마크업 가이드](https://searchadvisor.naver.com/guide/markup-content).

구체 후보별 위험도·수정 조건·관찰 기간은 [P0~P3 계획](07-prioritized-action-plan.md)에 정리했다.
