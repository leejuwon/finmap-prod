# 검색 데이터 재고와 확보 범위

기준일: 2026-11-04 KST · Overall Verdict: **EXTERNAL_DATA_REQUIRED**

## 실제 확보와 재처리의 구분

- **이번 새 외부 수집 성공: 0건.** API 호출·계정 로그인·새 CSV 다운로드를 하지 않았다. 사용자가 CSV를 직접 내려받는 방식을 선택했다.
- **기존 실측 자료 재처리: 10개 CSV, 372개 관측 행.** 원본 파일은 수정하지 않고 raw에 바이트 단위 복사, normalized에 UTF-8 파생본을 생성했다.
- 8·9·10월 및11월 최신 확정 성과는 여전히 MISSING_DATA다. 과거 자료 처리 건수를 최신 수집 성공 건수로 보고하지 않는다.
- example.com 기반 기존 GSC fixture 6종은 FIXTURE_EXCLUDED로만 재고에 기록했다. 원본을 복사하거나 실제 성과 합계에 넣지 않았다.

[기계 판독 재고](data-inventory.json), [계획](collection-plan.json), [초기 연결 상태](readiness.json).

## 정규화한 과거 실제 파일

| 엔진 | 차원 | 보관 기간 | 행 수 | 인코딩 | 용도 |
|---|---|---|---:|---|---|
| naver | daily | 2026-04-23~2026-07-19 | 88 | CP949/EUC-KR | 과거 실측, 현재 비교 제외 |
| gsc | pages | 2026-04-23~2026-07-19 | 33 | UTF-8 | 과거 실측, 현재 비교 제외 |
| gsc | pages | 2026-07-22~2026-07-28 | 59 | UTF-8 | 과거 실측, 현재 비교 제외 |
| gsc | daily | 2026-06-17~2026-07-19 | 33 | UTF-8 | 과거 실측, 현재 비교 제외 |
| gsc | queries | 2026-07-22~2026-07-28 | 2 | UTF-8 | 과거 실측, 현재 비교 제외 |
| naver | queries | 2026-04-23~2026-07-19 | 30 | CP949/EUC-KR | 과거 실측, 현재 비교 제외 |
| naver | pages | 2026-04-23~2026-07-19 | 30 | CP949/EUC-KR | 과거 실측, 현재 비교 제외 |
| gsc | queries | 2026-04-23~2026-07-19 | 5 | UTF-8 | 과거 실측, 현재 비교 제외 |
| gsc | queries | 2026-07-15~2026-07-21 | 25 | UTF-8 | 과거 실측, 현재 비교 제외 |
| gsc | pages | 2026-07-15~2026-07-21 | 67 | UTF-8 | 과거 실측, 현재 비교 제외 |

4/23~7/19라고 적힌 GSC daily의 실제 Date행은6/17~7/19라서 이 범위로 따로 기록했다. Pages/Queries의 필터 파일 기간은4/23~7/19이나 실제 export property/필터·완결성을 다시 검증하지 못했으므로 property=HISTORICAL_PROPERTY_UNVERIFIED, finality=unknown, filter_scope=UNKNOWN_LEGACY_FILTERS다. URL 호스트만 보고 GSC property를 만들어내지 않았다.

네이버 Top30의 합630클릭/84,267노출과 daily623클릭/83,117노출은 같지 않다. GSC도 날짜/페이지/query 및 과거 요약 간 차이가 있다. 이를 합쳐 전체 성과를 만들거나 원자료를 보정하지 않는다. 각 표의 기간·필터·집계 단위를 다시 확인해야 한다.

## 요청 기간의 확보 상태

| 요청 범위 | GSC Daily/Pages/Queries/Device/Country | GSC Page×Query / 일별 상세 | 네이버 daily·Top30 | 최신 색인 |
|---|---|---|---|---|
| 8월 | MISSING_DATA | MISSING_DATA | MISSING_DATA, 제공 기간 확인 필요 | 당시8/14 제외 자료만 존재 |
| 9월 | MISSING_DATA | MISSING_DATA | 일부 과거 보고서 관측만 존재, 월간 원본 없음 | MISSING_DATA |
| 10월 | MISSING_DATA | MISSING_DATA | MISSING_DATA, 월말까지 제공되는지 확인 필요 | MISSING_DATA |
| 11/1~실제 확정 끝점 | MISSING_DATA | MISSING_DATA | 미제공일 수 있음. 실제 기준일 필요 | MISSING_DATA |
| 9/3·15~17 전후 추가 창 | MISSING_DATA | MISSING_DATA | 실제 같은 기간 export가 가능한지 미확인 | MISSING_DATA |

