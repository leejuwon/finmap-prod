# GSC 수집 준비 상태 — Phase 2A

기준일: 2026-11-04 KST · 작업 유형: DATA_COLLECTION_AND_BASELINE_PREPARATION

## Overall Verdict

**EXTERNAL_DATA_REQUIRED / DATA_COLLECTION_SETUP_READY**

사용자가 선택한 **GSC·네이버 CSV 직접 내려받기** 방식으로 준비했다. 최신 실측 자료를 다운로드하거나 API로 수집하는 데 성공한 것은 아니다. 기존 실제 CSV 10개·372행을 별도 원본/정규화 경로로 보존했고, 보호 URL·query ownership·과거 색인 기준선을 생성했다.

운영 페이지·포스트·title/H1·canonical·hreflang·sitemap·robots·DB·배포 환경은 수정하지 않았다. 기존 API runner, package.json, 의존성도 그대로다. 신규 데이터용 보조 스크립트·테스트·설정만 추가했다.

## 실제 연결 점검

| 항목 | 결과 |
|---|---|
| googleapis·dotenv 설치 | 사용 가능, 신규 의존성 없음 |
| .env.search.local / .env.search | 둘 다 없음 |
| GOOGLE_APPLICATION_CREDENTIALS | 미설정, 경로/키 값 출력 없음 |
| GSC_PROPERTIES | 미설정 |
| 실제 FinMap property의 sites.list 결과 | 미확보 |
| 서비스 계정 property 접근 권한 | 미검증. 접근 불가 판정이 아니라 인증 미설정 |
| 현재 API 수집 가능 여부 | 이 환경에서 실행 준비 미완료 |
| 실제 API 호출 | 없음. 사용자 선택에 따라 CSV 방식 우선 |
| 신규 8~11월 실측 export | 아직 제공되지 않음 |

[readiness.json](readiness.json)은 최초 준비 시점의 상태다. 이후 상태는 아래 명령으로 비밀값 없이 다시 확인할 수 있다.

```powershell
node scripts/search-analytics/phase2-data.js readiness
```

## 기존 구현 검토와 별도 경로를 택한 이유

`scripts/search-analytics/run.js`, 기존 설정 3종, API 설정 가이드, package.json의 search 명령을 검토했다.

| 항목 | 기존 동작 | 이번 대응 |
|---|---|---|
| 인증·API scope | webmasters.readonly, sites.list·Search Analytics 조회 | 기존 구현 유지, 임의 인증 생성 안 함 |
| 차원 | daily/pages/queries/devices/countries/page_query | CSV 가져오기도 대응. date×page×query는 실제 자료가 있는 경우만 지원 |
| 월별 저장 | 같은 runDate의 normalized 파일명을 재사용 | 기존 명령으로 월별 연속 실행하지 않음 |
| property별 저장 | 여러 property가 같은 CSV를 덮을 수 있음 | 가져오기 ID에 property·기간·차원·필터·원본 해시 포함 |
| fixture | example.com을 실제 경로에 출력할 수 있음 | 기존 fixture 전부 제외. 새 CLI의 fixture 옵션·외부 property/URL 거부 |
| daily 빈 날짜 | 기존 normalizer가 일부 날짜를 0으로 채움 | 새 가져오기에서는 결측 목록만 기록, 0 채우기 없음 |
| 날짜·확정 | GSC PT, 기본 lag3. dataState 생략은 API상 final | 날짜를 임의 최신 확정일로 확정하지 않음. 수동 export의 finality 별도 선언 |
| pagination | 25,000행씩 startRow 증가, 소스 상한100만 | 실제 API의 반환 제한과 별개. 현재 UI CSV에는 API pagination을 적용하지 않음 |

