# 네이버 Search Advisor CSV 확보 가이드

기준일: 2026-11-04 KST · 자동 Search Advisor 성과 API가 없다는 Phase1 판단 유지

## 먼저 실제 제공 기간을 확인

네이버 공식 안내는 **업데이트 기준일로부터 최근90일**, 기준일은 약1주 전 데이터이며 조회 구간은1/7/30/60/90일이다. query/URL은 클릭 기준 Top30이다. 오늘을 끝점으로 가정하거나 이 표의 No를 SERP 순위로 읽지 않는다. [공식 노출·클릭 안내](https://searchadvisor.naver.com/guide/report-expose-ctr).

예를 들어 화면의 업데이트 기준일이10/28이라면 최근90일은7/31~10/28이 될 수 있다. 이 경우8·9월 일별 자료는 범위 안에 있지만10월31일까지나11월 실적은 아직 없다. **이 날짜는 계산 예시이며 실제 계정의 기준일은 확인하지 못했다.** 제공 밖의 구간은 NOT_YET_AVAILABLE 또는 OUTSIDE_RETENTION으로 기록하고 과거 저장본이 있는지 확인한다.

## 다운로드 순서

1. Search Advisor 웹마스터 도구에 로그인해 실제 등록된 FinMap 대표 호스트를 선택한다. 사이트 삭제·재등록·소유확인 변경은 하지 않는다.
2. 콘텐츠 노출 및 클릭/검색 실적 화면에서 업데이트 기준일, 실제 조회 시작·종료일, PC/Mobile/전체 장비 조건을 기록한다.
3. 우선 제공되는 가장 긴90일의 일별 노출·클릭 CSV와, 같은 조건의 Top30 URL·Top30 query를 각각 다운로드한다. 원본 확장자·인코딩을 바꾸지 않는다.
4. UI에 사용자 지정 날짜가 실제 제공된다면8·9·10월을 각각 내보낸다. 없으면 일별90일 원본에서 해당 월에 실제 존재하는 날짜만 분리할 수 있다. Top30 URL/query의 월별 값을 일별 사이트 합계로 복원할 수는 없다.
5. 30/60/90일 요약 및 가능한 과거 저장본을 별도 파일로 보관한다. 서로 겹치는 이동기간은 더하거나 빼서 월별 Top30을 만들지 않는다.
6. 사이트 진단·수집 현황에서 색인 집계와 수집제한·색인제외·SEO 문제 URL을 가능한 범위에서 다운로드한다. 진단일·자료 업데이트일·마지막 수집일도 기록한다.

사이트 진단은 최근90일 수집 문서 기반이고, 정상 색인은 개별 URL 전체 목록을 제공하지 않을 수 있다. 문제 URL 다운로드에도 제한이 있으므로 전체 전수 자료라고 단정하지 않는다. [공식 사이트 진단 안내](https://searchadvisor.naver.com/guide/report-diagnosis).

## 요청 기간별 보관표

| 요청 | 일별 노출/클릭 | URL/query | 진단 |
|---|---|---|---|
| 8/1~31 | 제공되는90일 범위 또는 과거 저장본에서 확보 | 실제 월별 조회가 가능할 때만 월간, 아니면 정확한 이동기간 표시 | 8월 당시 저장본 없으면 현재 진단으로 소급 대체 금지 |
| 9/1~30 | 같은 방법 | 같은 방법, 9/3·15~17 전후 자료는 실제 범위 표시 | 당시 수집/색인 이력은 별도 확보 |
| 10/1~31 | 아직 끝점 미제공이면 partial 표시 | 월 전체와10월 일부를 혼용하지 않음 | 최신 진단은 별도 기준일로 보존 |
| 최신 | 플랫폼이 제공하는 실제 끝점까지 | 같은 끝점·장비 조건의Top30 | 현재 진단일 명시 |

별도 query×URL×date, 평균순위는 Search Advisor 자료에 없으면 **NOT_SUPPORTED_BY_SOURCE**다. Top30 밖의 URL/query는 NOT_IN_TOP_N이며0클릭/0노출로 채우지 않는다. 네이버 검색 실적과 다른 검색 섹션/광고 실적을 합치지 않는다.

## 원본을 넣을 위치와 파일명

다운로드한 파일은 다음처럼 월/이동기간별 폴더에 보관한다. 아래는 예시 이름이며 실제 날짜는 화면의 기간으로 대체한다. 경로에 인증정보를 넣지 않는다.

```text
phase2-data/inbox/naver/2026-08/                  # 실제 월간 export가 가능한 경우
phase2-data/inbox/naver/ACTUAL_START_ACTUAL_END/  # 90일 또는 이동기간 원본
    daily-original.csv
    pages-top30-original.csv
    queries-top30-original.csv
    diagnosis-original.csv
```

Excel로 다시 저장해 CP949를 UTF-8로 덮거나, wide표의 날짜 열을 고쳐 저장하지 않는다. 가져오기 도구가 원본 바이트를 raw/imports에 복사하고 별도 UTF-8 정규화 파일을 만든다. 제공된ZIP도 보존하고, importer에는 압축 해제한CSV를 지정한다.

## 가져오기 예시

아래 날짜는 **10/28 기준90일 자료를 실제로 받은 경우에만** 쓰는 예시다. 실제 다운로드가 이 범위라는 뜻은 아니다. 프로젝트 루트에서 실행한다.

```powershell
node scripts/search-analytics/phase2-data.js import --engine=naver --dataset=daily --start=2026-07-31 --end=2026-10-28 --property=https://www.finmaphub.com/ --filters=device=all --finality=final --coverage=DAILY_EXPORT --input="reports/seo-recovery-2026-11-04/phase2-data/inbox/naver/daily-original.csv"
```

같은 기간의 Top30은 `--dataset=pages` 또는 `--dataset=queries`, `--coverage=TOP_30_EXPORTED_ROWS`로 각각 가져온다. PC만 다운로드했다면 filters도 PC로 바꾼다. 확정 여부를 확인할 수 없으면 `--finality=unknown`을 쓴다.

원본에 날짜가 세로로 있으면 날짜값을 읽는다. 날짜가 가로 열이면 **명시한 시작/종료일의 일수와 모든 열 라벨**을 대조한 뒤 날짜를 복원한다. `4.3`처럼 Excel에서 끝0이 사라진 라벨도 기간·열 순서가 맞을 때만4/30으로 복원할 수 있다. 임의 연도/일자를 추측하거나 열 개수가 다른 표를 강제로 맞추지 않는다.

가져오기 후 `baseline`을 실행하면 새 스냅샷이 생성된다. 90일 일별 자료에서 월별 사이트 합계는 날짜가 완전할 때만 계산할 수 있다. 월별 보호 URL 성과는 해당 URL표가 실제 월간인지 별도로 확인해야 한다.

## 수집/색인 진단 보관

진단 원본은 inbox에서 보존한다. 현재 성과 importer는 진단 CSV를 클릭/노출 자료로 읽지 않는다. Google 색인 관측 CSV와 네이버 진단을 섞지 않는다. 아파트 상세의 의도적인 noindex, 정상301·canonical 대체는 Phase1 정책에 따라 구분한다.

자료가 없는 상태에서 수집 요청·색인 요청·사이트맵 재제출·robots 변경을 실행하지 않는다. [다음 단계](07-next-action-plan.md).
