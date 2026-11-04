# 다음 작업과 Phase 2B 착수 조건

기준일: 2026-11-04 KST · 사용자 선택: **GSC·네이버 CSV 직접 내려받기**

## 최종 상태

**Overall Verdict: EXTERNAL_DATA_REQUIRED. 수집·정규화 준비는 DATA_COLLECTION_SETUP_READY다.**

| 항목 | 결과 |
|---|---|
| 실제 GSC API 수집 | 인증/속성 미설정, 권한 미검증. 호출하지 않음 |
| 사용자에게 필요한 API 설정 | CSV 방식에는 없음. 나중에 전환할 때만 서비스 계정·읽기 scope·property 권한 필요 |
| 새8~11월 실측 수집 |0개. 파일이 제공되지 않아 최신 확정일도 미확인 |
| 과거 실제 자료 재활용 |10개 CSV·372행 정규화, 원본 별도 보존 |
| 보호 URL |33개 유지, 과거 page 관측67행 연결 |
| query ownership |9월 원본80개 유지, 최신 joint 관측0행 |
| 현재 색인 |최신 증거0개, 과거884행은 현재CHECK_REQUIRED 유지 |
| 확인 대상 |143개 URL. 색인 요청 목록이 아닌 읽기 확인 대상 |
| Phase2B |현재 최신 원인/회복 분석 착수 불가. 자료 확보 후 범위별 부분 분석 가능 |

기준선 스냅샷: [baselines/20261104T135033076Z-589eec](baselines/20261104T135033076Z-589eec/summary.json). 도구는 자료가 일부 들어왔다고 자동으로 완전한 Phase2B READY를 선언하지 않는다. 기간·필터·누락·현재 색인 근거를 검토해야 한다.

## 1. 가장 먼저 내려받을 자료

1. **GSC**: 실제 대표 속성의8월·9월·10월·11월 최신 확정 구간 export. 각 기간을 별도 폴더에 넣고 Dates/Pages/Queries/Devices/Countries/Filters 원본을 보존한다. [GSC 안내](01-gsc-collection-readiness.md).
2. **네이버**: 실제 업데이트 기준일이 보이는90일 daily, 같은 조건의Top30 URL/query, 최신 수집/색인 진단. 월간 조회가 안 되면 실제 이동기간으로 보관한다. [네이버 안내](02-naver-export-guide.md).
3. **Google 현재 색인**: 우선 URL Inspection과 최신 Page Indexing 결과. 정확한 관측 시각·근거가 있는 행만 입력한다. [색인 안내](06-google-indexing-baseline.md).

데이터는 `reports/seo-recovery-2026-11-04/phase2-data/inbox/` 아래 기간별 폴더에 두면 된다. 폴더가 없으면 만든다. 키·토큰·쿠키는 필요하지 않으며 넣지 않는다. 내려받을 수 없는 기간/차원은 불가능 사유와 실제 제공 범위만 기록한다.

## 2. CSV 가져오기

프로젝트 루트에서 다음 보조 CLI를 사용한다. 아래 예시는 **실제 export의 속성·기간·필터·확정 범위가 같을 때만** 실행하고, 아니라면 화면의 정확한 값으로 바꾼다. sc-domain 속성은 이번에 연결 확인한 값이 아니다.

```powershell
node scripts/search-analytics/phase2-data.js import --engine=gsc --dataset=pages --start=2026-08-01 --end=2026-08-31 --property=sc-domain:finmaphub.com --filters=none --finality=final --input="reports/seo-recovery-2026-11-04/phase2-data/inbox/gsc/2026-08/Pages.csv"
```

Dates.csv는 dataset=daily, Queries.csv는 queries, Devices.csv는 devices, Countries.csv는 countries로 별도 가져온다. 9월/10월/최신 구간도 실제 날짜로 반복한다. Filters.csv는 성과로 import하지 말고 원본 메타데이터로 보존한다. ZIP은 먼저 압축 해제하며 원본 ZIP도 보관한다.

페이지 필터를 건 GSC Queries를 가져오는 예시는 다음과 같다. 그 페이지 필터를 **실제로 UI에 적용한 자료**에만 사용한다.

```powershell
node scripts/search-analytics/phase2-data.js import --engine=gsc --dataset=page-query --start=2026-08-01 --end=2026-08-31 --property=sc-domain:finmaphub.com --filters="page=https://www.finmaphub.com/tools/dsr-ltv-calculator" --page-url=https://www.finmaphub.com/tools/dsr-ltv-calculator --finality=final --input="reports/seo-recovery-2026-11-04/phase2-data/inbox/gsc/2026-08/dsr-queries.csv"
```

같은 방식으로 정확한 페이지 필터의 Dates.csv를 dataset=daily-pages로 가져올 수 있다. 날짜×Page×Query는 날짜 차원이 실제 파일에 있을 때만 daily-page-query로 가져온다. 단순 월간Queries에 날짜를 임의로 붙이지 않는다.

`--finality=final`은 화면에서 확정 구간임을 확인한 경우다. 알 수 없으면unknown, 잠정 자료면provisional을 사용한다. `--filters`에는 실제 국가·기기·query·page 조건을 함께 기록한다. normalized 값만 보고 원래 필터를 추정하지 않는다.

## 3. 기준선 갱신

```powershell
node scripts/search-analytics/phase2-data.js baseline
```

