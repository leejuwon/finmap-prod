# Phase 2B — 실제 데이터 가져오기 검증

기준일: 2026-11-04 KST · **Overall Verdict: PARTIAL_ANALYSIS_WITH_DATA_GAPS**

네이버의 노출·클릭 감소와 Google의 매우 작은 검색 노출은 실제 자료로 확인했다. 특정 SEO 변경이 원인이라는 결론은 아직 INSUFFICIENT_EVIDENCE다. 파일에 없는 property ID·기기 필터·현재 색인 상태·query→URL 관계·배포일을 만들어 채우지 않았다.

## 발견한 파일

기본 위치: `../phase2-data/inbox/`. 일반 파일검색에서 제외됐던xlsx도 파일시스템을 직접 탐색해 읽었다.

| 위치/파일 | 실제 형식·구조 | 처리 |
|---|---|---|
| gsc/2026-08, 2026-09, 2026-10 각각 차트.csv | UTF-8, 날짜/클릭/노출/CTR/순위 | 31/30/31일 전부 확인·각 월 독립 import |
| 각 월 페이지.csv | UTF-8, 인기 페이지 | 74/60/52행 |
| 각 월 검색어 수.csv | UTF-8, 인기 검색어 | 5/10/5행 |
| 각 월 기기.csv | UTF-8 | 2/3/2행 |
| 각 월 국가.csv | UTF-8 | 13/57/15행 |
| 각 월 필터.csv | UTF-8, 필터·값 | 실제 월 시작~끝과 웹(텍스트 기반) 확인 |
| 각 월 검색 노출.csv | UTF-8, 검색 노출 헤더만 존재 | 검색노출형태의 빈 export. 사이트 전체0노출로 해석하지 않음 |
| naver/실제기간조회/daily-original.csv | CP949/EUC-KR, 첫셀빈값+90개 날짜열, 노출/클릭2행 | 90일 세로형으로 정규화 |
| 같은 폴더 pages-top30-original.xlsx | XLSX, Sheet1 A1:E31 | 실제로1행은 헤더, 데이터30행. 최초URL283클릭 행 포함 |
| 같은 폴더 queries-top30-original.xlsx | XLSX, Sheet1 A1:E31 | 실제로1행은 헤더, 데이터30행 |
| ~$pages-top30-original.xlsx | Excel owner lock 파일 | 데이터가 아니므로 읽기/복사/집계 제외 |

**24개 실제 자료 파일 = CSV22개 + XLSX2개**, 별도로 lock1개다. 원본의 해시·크기·경로·시트·분류·importId는 [재고 CSV](runs/20261104T144807899Z-92a334/source-inventory.csv)와 [전체 분석 JSON](runs/20261104T144807899Z-92a334/analysis-summary.json)에 있다. 원본은 analysis/raw의SHA-256 경로에도 복사했고 기존파일은 수정하지 않았다.

## 날짜·필터·기간 판정

네이버 첫 실제 날짜열8.06, 마지막11.03과 중간90개 열 라벨을 모두 확인했다. 사용자 설명의 연도2026을 적용한 **2026-08-06~11-03**이며 날짜 중복·누락0이다. 8.1/9.3/10.3처럼 끝0이 사라진 라벨은 기간과 전체순서가 맞는지 대조했다. 첫날+90일만으로 마지막날을 확정하지 않았다. 8월1~5일은 자료에 없으므로 추가하지 않았다.

Excel 안에는 조회 날짜가 없었다. 이후 사용자가 두Top30을 **같은8/6~11/3의90일 자료**라고 확인했으므로 USER_CONFIRMED_90_DAY_RANGE로 기록했다. [메타데이터 근거](input-metadata.json). 이 확인이 없었다면 PERIOD_UNVERIFIED로만 참고해야 하는 자료다. PC/Mobile 선택은 파일에 없으므로 FILTER_UNVERIFIED다.

