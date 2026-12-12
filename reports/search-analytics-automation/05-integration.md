# 5. 통합 데이터 수집 설계

## 입력과 저장

| 경로 | 정규화 연결 | 원본과 주요 메타데이터 |
| --- | --- | --- |
| GSC API | 기존 `sites.list`, `gscQueryAll`, 차원 매핑을 재사용한다. 요청별 원본에서 누락을 유지하고 Phase 2의 URL·날짜·CTR 검사에 연결한다. | 요청 파라미터와 페이지별 응답 본문, 실제 property, PT 날짜, `type`, 성과 `scope`, 차원 필터, 요청/응답 집계 유형, `dataState` |
| Bing Webmaster API | 기존 `bingGet`, 재시도와 공통 행을 재사용한다. 메서드별 JSON 검증 후 사이트 일별, 상위 페이지, 상위 쿼리를 매핑한다. | 메서드별 원본 응답, 검증된 site URL, 원본 Date, 확인된 시간대와 버킷, 채널/범위, 반환 기간 |
| Naver CSV/XLSX | CSV 파서·정규화·import와 XLSX 시트 변환을 재사용한다. 범용 인박스가 파일별 등록 정보와 연결한다. | 원본 CSV/XLSX, 원본 시트 위치 및 해시, 등록 사이트, 실제 양 끝, 기기 필터, 업데이트 기준일, Top 30 커버리지 |

공통 형식의 기준은 Phase 2 컬럼이다. `engine/property/dataset/period_start/period_end/search_type/filter_scope`와 `date/page/query/country/device`, `clicks/impressions/ctr/reported_ctr/position`, `import_id/evidence_type/finality/coverage/metric_status`를 사용한다. 공급자 시간대, 집계 유형, 날짜 버킷, 수집 시각과 출처는 manifest에서 조회할 수 있게 한다. 데이터셋별 행의 키에 실제로 지원하는 차원만 포함한다. `gsc_api`, `bing_api`, `naver_export` 같은 출처 식별자로 UI 파일과 API 자료를 구별한다.

새 수집의 제안 저장 위치는 이미 Git에서 제외되는 `reports/search-performance/private/`다. 기존 경로의 소비자는 그대로 두고 새 월별 생산 경로만 연결한다. Windows에서 URL·콜론·슬래시가 경로를 깨지 않도록 property와 정규화된 필터 설정을 해시한다. 실제 값은 manifest에 보존한다.

```text
reports/search-performance/private/monthly/
  raw/<engine>/<property-key>/<start>_<end>/<search-type>/<filter-key>/<dataset>/<snapshot-id>/
  normalized/<동일한 논리 키>/rows.csv
  manifests/<동일한 논리 키>/manifest.json
  reports/<month>/<run-id>/
```

경로의 기간은 요청 범위가 있는 경우 요청 범위를, 범위 인자를 지원하지 않는 경우 검증한 응답/내보내기 기간을 사용한다. 시작일·종료일을 모르면 `unknown` 구간으로 보관하고 월별 지표에 연결하지 않는다. 검색유형은 공급자별 실제 범위(예를 들어 Bing 사이트 트래픽의 전체 vertical) 또는 미검증 값을 사용한다. 필터 식별에는 기기·국가·페이지·검색어·검색형태, 성과 scope, 집계 유형 등 결과에 영향을 주는 설정을 포함한다.

기존 해시 기반 import와 배타적 쓰기 동작을 재사용한다. 원본과 요청 의미를 해시해 동일 입력을 재사용하고 공급자 정정은 새 스냅샷 및 선택 근거로 기록한다. 같은 키의 동시 실행은 임시 출력과 배타적 게시를 사용하며 manifest 완료 후에만 분석에 노출한다. 응답 원본과 normalized, baseline을 각각 보존한다. 매니페스트는 요청/반환 범위, 관측일 수, 누락일·제한, 데이터 신선도, 공급자 집계, 검증 상태, 체크섬, 읽기 endpoint별 상태와 선택된 import ID를 기록한다. 인증 헤더, 키가 붙은 URL, 자격증명 값은 보관 항목에서 제외한다.

## 월별 비교와 추적

- 같은 엔진·property·검색유형·필터·집계 방식의 관측만 비교한다. 사이트 총량은 사이트 일별 데이터에서 계산하며 페이지·쿼리·기기 합계를 사이트 총량에 대입하지 않는다. 월별 총량과 관측 일수·일평균을 함께 표시하고 부분월은 같은 길이 구간 또는 부분월 표기로 비교한다. 2026년 8~10월과 9월 변경 창 기준선은 기존 증거와 검증 상태를 보존한다.
- 엔진별 카드 또는 열을 사용한다. 클릭과 노출의 분모 정의 및 순위 의미가 다르므로 엔진 간 합계나 평균 순위를 산출하지 않는다. 동일 집계의 CTR은 관측 클릭 합/노출 합으로 계산한다. 평균 노출 위치가 동일한 정의로 제공될 때만 노출 가중치를 사용하고, 미제공 순위는 null이다.
- 원본의 숫자 0은 출처와 함께 유지한다. 행 부재, 미제공 지표, Top N 미등재, 권한/호출 실패, 스키마 불일치, 부분 범위는 별도 상태로 표시한다. 빈 응답이나 날짜 누락으로 0을 만들지 않는다. 겹치는 Naver 일별 스냅샷은 사이트·필터·날짜별로 명시적 우선순위를 적용하고 상충값은 검토 대상으로 남긴다.
- 보호 URL 42개는 기존 확장 레지스트리의 URL과 근거를 고정 참조한다. Query Ownership 80개는 기존 Monitoring Map을 읽고 기대 URL과 관측 증거를 별도 컬럼으로 유지한다. 쿼리와 페이지가 같은 행이나 명시적으로 연결된 자료에 있어야 실제 관측 URL을 판정한다. Naver Top 30 쿼리/URL 두 파일을 조인해 소유 URL을 추정할 수 없으므로 공동 관측 없음으로 표시한다. 이후 색인 관찰은 날짜가 있는 별도 증거로 연결한다. [기존 추적 결과](../seo-recovery-2026-11-04/phase2-analysis/05-protected-url-recovery.md)
