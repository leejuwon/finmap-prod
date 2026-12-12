# 1. 기존 구현 재사용 범위

2026-12-12 KST · READ_ONLY_ANALYSIS

| 구성 | 구현 상태와 재사용 지점 |
| --- | --- |
| `scripts/search-analytics/run.js` | GSC와 Bing 읽기 수집, 공통 CSV 행, 일시적 오류 재시도, 실행 manifest, 주간 비교 및 Markdown/CSV 보고서 생성. `reports/search-performance/`에 기록한다. GA4도 같은 CLI를 사용하므로 통합 작업에서는 엔진별 명령을 호출한다. |
| `scripts/search-analytics/phase2-data.js` | GSC·Naver CSV 파싱과 메타데이터 검증, 인코딩 처리(UTF-8/EUC-KR), 날짜·URL·지표 정규화, 해시 기반 import 및 기준선 스냅샷, 수동 색인 관찰 import. `raw/imports`, `normalized/imports`, `manifests/imports`, `baselines/<runId>`를 사용한다. |
| `scripts/search-analytics/phase2-excel.js` | Naver XLSX 시트 읽기, 쿼리·URL 표 분류, 보고 CTR과 계산 CTR 구분. 잠금 파일은 건너뛰고 구형 바이너리 XLS는 지원하지 않는다. |
| `scripts/search-analytics/phase2-analysis.js` | 원본 SHA-256 보관, XLSX 파생 CSV, 월별·7일·28일·변경 전후 관측, 보호 URL·쿼리군·성장 후보, 실행별 CSV/JSON/SVG 및 날짜가 고정된 기존 보고서 생성. 기존 인박스, 단일 네이버 일별 파일, 2026년 월/기간에 결합되어 있다. 분석의 파싱·집계 함수를 재사용하고 현재 배치 진입점은 보존한다. |
| `config/search-analytics/` | `tracked-pages.json`은 주간 추적 목록, `query-families.json`은 쿼리군, `thresholds.json`은 판정 기준, `phase2-collection.json`은 과거 월/변경 창, 허용 호스트, 기준선 자료 경로와 API 검토 기본값을 지정한다. `networkCollectionImplementedHere: false`는 Phase 2 범위에 해당한다. |
| `docs/search-analytics-api-setup.md` | Windows 로컬 인증과 현재 CLI 진입점의 출발점. `config:check`는 GA4까지 검사하고 기존 foundation 보고서를 쓰므로 새 연결 테스트에서 생략할 수 있다. |

## 보존할 기준선

- Phase 2에서 GSC 2026년 8~10월의 UI CSV를 비교했다. 웹·날짜는 확인됐고 export의 정확한 property와 API 확정 상태는 미검증이다. 새 API 자료에 확인된 property를 기록하고 과거 자료의 출처·검증 상태를 유지한다. [기존 import 검증](../seo-recovery-2026-11-04/phase2-analysis/01-import-validation.md)
- Naver 기존 일별 CSV는 2026-08-06~11-03 90일 관측이다. 해당 기간의 URL/검색어 XLSX는 Top 30 기간 집계다. 8월·11월은 부분월이며, Top 30 수치를 월별 URL/검색어 값으로 배분할 근거가 없다. [기존 Naver 분석](../seo-recovery-2026-11-04/phase2-analysis/02-naver-performance-analysis.md)
- `phase2-data`의 기준선에는 원래 보호 URL 33개와 Query Ownership 80행이 들어 있다. `phase2-analysis`는 추가 관측 9개를 합쳐 보호 URL 42개를 별도 산출했다. 다음 수집에서는 검증된 42개 확장 목록과 원래 33개 근거를 함께 참조한다. [42개 목록](../seo-recovery-2026-11-04/phase2-analysis/runs/20261104T144807899Z-92a334/protected-url-registry-expanded.csv) · [80개 기준선 원본](../naver-ko-final-monitoring-baseline-2026-09-17.json)

## 실제 연결 상태

현재 PowerShell 프로세스에서 GSC·Bing 필수 환경변수 네 개의 존재 여부만 확인했고 모두 비어 있었다. `run.js`가 읽는 `.env.search.local`과 `.env.search`도 없다. 설치된 `googleapis`는 174.0.1이다. 보관된 GSC discovery와 Bing manifest는 자격증명 설정 표시가 false인 상태에서도 READY를 보여 주며 fixture 분기와 일치한다. Phase 2 readiness에는 권한 미검증이 기록돼 있다. 이 분석에서 인증 호출은 수행하지 않았다.

검증은 `npm.cmd run search:test` 23개 assertion과 `node --test scripts/search-analytics/phase2-excel.test.js` 14개 테스트로 진행했다. 기존 정규화와 fixture 동작을 확인했다. 운영 연결과 월별 무덮어쓰기 검증은 다음 구현의 검수 항목이다.