이 명령은 기존 raw/normalized·과거 스냅샷을 덮지 않고 새 baselines/timestamp-id를 생성한다. 출력 경로를 새 분석의 기준선으로 사용한다. 이 보고서의 초기 스냅샷 링크는 당시 상태를 유지한다.

같은 엔진/기간의 export가 여러 개라 AMBIGUOUS_MULTIPLE_EXPORTS가 나오면 어떤 property·필터·원본을 사용할지 검토한 후 명시적으로 선택할 수 있다. 다음의ID는 import 명령이 반환한 실제 importId로 대체한다.

```powershell
node scripts/search-analytics/phase2-data.js baseline --select-import-ids=ID_A,ID_B
```

선택하지 않은 원본도 삭제하지 않는다. 존재하지 않는ID나 과거 자료ID를 최신 수집 선택으로 넣으면 실패한다. 중복 자료를 합쳐 검색 성과를 늘리지 않는다.

## 4. Phase2B 분석 순서

| 순서 | 분석 | 시작 조건 |
|---|---|---|
| A | 엔진별 일별·월별 변화 | 실제 기간·최신 확정일·장비/필터·부분 구간 확인 |
| B | 핵심6개와 보호33개 손실/회복 | URL 성과가 존재하고Top30 밖/미수집을0과 구분 |
| C | 9월 변경 전후 | 실제 배포·수집일 추가. Git 시각만으로 인과 확정 금지 |
| D | query별 owner·클릭/노출/CTR | Page×Query 실제 자료 또는 출처가 명확한 수동SERP. 별도 두 표 join 금지 |
| E | Google 색인·노출 성장 | 최신 색인 관측 +실측성과 +KO/EN/국가/기기 분리 |
| F | 수정 후보 선정 | 네이버 보호 검토와CROSS_ENGINE_RISK 평가를 별도로 수행 |

GSC UI1,000행/익명query, 네이버Top30·90일/업데이트 지연 때문에 완전 자료가 불가능하면 PARTIAL_ANALYSIS로 한계를 명시한다. 특히 네이버 월별Top30이 없으면 월별일별사이트합계와 이동기간URL표를 구분한다. 0% CTR은 표본·순위를 보지 않고 결함으로 판정하지 않는다.

## 5. 변경 파일과 검증

신규 파일:

- [phase2-data.js](../../../scripts/search-analytics/phase2-data.js): CSV 인코딩/형식·결측 검증, 해시 기반 원본/정규화 보존, 보호·색인·성장 기준선 생성.
- [phase2-data.test.js](../../../scripts/search-analytics/phase2-data.test.js): 실측 과거CSV·결측/0·fixture·중복/덮어쓰기·저표본·보호 목록 등의 데이터 정확성 테스트.
- [phase2-collection.json](../../../config/search-analytics/phase2-collection.json): 수집 범위·비교창·자료 참조·배포일null·API 검토 조건.
- 이 디렉터리의 보고서7개, 원본 복사/정규화·manifest·빈 템플릿·분석 스냅샷·검증 증거.

기존 `run.js`, 기존 설정3종, package/lockfile, Phase1 보고서, 과거 실측 원본은 수정하지 않았다. 신규 helper는 기존 명령과 분리해 기존 보고서 재기록·fixture 혼입을 피했다. major upgrade·신규 의존성·대규모 리팩터링은 없다.

| 실행 명령 / 확인 | 결과 |
|---|---|
| node --check scripts/search-analytics/phase2-data.js | PASS |
| node --test scripts/search-analytics/phase2-data.test.js | PASS,20개 테스트 |
| node scripts/search-analytics/phase2-data.js prepare | PASS, 실제 과거CSV10개·372행, 보호33·ownership80·색인884 |
| node scripts/search-analytics/phase2-data.js baseline | PASS, 독립 스냅샷·528개 결측 성과 셀 생성 |
| 원본/복사본 SHA-256 |10개 일치 |
| 기존 자료·Phase1 보존 |PASS,67개 시작 해시와 동일 |
| git diff --check 및 산출물 링크/내용 점검 |PASS, 깨진 로컬 링크·줄끝 공백0, tracked 변경0. [검증 증거](evidence/validation.json) |

일회성 자료 조회 명령 `Get-Content -Encoding UTF8 reports/search-performance-input/naver-daily-2026-04-23_2026-07-19.csv -Encoding Byte -TotalCount 0`은 Encoding 중복 지정으로 실패했다. 조회 명령의 문제였으며 Node Buffer+TextDecoder로 재조회하고 실제 CP949/wide 테스트를 통과했다. 데이터 원본이나 운영 파일 수정으로 해결하지 않았다.

build/postbuild는 SEO 산출물 재생성 부작용이 있어 실행하지 않았다. 실제 API 호출·브라우저 로그인·색인 요청·사이트맵 제출·DB 작업·배포·커밋·푸시도 수행하지 않았다. 최신 계정자료·행 제한의 완결성·실제 배포일은 남은 외부 확인 사항이다.

## 보고서 목록

1. [GSC 수집 준비](01-gsc-collection-readiness.md)
2. [네이버 export 가이드](02-naver-export-guide.md)
3. [데이터 재고](03-search-data-inventory.md)
4. [정규화 규칙](04-search-data-normalization-rules.md)
5. [보호 URL 기준선](05-protected-url-performance-baseline.md)
6. [Google 색인 기준선](06-google-indexing-baseline.md)
7. 이 문서: 다음 실행과 검증

