# 정규화·결측·집계 규칙

기준일: 2026-11-04 KST · 도구: [phase2-data.js](../../../scripts/search-analytics/phase2-data.js)

## 1. 원본과 정규화본의 관계

입력은 실제CSV만 허용한다. 원본 바이트를 먼저 보존할 수 있도록 해시 기반 독립 raw 경로를 사용하고, 검증한 파생본만 normalized로 저장한다. UTF-8/BOM, UTF-16LE, CP949/EUC-KR을 읽으며 출력은 UTF-8이다. 파일 확장자를 바꾸거나 원본을 Excel로 다시 저장할 필요가 없다.

CSV의 따옴표·쉼표·따옴표 안 줄바꿈을 처리한다. 열 수/헤더/날짜/필수 차원이 맞지 않으면 실패하며 임의 열을 추측해 읽지 않는다. CLI 오류는 일반 코드만 출력하고 인증 객체·키 내용을 출력하지 않는다.

기간·property·필터·확정 여부는 export 화면에서 사용자가 확인한 메타데이터다. CSV importer가 GSC API 권한이나 source의 finality를 검증한 것처럼 표시하지 않는다. 현재 옛 자료는 그 메타데이터가 불명확하므로 historical·unknown으로 보존한다.

## 2. 차원과 URL

지원: Daily, Pages, Queries, Page×Query, Device, Country, Daily×Page, Daily×Page×Query. 네이버의 성과 import는 실제 제공되는 Daily/Pages/Queries만 허용한다.

KO/EN과 국가·기기는 서로 다른 축이다. locale는 URL의 /en 접두사로 판별하고, 국가가미국이라고 EN 페이지로 바꾸지 않는다. query가 없는 행은 brand=UNKNOWN이며 NON_BRAND로 채우지 않는다. 기존 query-families.json의 brand 용어를 사용하고 site: 검색은 OPERATOR_QUERY로 분리한다.

page의 호스트는 FinMap만 허용한다. 원래 http/non-www/query/fragment를 원본 URL에 보존하고, canonical URL로 합치거나 slug/case를 변경하지 않는다. 보호 URL 성과는 clean HTTPS www URL과 정확히 일치할 때만 매핑한다. 변형 URL은 별도 검토 대상이며 사이트의 redirect/canonical을 수정하지 않는다.

Page×Query는 같은 행에 두 차원이 있을 때만 joint 데이터로 읽는다. 예외는 GSC에서 정확한 페이지 필터를 적용한 export에 --page-url과 동일한 filters 메타데이터를 명시한 경우다. 서로 다른 Pages/Queries 표를 행 순서로 붙이거나 query로 URL을 추정하지 않는다.

## 3. 네이버 wide 날짜

기간의 시작·끝은 반드시 연도가 있는 YYYY-MM-DD로 선언한다. 날짜 열 수가 해당 기간의 일수와 같아야 하며 각 열 라벨도 예상 날짜와 맞아야 한다. 연말을 넘는 범위도 명시 기간의 순서로 판정한다.

예를 들어4/30이4.3으로 저장된 경우는 **열 순서·명시기간·전체 라벨 검증을 모두 통과했을 때만** 복원한다. metadata의 dateReconstructed=true는 이 과정을 나타낸다. 연도 없는8.1을 독립 날짜로 임의 해석하지 않는다. 날짜가 부족한 wide표나 기간을 잘못 선언한 파일은 실패시킨다.

## 4. 지표와 실제0

| 상태 | 정규화/기준선 처리 |
|---|---|
| 입력 없음 | MISSING_DATA, 숫자null |
| 셀 공백·- | MISSING_METRIC,0으로 변경 안 함 |
| 노출이 양수이고 클릭0 | OBSERVED_ZERO_CLICKS, CTR0 유지 |
| 네이버 실제 노출0 | OBSERVED_ZERO_IMPRESSIONS, CTR는 분모가0이므로null |
| GSC export 노출0 | EXPORTED_ZERO_IMPRESSIONS_UNVERIFIED, UI 확인 전 실제 무노출 확정 안 함 |
| GSC export 순위0 | 실제0위가 아니므로 position=null, 경고 보존 |
| daily 날짜행 없음 | missingCalendarDates 또는 PARTIAL_DAILY_ROWS,0 채우기 없음 |
| Top30/대표행에 URL 없음 | NOT_IN_EXPORTED_ROWS / NOT_IN_TOP_N,0노출 아님 |
| 중복 dimension key | 같은 파일 내 중복은 거부 |
| 동일 비교 셀에 여러 export | AMBIGUOUS_MULTIPLE_EXPORTS, 자동 합산·최신 선택 안 함 |
| 최신/부분 자료 | finality unknown/provisional 유지, 확정 비교에서 제외 |
| example.com/fixture 파일 | 거부 또는 재고의 FIXTURE_EXCLUDED |