수집 계획의 기본 슬롯은 GSC6차원×4기간=24개, 네이버3차원×4기간=12개다. 이는36개 파일을 반드시 모두 받을 수 있다는 뜻이 아니다. 네이버는 UI의 제공 범위/이동기간·Top30 한계가 있고, GSC Page×Query는 개별 필터 export나 API가 추가로 필요하다. 없는 교차자료는 그대로 결측으로 남긴다.

## 생성한 분석 기준선

현재 선택한 스냅샷: **baselines/20261104T135033076Z-589eec**. 이전 실행의 스냅샷도 삭제하거나 덮지 않았다. 이후 baseline 명령은 새 timestamp 디렉터리를 만들고 콘솔에 경로를 출력한다.

| 파일 | 행/항목 수 | 의미 |
|---|---:|---|
| [보호 URL 등록표](baselines/20261104T135033076Z-589eec/protected-url-registry.csv) | 33 | Phase1과 같은 경로·보호 근거 |
| [기간별 보호 URL 성과](baselines/20261104T135033076Z-589eec/protected-url-performance.csv) | 528 | 월4개+변경창4개 ×2엔진×33URL. 현재 모두 MISSING_DATA |
| [과거 보호 URL 관측](baselines/20261104T135033076Z-589eec/protected-url-historical-observations.csv) | 67 | 기존 page export 중 보호 URL에 매핑된 관측. 기간/엔진을 더하지 않음 |
| [query ownership 원본 사본](baselines/20261104T135033076Z-589eec/query-ownership-preserved.json) | 80 | 원래 역할·query·판정 유지 |
| [최신 query 소유권 관측](baselines/20261104T135033076Z-589eec/query-ownership-observations.csv) | 0 | 최신 joint 데이터 없음, 헤더만 생성 |
| [Google 색인 비교](baselines/20261104T135033076Z-589eec/google-indexing-baseline.csv) | 884 | 과거와 현재 구분. 현재 확인0개 |
| [색인 확인 대상](baselines/20261104T135033076Z-589eec/google-inspection-targets.csv) | 143 | 과거 의도된 색인·보호·신규 URL 합집합 |
| [Google 성장 분류](baselines/20261104T135033076Z-589eec/google-growth-classification.csv) | 185 | 포스트167개+중복 제외 기타 보호 URL18개 |
| [동일 일수 비교](baselines/20261104T135033076Z-589eec/google-comparison-observations.csv) | 185 | 28일 전후 창. 현재 비교 가능 자료 없음 |
| [사이트 일별→월간 기준선](baselines/20261104T135033076Z-589eec/site-daily-period-baseline.csv) | 8 | 4기간×2엔진, 아직 모두 MISSING_DATA |
| [스냅샷 요약](baselines/20261104T135033076Z-589eec/summary.json) | 1 | 새 실제 자료0·Phase2B 미준비 |

원본의0과 미수집을 구별하기 위해 기준선의 결측 지표는 빈 CSV셀/JSON null이다. 모든 행을 미색인·무노출·CTR 불량으로 자동 분류하지 않았다.

## 보존 구조

```text
phase2-data/
  inbox/                           사용자가 내려받을 원본의 작업 위치
  raw/imports/{engine}/{기간}/{차원}/{id}/export.csv
  normalized/imports/{engine}/{기간}/{차원}/{id}/rows.csv
  manifests/imports/{id}.json
  raw/inspection/{id}/export.csv
  normalized/inspection/{id}/rows.csv
  baselines/{timestamp-id}/         매 실행마다 독립 스냅샷
  templates/                       빈 양식, 실제 성과 아님
  evidence/                        보존 해시·검증 결과
```

가져오기 ID는 원본 바이트와 선언한 property·기간·차원·필터 등 메타데이터의 SHA-256에 기반한다. 같은 원본/메타데이터를 다시 넣으면 ALREADY_IMPORTED에 해당하는 결과로 재사용하고, 다른 월·property는 별도 경로가 된다. 기존 파일이 다른 내용이면 덮지 않고 실패한다. 여러 export가 같은 비교 셀에 해당하면 합치지 않고 AMBIGUOUS_MULTIPLE_EXPORTS로 표시한다.

기존 Phase1 보고서·과거 검색 자료67개의 시작 해시는 [보존 증거](evidence/preserved-input-hashes.json)에 기록했다. 최종 점검에서 이들과 운영 tracked 파일의 변경 여부를 확인한다. 새 raw는 원본 SHA-256과 복사본 SHA-256을 대조했다.

