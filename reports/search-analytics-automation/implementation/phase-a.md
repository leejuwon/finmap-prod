# FinMap Search Analytics Phase A

2026-12-12 KST · **IMPLEMENTATION_READY_AUTH_REQUIRED**

Google과 Bing은 로컬 설정 점검에서 각각 `AUTH_CONFIGURATION_REQUIRED`를 반환했다. 실계정으로 API에 연결하거나 포털 값과 대조하는 작업이 남아 있다. Naver는 기존에 보관된 일별 CSV 90행과 URL·검색어 XLSX 각 30행을 임시 검증 경로로 가져와 정규화했다.

## 구현 파일과 재사용

| 파일 | 변경 |
| --- | --- |
| `scripts/search-analytics/monthly.js` | Windows에서 실행 가능한 월별 CLI. 설정 점검과 로컬 테스트, 명시적 연결 시험, 엔진별 수집, Naver 가져오기, 보고서 생성 및 저장 검증 |
| `scripts/search-analytics/monthly-inputs.js` | GSC와 Bing의 읽기 응답 검증, 범위 및 날짜 해석, Naver CSV/XLSX 가져오기 |
| `scripts/search-analytics/monthly-store.js` | 원본·정규화본·manifest를 임시 디렉터리에 기록한 뒤 배타적 게시. SHA-256으로 입력과 아티팩트 무결성 확인 |
| `scripts/search-analytics/monthly-report.js` | 엔진·property·검색 유형·필터별 월별 표, 일별 충돌, 상세 범위, 보호 URL 42개와 Query Ownership 80개, 과거 기준선 연결 |
| `scripts/search-analytics/monthly.test.js` | 인증 없는 fixture, 실제 보관 Naver 파일, 재실행·동시 실행·중단·원본 보존 테스트 |
| `scripts/search-analytics/run.js` | 기존 Google 인증 클라이언트·페이지네이션·차원 변환과 Bing REST 호출·재시도를 공유. 새 경로가 결측 보존과 Bing 응답 바이트 수신을 명시적으로 선택 |
| `scripts/search-analytics/phase2-data.js`, `phase2-excel.js` | 기존 CSV 디코딩과 검증을 공유. 월별 import가 현재 날짜를 검증 상한으로 제공하고, 날짜가 첫 셀인 가로 CSV도 인식. XLSX는 한 번 읽은 바이트를 파서와 원본 저장에 함께 사용 |
| `package.json` | `search:monthly` 추가 |

월별 집계에는 `phase2-analysis.js`의 기존 CTR·가중 위치 집계를 재사용한다. 같은 집계 범위 안에서도 클릭이나 노출이 빠진 경우 해당 합계와 CTR은 결측으로 표시한다. 저장소의 Phase 2 설정과 기존 기준선 및 주간 CLI 산출 형식은 보존했다.

## 월별 실행

PowerShell에서 `C:\finmap`을 작업 폴더로 실행한다.

```powershell
npm.cmd run search:monthly -- check
npm.cmd run search:monthly -- test
npm.cmd run search:monthly -- verify
npm.cmd run search:monthly -- report --month=2026-11
```

실계정 연결 절차를 완료한 뒤 엔진별로 종료된 월을 수집한다.

```powershell
npm.cmd run search:monthly -- collect --engine=gsc --month=2026-11 --live
npm.cmd run search:monthly -- collect --engine=bing --month=2026-11 --live
```