Google은 화면의 미제공 값(-/~)도 export에서는0으로 만들 수 있다고 안내한다. 따라서0위는 복원하지 않고, 노출0도 무조건 실측0이라고 선언하지 않는다. [Google 공식 export 규칙](https://support.google.com/webmasters/answer/12919797?hl=en).

## 5. CTR·순위·기간 집계

- 정규화 CTR = clicks/impressions. 원본 CTR도 reported_ctr로 별도 보존한다. %기호/헤더는0~1비율로 변환하고, 필요하면 --ctr-unit=percent 또는 ratio를 명시한다.
- 원본 CTR과 계산값의 차이가 반올림 허용폭보다 크면 경고를 남긴다. 원본 지표를 덮어쓰지 않는다.
- 동일 모수에서만 CTR=합클릭/합노출, position=노출가중 평균으로 계산한다. 전체 기간 CTR/position의 단순평균은 사용하지 않는다.
- 네이버의 No/Top30 행번호를 평균순위로 읽지 않는다. 네이버 position은null이다.
- 날짜가 있는 원자료는 완전한 달/창에 맞춰 집계할 수 있다. 날짜가 없는 월간 Pages를 일수로 나눠9/3 전후에 배분하지 않는다.
- GSC property 집계와 page 집계, 익명 query가 빠진 합계는 서로 다를 수 있다. 차원이 다른 합계를 맞추기 위해 값을 보정하지 않는다. [Google 집계 설명](https://support.google.com/webmasters/answer/7576553).

사이트 일별 월합은 각 날짜행이 실제로 존재할 때만 완전 자료로 표시한다. 행이 부족하면 관측 부분합과 observed_days/expected_days를 남기고 PARTIAL_DAILY_ROWS로 분리한다. 서로 다른 property·검색유형·필터의 자료를 더하지 않는다.

## 6. Google 성장 분류

분류는 배타적 점수가 아닌 복수 태그다. 현재 실제 자료가 없으면 DATA_REQUIRED/MISSING_DATA를 유지한다.

| 태그 | 조건 / 해석 |
|---|---|
| PROTECTED_NAVER | 기존 네이버 근거가 있는 보호 URL. 홈의 Google 클릭 근거는 별도 구분 |
| NEW_POST_CANDIDATE | 현재 원문의2026-10 발행16개 URL |
| INDEXED_LOW_IMPRESSIONS | 실제 최신INDEXED 관측 +28일 이상 실측 +노출이 기존 lowSample 기준100 미만 |
| LOW_SAMPLE_ZERO_CLICKS | 노출1~99·클릭0. CTR 결함 판정 아님 |
| ZERO_CLICKS_REVIEW_QUERY_AND_POSITION | 노출100 이상·클릭0. query/순위 검토 후보이며 자동 제목 수정 근거 아님 |
| IMPROVING_OBSERVED_NOT_CAUSAL | 같은 길이/속성/필터/검색유형의 실측에서 노출 증가와 평균순위 개선. 양쪽100노출 이상 필요 |
| MISSING_DATA | 실측/확정 범위가 없으면 개선·저성과 태그를 만들지 않음 |

100노출은 기존 설정의 저표본 경계일 뿐 통계적 유의성이나 충분한 CTR 표본을 보장하지 않는다. query 구성 변화·국가·기기를 따로 확인해야 한다. 고정 query ownership은 기준표일 뿐 실제 관측 URL을 대체하지 않는다.

## 7. 현재 색인 판정

과거884행은 historical_reason/desired_index로 보존한다. 현재 상태는 실제 Inspection 또는 최신 Page Indexing 자료를 확인한 관측CSV가 있어야 확정한다. 제외목록에서 사라졌다는 사실만으로 INDEXED를 채우지 않는다.

아파트 상세는 policy_expected=EXPECTED_NOINDEX다. 현재 자료가 없으면 current_state=CHECK_REQUIRED를 유지한다. 실제 관측이 정책과 다르면 차이를 표시하고, 관측을 정책에 맞춰 덮거나 noindex를 해제하지 않는다.

## 검증

원본의 CP949 Top30·88일 wide 자료, 줄바꿈CSV, 누락/실제0, fixture 거부, URL query 보존, 중복 방지, 저표본 분류, 보호33개, 파일 덮어쓰기 거부를 테스트했다. [테스트](../../../scripts/search-analytics/phase2-data.test.js). 최종 명령/결과는 [다음 단계](07-next-action-plan.md)에 기록한다.
