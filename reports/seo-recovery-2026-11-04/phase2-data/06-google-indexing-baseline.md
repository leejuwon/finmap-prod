# Google 색인 비교 기준선

기준일: 2026-11-04 KST · 현재 색인 확인 자료: **MISSING_DATA**

## 과거와 현재를 분리

기존8/14 감사 inventory **884행**을 읽어 historical_reason/desired_index를 유지했다. 당시 **INTENDED_INDEX99개는 과거의 색인 의도 분류**이며 현재 미색인99개로 간주하지 않는다.

현재 Inspection/최신 Page Indexing 자료가 없어884행의 current_state는 전부 CHECK_REQUIRED다. 현재INDEXED 확정0개는 색인된 URL이0개라는 뜻이 아니다. **확인에 사용한 최신 관측이0개**라는 뜻이다.

[색인 비교 CSV](baselines/20261104T135033076Z-589eec/google-indexing-baseline.csv), [확인 대상143개](baselines/20261104T135033076Z-589eec/google-inspection-targets.csv).

## 비교 스키마

| 필드 | 의미 |
|---|---|
| historical_date / historical_reason | 2026-08-14 당시 제외 사유 |
| historical_desired_index | 당시 INTENDED_INDEX·EXPECTED_NOINDEX·EXPECTED_CANONICAL_ALT 등 정책 분류 |
| policy_expected | 현재 감사에서 보존하는 정책. apt 상세는 EXPECTED_NOINDEX |
| current_state | 아래6개 상태. 증거 없으면 CHECK_REQUIRED |
| checked_at / evidence_source | 실제 최신 자료를 확인한 시각과 종류 |
| google_canonical / last_crawl_time | 자료에 제공된 경우에만 기록, 없으면 빈값 |
| policy_conflict | 실제 관측과 의도적 apt noindex 정책이 다르면 검토 표시 |

| current_state | 확정에 필요한 근거 |
|---|---|
| INDEXED | 실제 URL Inspection의 색인 결과 또는 해당 URL의 명확한 최신 양성 근거 |
| CRAWLED_NOT_INDEXED | 최신 GSC의 크롤링됨·현재 미색인 결과 |
| DISCOVERED_NOT_INDEXED | 최신 GSC의 발견됨·현재 미색인 결과 |
| CANONICAL_ALTERNATE | 최신 GSC의 적절한 canonical 대체 판정 |
| INTENTIONAL_NOINDEX | 최신 noindex 관측과 기존 의도 정책을 함께 확인 |
| CHECK_REQUIRED | 자료 없음·상태 불명·동시 관측 충돌 |

HTTP200, sitemap 포함, self canonical만으로 INDEXED를 채우지 않는다. 이전 제외목록에서 사라진 URL도 자동INDEXED가 아니다. Google 선택 canonical이 외부 URL이면 그 값도 증거로 보존하고 현재 코드의 canonical을 자동 변경하지 않는다.

## 우선 확인 순서

143개는 과거INTENDED_INDEX99개, 보호33개, 신규16개를 합쳐 중복을 제거한 목록이다. 아파트 상세를 포함하는 대량 색인 요청 목록이 아니다.

먼저 EN compound-interest/goal/home-buying 도구와 KO home-buying, EN real-estate, EN tnx-basics/simple-vs-compound/apt-dashboard-home-goal-roadmap 등을 확인한다. 과거 미색인·현재 정상 HTML의 차이를 분리하기 위한 대상이며, 오류 확정 URL이라는 뜻은 아니다.

최근 포스트16개는 발행 후 짧은 기간이므로 재수집/색인 결과가 없으면 기다림과 데이터 보완을 우선한다. 기존 보호 URL에는 같은 이유로 title·canonical 변경을 제안하지 않는다.

## 사용자가 수행할 읽기 전용 확인

1. 실제 FinMap GSC 속성의 URL Inspection에 대상 URL을 입력한다. 저장된 Google 색인 결과를 읽고 URL·판정·마지막 수집일·사용자 canonical·Google canonical·확인 시각을 기록한다.
2. Page Indexing 최신 제외 사유/URL export와 화면의 업데이트일도 함께 보관한다. 제외목록의 샘플/행 제한을 전체 사이트 색인 수와 혼동하지 않는다.
3. 이 단계에서는 색인 요청, 유효성 검사 시작, 사이트맵 제출을 누르지 않는다. 저장된 결과와 Live test는 다른 정보다. API Inspection도 현재 Google에 저장된 버전의 상태를 반환한다. [공식 Inspection API 설명](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect).
4. 실제 확인한 URL만 [관측 템플릿](templates/inspection-observations.csv)에 입력한다. 불확실한 URL은 입력하지 않고 기준선의 CHECK_REQUIRED를 유지한다.

```text
url,checked_at,current_state,evidence_source,google_canonical,last_crawl_time,coverage_state
```

상태는 위6개 중 확인된5개를 사용한다. evidence_source는 GSC_URL_INSPECTION 또는 GSC_PAGE_INDEXING_EXPORT다. checked_at은 실제 확인 날짜/시각으로 입력한다. 예시 행이나 추정값은 만들지 않았다. 원본 결과/CSV는 inbox에 별도로 보관하고 템플릿을 원본 export라고 부르지 않는다.

```powershell
node scripts/search-analytics/phase2-data.js import-inspection --input="reports/seo-recovery-2026-11-04/phase2-data/inbox/inspection-observations.csv"
node scripts/search-analytics/phase2-data.js baseline
```

importer는 수동 관측의 출처를 API 검증 완료로 표시하지 않는다. 같은 URL의 확인 시각이 다른 자료는 더 늦은 관측을 사용하고, 같은 시각의 상충 자료는 CHECK_REQUIRED다. 단일 오래된 관측은 checked_at을 확인해 현재 자료로 쓸 수 있는지 수동 판단해야 한다.

## 아파트 정책 보호

/market/real-estate/apt/* 및 /en 대응의 의도적 noindex를 유지한다. 과거NOINDEX710개는 대량 복구 후보가 아니다. 실제 최신 관측이 INDEXED라도 정책과 상태 차이만 표시하고 noindex 제거·sitemap 추가·색인 요청을 하지 않는다.

이 기준선으로 Phase2B에서 미색인 원인 검토를 시작하려면 우선 대상의 최신 근거가 필요하다. 현재는 기술 코드가 정상이라는 Phase1 판정을 색인 완료 판정으로 확장할 수 없다.