GSC는 웹 검색 `type=web`과 확정 데이터 `dataState=final`을 요청한다. 일별·검색어·국가·기기는 property 집계, 페이지 및 페이지×검색어는 page 집계인지 응답에서 확인한다. 페이지×검색어는 `--page-query`를 추가할 때 요청한다. `--country=KOR`와 `--device=desktop|mobile|tablet`을 지정할 수 있고 필터 범위마다 별도 스냅샷이 생성된다. 날짜는 PT 기준이다. 상세 행에는 공급자 상위 행 및 개인정보 보호 한도가 적용된다. [Search Analytics API](https://developers.google.com/webmaster-tools/v1/searchanalytics/query)

Bing은 검증된 사이트 목록과 네 통계 메서드를 조회한다. 성공한 통계 응답은 받은 바이트 그대로 정규화 전에 저장한다. 사이트 목록에는 소유 확인 코드가 포함될 수 있어 해당 호출의 원본 해시와 대상 사이트 검증 결과를 보존한다. HTTP 실패 메시지에는 공급자가 반환한 본문이나 요청 URL을 출력하지 않는다. 일별 행은 공급자가 준 달력 날짜 또는 명시적 오프셋으로 확인한 현지 자정만 월에 배치한다. 날짜가 모호한 행은 누락 상태로 표시한다. 페이지·검색어·크롤 통계는 원래 범위의 스냅샷으로 참조할 수 있다. 사이트 일별은 Bing의 전체 vertical 범위다. [Bing 사이트 목록 응답](https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.iwebmasterapi.getusersites) · [Bing 일별 트래픽](https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.iwebmasterapi.getrankandtrafficstats)

Naver에서 내려받은 실제 시작일과 종료일에 맞춰 파일별로 가져온다. 아래 파일명과 날짜, `--device`는 다운로드한 리포트에 맞게 바꾼다. 기기 값은 `all`, `pc`, `mobile`이다.

```powershell
npm.cmd run search:monthly -- import --engine=naver --dataset=daily "--input=C:\Downloads\daily.csv" --start=2026-09-01 --end=2026-11-29 --device=all
npm.cmd run search:monthly -- import --engine=naver --dataset=pages "--input=C:\Downloads\pages.xlsx" --start=2026-09-01 --end=2026-11-29 --device=all
npm.cmd run search:monthly -- import --engine=naver --dataset=queries "--input=C:\Downloads\queries.xlsx" --start=2026-09-01 --end=2026-11-29 --device=all
npm.cmd run search:monthly -- report --month=2026-11
npm.cmd run search:monthly -- verify
```

기본 Naver 등록 사이트는 `https://www.finmaphub.com/`이다. 해당 리포트에 다른 FinMap 사이트 식별자가 있다면 `--property`로 지정한다. `--updated-through`와 `--downloaded-at`은 기록이 있을 때 YYYY-MM-DD로 추가한다. 가져온 기간과 기기는 사용자 선언으로 표시된다. 동일 property·기기·날짜의 값이 같으면 한 번만 집계하고, 값이 다르면 출처별 후보를 `conflicts`로 남겨 해당 날짜를 합계에서 제외한다. Top 30은 달력 월과 정확히 맞는 경우에만 월별 상세에 표시하며, 쿼리와 URL을 보여 주는 개별 표는 쌍으로 연결하지 않는다.

## 저장, 재실행, 보고서

실데이터 출력은 기존 Git 제외 규칙이 적용되는 `reports/search-performance/private/monthly/`에 쓴다.

```text
snapshots/<engine>/<property-hash>/<start>_<end>/<search-type>/<filter-hash>/<dataset-set-hash>/<snapshot-id>/
  raw/<dataset>/<response>.<extension>
  normalized/<dataset>.json
  manifest.json
reports/<month>/<report-id>/
  report.json
  report.md
.staging/<run-id>/
```

완료 manifest에 요청, 수집 시각, property, 범위, 일별 관측일, 누락 날짜·지표, 확정 상태, endpoint별 검증과 해시를 기록한다. 요청과 귀속 범위 및 원본이 같은 재실행은 `duplicate: true`를 반환한다. 공급자 응답이나 범위가 바뀌면 새 스냅샷이 생성된다. 동시 실행은 같은 내용의 스냅샷 하나만 게시한다. 중단·입력 검증 실패로 남은 임시 디렉터리는 보고 범위에서 제외한다. 한 엔진의 오류는 다른 엔진에서 게시한 데이터를 변경하지 않는다.

2026-09 CLI 예시는 신규 입력이 없는 상태에서 GSC·Bing·Naver를 각각 `NO_MONTHLY_INPUT`으로 출력했고 재생성 시 동일 보고서 ID를 사용했다. JSON에 보호 URL 42개, Query Ownership 80개, Naver 9월 5일 노출 변화점의 전후 구간, GSC 8~10월 UI 내보내기 기준선이 포함된다. 검증용 임시 경로에 기존 Naver 파일을 읽힌 경우 9월 30일 범위의 220클릭·26,779노출·CTR 0.82%를 재현했다. 같은 입력의 90일 URL·검색어 Top 30은 월별 집계 밖의 스냅샷으로 표시됐다. [로컬 CLI 보고서 예시](../../search-performance/private/monthly/reports/2026-09/7b669a3e596b6045ee78f42a52881a8a79e10067eeb02808b1d09a10e5dfe3f3/report.md)

## 최초 실계정 연결과 남은 확인

1. Google Cloud에서 Search Console API를 활성화하고 FinMap Search Console property에 서비스 계정의 읽기 권한을 부여한다. 저장소 밖의 JSON 파일 경로를 `GOOGLE_APPLICATION_CREDENTIALS`에, 정확한 도메인 또는 URL-prefix 식별자를 `GSC_PROPERTIES`에 지정한다.
2. Bing Webmaster Tools의 소유 확인된 사이트에 사용할 사용자 API 키를 준비하고 키와 정확한 사이트 URL을 각기 `BING_WEBMASTER_API_KEY`와 `BING_SITE_URL`에 지정한다. 기존 로컬 환경변수 또는 `.env.search.local`을 사용할 수 있다.
3. `check`에서 `CONFIGURED_NOT_LIVE_VERIFIED`를 확인한다. 이어 실제 포털에 데이터가 있는 종료된 최대 7일로 아래 명령을 각각 실행한다. `LIVE_RESPONSE_VERIFIED_UI_COMPARISON_PENDING`은 대상 property와 응답 행을 확인한 상태다. 같은 기간·scope에서 클릭과 노출을 포털과 대조한 뒤 첫 월을 수집한다.

```powershell
npm.cmd run search:monthly -- live-test --engine=gsc --start=2026-11-01 --end=2026-11-07
npm.cmd run search:monthly -- live-test --engine=bing --start=2026-11-01 --end=2026-11-07
```

Bing의 실제 날짜 버킷과 페이지·검색어 반환 기간은 이 단계에서 대조한다. 현재 날짜/기간 판정에서 불명확한 Bing 상세 통계는 스냅샷으로 보존된다. 기존 Naver 보관본은 기기 설정을 확정할 수 없어 운영 월별 저장소에 가져오지 않았다. 운영 실행에는 기기 필터를 확인한 원본을 사용한다.

## 검증 결과

- `npm.cmd run search:monthly -- test` · 신규 12개 통과. 첫 실행에서 첫 셀이 ‘날짜’인 CP949 가로 CSV가 세로 형식으로 처리되는 회귀를 재현했고, 기존 파서에서 가로 헤더를 판별하도록 수정했다.
- `npm.cmd run search:test` · 기존 assertion 23개 통과. `node --test scripts/search-analytics/phase2-data.test.js scripts/search-analytics/phase2-excel.test.js scripts/search-analytics/phase3a-diagnosis.test.js` · 기존 테스트 41개 통과.
- `npm.cmd run search:monthly -- check` · 두 API 모두 인증 설정 필요, 네트워크 호출 없음. Bing `live-test`도 인증 게이트에서 종료 코드를 1로 반환했으며 외부 호출을 시작하지 않았다.
- `npm.cmd run search:monthly -- verify` 및 `report --month=2026-09` · 운영 경로에 새 실측 입력 0건을 확인했고 로컬 보고서 재실행에서 동일 스냅샷 ID를 확인했다.
- `node --check`, `git diff --check`, `git check-ignore` · 문법·diff·저장 경로 제외 확인. Next.js 빌드 후처리에 사이트맵 생성이 포함되어 있어 이 로컬 CLI 변경은 검색 분석 전용 검사로 검증했다.