GSC는 월별 Filters와 실제 Date행이 일치한다. 내보낸 필터에는 웹·날짜만 있으며 추가 필터는 기재되지 않았다. **정확한 property ID는 내보내기에 없다.** Pages 전부의FinMap 호스트를 검증하고 FINMAP_PROPERTY_UNVERIFIED로 가져왔다. sc-domain 또는 URL-prefix를 추정하지 않았다. API finalized 여부도 검증하지 못했으므로 저장 메타데이터의 finality는unknown이다. 이 제약을 명시하면서 과거 월별 관측값은 분석했다.

## 실제 import와 확보율

| 대상 | 확보율 | 한계 |
|---|---|---|
| GSC8~10월의 Daily/Pages/Queries/Device/Country | **15/15 =100%** | 정확한 property 식별·API finality는 미확인 |
| 같은3개월의 Page×Query | **0/3** | 별도 두 표를 합쳐 생성하지 않음 |
| GSC 달력 Date행 | **92/92일** |24행의CSV 노출0은 원문 그대로. 미제공값0변환 가능성 경고 유지 |
| 네이버90일 Date행 | **90/90일** |8월 달력 전체는26/31일만 확보 |
| 네이버 Top30 | **2/2표,60행** | 기간은 사용자확인, 장비조건 미확인. 전체 query가 아님 |
| 최신 Page Indexing/Inspection | **0건** | 과거99개를 현재미색인으로 취급하지 않음 |

**새 실제 import18개, 정규화540행**이다(GSC390행+네이버150행). 기존 과거자료10개·372행과 구분했다. fixture는 전부 제외했다. Search Appearance 빈3파일·Filters3파일은 성과 import가 아니라 원본/메타데이터로 보존했다.

## 기준선과 분석 산출물

- [새 baseline 요약](../phase2-data/baselines/20261104T144808172Z-c3d25b/summary.json): 기존33개·ownership80개 유지, 현재 import18개를 명시 선택.
- 528개 계획셀 중 GSC3개월×33URL의99개는 export 범위가 생겼다. 그중 표에 없는 URL은 NOT_IN_EXPORTED_ROWS다. 나머지429개 결측셀은 주로 네이버 월별URL/변경창/11월GSC다.
- 이번90일Top30에서 추가9개 URL의클릭을 확인해 [확장 보호목록](runs/20261104T144807899Z-92a334/protected-url-registry-expanded.csv)을 별도 생성했다. 기존33개를 덮지 않고 합집합42개로 보호한다.
- 현재 상태를 확정할 자료가 없어 baseline의 과거884행은 여전히CHECK_REQUIRED다. 과거INTENDED_INDEX99개는 과거분류 그대로다.
- [네이버 그래프](runs/20261104T144807899Z-92a334/figures/naver-trend.svg), [Google 그래프](runs/20261104T144807899Z-92a334/figures/google-monthly.svg). 각 그래프의 CSV도 같은run 폴더에 있다.

## 도구·검증 경계

기존 CSV importer의 날짜/검증경로를 유지하면서 명시적인미확인property·기간없는네이버참고표만 처리할 수 있게 보완했다. 새 XLSX adapter는 기존 색인감사ZIP읽기 방식을 참고하고 설치된fast-xml-parser와Node zlib만 사용했다. 수식·매크로·외부링크를 실행하지 않는다. 구형xls는 실제 제공되지 않았으며 지원불가형식은 거부한다.

기존20개 테스트를 그대로 두고 새14개를 추가했다. 헤더없음·여러시트·CTR문자/숫자서식·미확인기간·중복거부·실제두워크북·90일전체값 등을 검증한다. 최종 명령/결과는 [실행 계획](08-phase3-execution-plan.md)에 기록한다.

초기 임시PowerShell stdin의 한국어 리터럴 매칭이 빈 결과를 반환해, UTF-8 스크립트 파일로 분류를 실행했다. 임시 결과는 데이터 판정에 사용하지 않았다. `python -c "import sys; import matplotlib; ..."`는 Windows 실행권한 오류로 실행되지 않아, CSV와독립SVG를 제공했다. 이 둘은 검색데이터 결함이 아니다.

운영SEO·콘텐츠·DB·배포·색인요청은 변경/실행하지 않았다. 기존 원본·보고서·스냅샷의 시작해시는 [보존 증거](evidence/before-hashes.json)에 기록했고 종료 시 대조한다.

