# Google 집계 정합성·색인·검색 의도 재검토

진단일: 2026-11-05 KST · GSC 성과: 2026-08~10 기존 export · 현재 색인: 미확인

## 집계 차이의 공식 근거

Google은 Date/Device/Country 등은 property 단위, Pages는 page 단위로 집계한다고 설명한다. 한 검색 결과에 같은 사이트의 여러 URL이 나오면 property 노출은 하나여도 page 노출은 더 클 수 있다. [공식 성과 보고서 설명](https://support.google.com/webmasters/answer/7576553?hl=en), [차원별 집계 설명](https://support.google.com/webmasters/answer/17011259).

| 월 | Date·Device·Country 노출 | Pages 합계 | 비율 Pages/속성 | 속성 클릭 |
|---|---:|---:|---:|---:|
| 8월 | 125 | 394 | 3.15 | 2 |
| 9월 | 322 | 1,584 | 4.92 | 1 |
| 10월 | 42 | 172 | 4.10 | 2 |

기존 숫자를 변경하지 않았다. 같은 달 Date/Device/Country의 클릭·노출 합계는 일치한다. Pages를 합쳐 property 합계를 대체하거나 평균순위를 두 집계 사이에서 직접 비교하지 않는다. 현재 차이만으로 데이터 손상·중복 색인·패널티를 확정할 수 없다. 동시에 이 차이의 전부가 어떤 결과 구성 때문이었는지도 CSV만으로 확정하지 않는다.

원본 Filters에는 월별 정확한 날짜와 ‘웹(텍스트 기반)’이 있다. 정확한 속성 이름은 없으며 FinMap 호스트의 Pages라는 점만 검증됐다. 같은 속성·검색유형·추가 필터였는지 사용자 화면 확인이 필요하다. 출처 상태는 PROPERTY_UNVERIFIED를 유지한다. API responseAggregationType은 CSV에 없고 API 호출도 하지 않았다.

## query·0·시간대의 해석

공개 query 196노출 중 `site:`는 144, 나머지 보이는 비브랜드는 52다. **52를 사이트 전체 비브랜드 노출로 확정하지 않는다.** 익명 query와 일부 내부 제한에 따른 누락이 가능하다. 관측 query 20행에는 클릭이 없지만 사이트 합계는 5클릭이다. 누구의 `site:` 조회였는지 추정하지 않는다. [익명 query·잘림의 공식 설명](https://support.google.com/webmasters/answer/17011259).

이번 Pages 최대 행수는 74이므로 1,000행 export 상한에 실제로 걸렸다는 증거가 없다. Date의 원문 0노출 24행은 보존하되, UI의 ‘미제공’도 export에서 0이 될 수 있으므로 실측 0 확정과 구별한다. GSC 일반 일별 날짜는 PT 기준이어서 KST Git 배포 시각과 같은 날짜에 기계적으로 결합하면 안 된다. 네이버 원문 날짜도 임의 변환하지 않는다. [집계·export·시간대 관련 공식 설명](https://support.google.com/webmasters/answer/17010575?hl=en).

GSC API를 나중에 쓰더라도 byProperty/byPage와 page 필터 제약을 명시해야 한다. [공식 API 정의](https://developers.google.com/webmaster-tools/v1/searchanalytics/query). 이번에는 API 인증·수집·원본 재가져오기를 하지 않았다.

## 주요 10개 URL: 현재 응답과 과거 제외 사유

아래 10개 모두 현재 직접 GET에서 **200·self-canonical·H1 1개·주요 콘텐츠 SSR·비의도 noindex 없음**이다. 현재 Google 색인은 전부 INDEXING_EVIDENCE_REQUIRED다. `행 없음`은 NOT_IN_EXPORTED_ROWS이며 미색인 판정이 아니다.

| URL | 8/14 과거 제외 자료 | GSC Pages 노출 8→9→10월 | 검색 의도와 다음 검사 |
|---|---|---|---|
| /tools/compound-interest | 해당 제외 표에 없음 | 12→47→3 | 고정 월복리·정기 납입. 현재 저장 색인·query 분포 확인 |
| /tools/cagr-calculator | 해당 제외 표에 없음 | 10→50→행 없음 | 과거 성과 연율화. 신규 투자 전망 query와 구별 |
| /tools/dsr-ltv-calculator | 해당 제외 표에 없음 | 2→10→행 없음 | 한도·부채 제약. 네이버 보호 필드 유지 |
| /tools/goal-simulator | 해당 제외 표에 없음 | 12→32→8 | 목표 금액 역산. 8월 클릭 2개 보전 |
| /tools/home-buying-budget-calculator | Discovered - currently not indexed | 모두 행 없음 | 예산·부대비용. 과거 발견 후 미색인 상태가 현재도 지속되는지 확인 |
| /en/tools/compound-interest | Crawled - currently not indexed | 1→행 없음→행 없음 | EN 미래가치·세금 가정. 8월 관측 1회는 현재 색인 보장 아님 |
| /en/tools/goal-simulator | Crawled - currently not indexed | 모두 행 없음 | 월 투자금 목표 역산. 현재 canonical·마지막 수집 확인 |
| /en/posts/investingInfo/tnx-basics | Crawled - currently not indexed | 16→75→23 | TNX 의미·채권/환율 해설 vs 티커 현재 값 의도 확인 |
| /en/posts/economicInfo/fx-basics | Crawled - currently not indexed | 17→41→1 | USD/KRW 원리 vs 실시간 환율 의도 구별 |
| /posts/personalFinance/compound-vs-dca-calculator-guide | 당시 미발행, 제외 표 없음 | 모두 행 없음 | 도구 선택 설명글. 10월 관찰 가능 최대 3일 |

‘제외 표에 없음’은 당시 색인됨을 뜻하지 않는다. 과거 자료의 INTENDED_INDEX 99개는 색인 의도 분류이며 현재 미색인 99개로 이월하지 않았다. 최신 계정 결과가 없으므로 현재 INDEXED URL 수를 산출하지 않는다. [계정 결과와 라이브 검사의 차이](https://support.google.com/webmasters/answer/9012289?hl=en).

## TNX·FX의 현재 내용과 구조화 데이터

TNX는 10월 페이지 평균순위 58.22, 23노출이다. 별도 query 표의 TNX 저순위도 참고할 수 있으나 query→URL을 정확히 연결할 교차 자료는 없다. 현재 제목은 10년물 수익률의 주식·환율·한국 영향에 관한 설명이며 본문이 초기 HTML에 있다. 실시간 티커 값을 찾는 수요와 다른지 현재 query별로 확인한다. 글 길이나 0클릭만으로 품질 결함을 확정하지 않는다.

TNX와 FX는 이번 라이브에서 BlogPosting과 수동 Article의 headline·datePublished·dateModified·inLanguage가 각각 일치했다. 기존 Phase 1의 다른 EN 글에 있던 불일치를 이 두 URL의 확인된 결함으로 옮기지 않는다. Article이 함께 있다는 사실만으로 중복 색인이나 P0 오류로 분류하지 않는다.

## 현재 상태를 확정할 검사

GSC URL Inspection의 **저장된 색인 결과**에서 URL, 확인 시각, verdict/coverage, 수집 허용·페이지 fetch, 마지막 크롤링, 사용자 canonical, Google canonical을 기록한다. 라이브 테스트나 색인 요청 버튼은 누르지 않는다. 각 상태는 현재 색인됨 / 크롤링됨 현재 미색인 / 발견됨 현재 미색인 / 정상 canonical 대체 / 의도적 noindex / 확인 필요로 구분한다.

현재 HTTP 200은 ‘접근 가능한 초기 HTML’의 근거이고 색인됨의 증거가 아니다. 아파트 상세 noindex, KO/EN 매핑·12개 opt-out, 기존 canonical 정책은 보존한다. 최신 색인 확인 전에는 Google CTR 일괄 수정이나 EN canonical 통합을 추진하지 않는다.