공식 API는 요청당 최대25,000행이며 일별 search type당 반환 자료는 최대50,000행이다. page+query는 부하가 큰 조회이므로 향후 API를 사용하면 월간 기본 차원부터 순차 조회하고, 일별 상세는 필요한 기간만 나눈다. 429/일시적5xx에 제한된 재시도와 대기를 적용하고 quota 초과 시 중단·추후 재개한다. [API 명세](https://developers.google.com/webmaster-tools/v1/searchanalytics/query), [반환 자료 제한](https://developers.google.com/webmaster-tools/v1/how-tos/all-your-data), [quota](https://developers.google.com/webmaster-tools/limits).

새 CLI는 네트워크 수집기를 중복 구현하지 않는다. 기존 runner를 고치지 않고 **수동 CSV의 안전한 가져오기와 기준선 생성**을 담당한다. 나중에 API 방식으로 전환할 때는 runner의 출력 경로를 period/property별로 분리하는 별도 작은 패치가 필요하다.

## 사용자 작업 — 지금은 CSV만 준비하면 됨

1. GSC에서 실제 FinMap 속성을 선택한다. Domain property 또는 대표 HTTPS www URL-prefix 중 어느 것인지 정확히 기록한다. 이 환경에서는 실제 속성을 확인하지 못했다.
2. 검색 실적 → 검색 결과에서 검색유형 웹, 클릭·노출·CTR·평균 게재순위 네 지표를 켠다. 국가·기기·페이지·query 필터를 기록한다.
3. 8/1~31, 9/1~30, 10/1~31, 11/1~실제 확정 끝점을 **각각** 선택한다. 11월 확정일은 이번에 확인되지 않았다. 최신 점선/잠정 자료가 섞이면 final로 선언하지 않는다.
4. 각 기간을 CSV로 내보낸다. 다운로드 ZIP이 제공되면 원본 ZIP을 보관하고 압축을 푼 CSV도 원문 그대로 둔다. Dates/Pages/Queries/Devices/Countries/Filters 같은 파일을 기간별 폴더에 보관한다.
5. property·실제 기간·필터·제공 끝점·확정 여부를 [등록 템플릿](templates/export-register.csv)에 기록한다. 같은 이름의 Pages.csv가 월별로 덮이지 않게 한다.

GSC UI export는 대표 행1,000개로 제한될 수 있고, 익명 query도 빠질 수 있다. 화면의 `-`/`~`는 CSV에서0으로 나올 수 있으므로 화면 상태도 같이 기록한다. [Google 공식 export 설명](https://support.google.com/webmasters/answer/12919797?hl=en).

Page×Query는 별도 Pages/Queries 탭을 행 순서로 합쳐 만들지 않는다. 우선 핵심6개 계산기에 **정확한 페이지 필터**를 각각 걸고 Queries를 export하면 해당 page의 query 자료를 얻을 수 있다. 이 경우 필터 URL을 명시해 가져온다. UI로 날짜×Page×Query 전체를 얻을 수 없다면 MISSING_DATA로 남기고 API 전환 시 검토한다.

## 향후 API를 원할 경우에만 필요한 설정

현재 CSV 수집에는 서비스 계정이 필요하지 않다. 나중에 전환할 경우 소유자가 기존 [API 설정 가이드](../../../docs/search-analytics-api-setup.md)를 참고해 Search Console API를 활성화하고 서비스 계정 키를 저장소 밖에 보관한다. 소유자가 실제 GSC property에 해당 계정의 필요한 읽기 권한을 부여한 뒤 로컬 환경에 경로와 정확한 property를 설정해야 한다. 키·토큰·쿠키는 채팅/보고서에 넣지 않는다.

Performance와 URL Inspection의 권한 범위는 동일하다고 가정하지 않는다. 공식 권한표에서 restricted user의 Inspection은 제한되므로 부족한 기능은 소유자/권한 있는 사용자가 수동 확인한다. API의 readonly scope와 property 권한을 각각 확인한다. [Google 권한표](https://support.google.com/webmasters/answer/7687615).

기존 discovery/fetch 명령은 이번 실행하지 않았다. 실제 인증 준비 전 `READY` fixture manifest를 FinMap 연결 성공으로 재사용하지 않는다. [실행·가져오기 안내](07-next-action-plan.md).
