# 위험·수정 후보 매트릭스

진단일: 2026-11-05 KST · 실행 상태: 전부 PLAN_ONLY_NO_OPERATIONAL_CHANGE

## 분류 결과

확인된 기술적 색인 차단은 **0건**이다. 핵심 보호 URL의 title/H1/slug/canonical/hreflang 변경, robots/noindex/sitemap 변경, owner/supporting 통합, 계산기 기능 수정은 근거 확보 전 금지다. 보호 URL 42개, 포스트 Query Ownership 80개, 아파트 상세 noindex, hreflang opt-out 12개를 보존한다.

| 분류 | 현재 대상·증거 | 수정 필요 여부 |
|---|---|---|
| VERIFIED_TECHNICAL_ISSUE | 현재 확정 대상 없음. 조사한 28개 콘텐츠 URL은 200·self·H1 1개·주요 SSR·noindex 없음 | 즉시 수정 P0 없음 |
| QUERY_INTENT_REVIEW | LTV/DSR, 복리/적립식, 금리/상환액, EN TNX/FX | 현재 query·URL·경쟁 유형을 먼저 확인 |
| RANKING_REVIEW_REQUIRED | 16개 지정 query. Top30 미등재 포함 | 실제 SERP 순위가 없으므로 메타 변경 불가 |
| INDEXING_EVIDENCE_REQUIRED | Google 주요 10개, 보호 42개 및 신규 글의 현재 상태 | 계정의 저장된 Inspection 결과 필요 |
| SAFE_CHANGE_CANDIDATE | 신규 비보호 글 간 문맥 링크 7개 검토안 | 범위가 작은 편집 후보일 뿐 이번에는 변경 안 함 |
| PROTECTED_NO_CHANGE | 보호 URL 42개와 기존 정상 정책 | 현행 유지. 8개만 이번 직접 GET 확인, 나머지 34개는 미재검사 |
| INSUFFICIENT_EVIDENCE | 9월 변경의 인과효과, 개별 URL 손실량, 실제 봇 장애·경쟁 결과 | 결론·롤백·성과 보장 금지 |

상태들은 질문의 차원에 따라 병존한다. 예를 들어 DSR은 보호·순위 조사·색인 증거 필요가 동시에 해당한다. ‘HTTP 정상’과 ‘색인됨’을 혼동하지 않는다.

## URL별 우선 조치

| URL / 대상 | 실제 근거 | 권고·변경 전 조건 | 영향·위험 / 관찰 |
|---|---|---|---|
| /tools/dsr-ltv-calculator | 네이버 223클릭·53,509노출, 현재 한도 중심 title/H1·200 | ltv계산기와 ltv dsr 계산기의 현재 URL·순위 비교. title/H1 금지 | 양 엔진 HIGH·보호 / 14~28일 |
| /tools/compound-interest | 네이버 94/20,351, GSC 47→3노출 | 복리와 적립식 query의 URL 확인, 현재 색인 검사. 기존 작업 반복 금지 | 양 엔진 HIGH·보호 / 14~28일 |
| /tools/cagr-calculator | 네이버 16/4,161, 10월 GSC 행 없음 | 현재 CAGR 순위·저장 색인. 행 없음은 0 아님 | 양 엔진 HIGH·보호 / 14~28일 |
| /tools/home-buying-budget-calculator | 네이버 73/4,444, 현재 예산 의도 분리 | 보호 필드 유지. 현재 네이버 owner·Google 과거 Discovered 상태 확인 | 양 엔진 HIGH·보호 / 14~28일 |
| /tools/mortgage-loan-calculator | 네이버 283/37,460, 누적 클릭 최대 | 상환액 query를 변경 없는 참고 대상으로 추적. 월별 대조군 검증은 별도 | 양 엔진 HIGH·보호 / 14~28일 |
| /tools/dca-calculator | 네이버 2/253, Google 10월 5노출 | 저표본 관찰, 도구와 dca-guide 경계 보존 | 양 엔진 HIGH·보호 / 28일 |
| /market/real-estate/seoul-top100 | 현재 2026-10 기준 100행 SSR, 네이버 1/40 | 지역 query·현재 수집 확인. 상세 noindex 유지 | 양 엔진 HIGH·보호 / 14~28일 |
| /tools/goal-simulator | Google 8월 클릭 2개·10월 8노출 | 현재 색인·실제 query 확인. 기존 클릭 유입 보전 | 양 엔진 HIGH·보호 / 28일 |
| EN Compound·Goal | 현재 정상 HTML, 과거 Crawled not indexed | 저장 Inspection 결과로 현재 상태 확정. KO canonical 통합 금지 | 양 엔진 MEDIUM / 28~42일 |
| EN TNX·FX | 현재 정상 HTML·schema 내용 정합, 낮은 관측 순위 또는 표본 | 현재 색인·해설 vs 현재 수치 조회 의도 확인. 0클릭만으로 문구 변경 금지 | 양 엔진 MEDIUM / 28~42일 |
| 신규 7개 문맥 링크 | 본문 유입 0, sitemap·카테고리는 정상 | 비보호 신규 글에서 문맥에 맞는 링크 1개씩 검토. title·본문 대규모 개편 없음 | CROSS_ENGINE_RISK·MEDIUM / 재수집 후 14~28일, 저표본 28~42일 |

네이버 값은 8/6~11/3 Top30 누적이며 Google 값은 Pages 월별이다. 모든 후보의 정성 기대는 원인 범위 축소, 기존 유입 보전, 발견 경로·문맥 이해 보강이다. 예상 클릭 수나 회복률은 만들지 않는다. [전체 62개 URL 매트릭스](data/url-risk-matrix.csv), [링크 7개 검토안](data/context-link-candidates.csv), [42개 보호 상태](data/protected-url-current-status.csv).

## 공통 위험과 검증

title/H1과 본문·내부링크는 양 엔진의 관련성·검색어 소유권에 영향을 줄 수 있다. canonical/hreflang/redirect는 대표 URL·언어 매핑을 바꾸고 robots/noindex/sitemap은 수집·색인 범위를 바꾼다. 어떤 항목도 Google 전용 무위험 수정으로 단정하지 않는다. EN도 네이버 영향이 없다고 가정하지 않는다.

링크 실험을 별도로 실행한다면 출발/목적 URL과 기존 내용·앵커·색인 상태를 보존하고 한 번에 1~2개만 검토한다. 기존 도구 owner의 제목이나 주요 앵커는 바꾸지 않는다. 실제 배포 시각·재수집일을 기록한 뒤 같은 query·기기·기간에서 양 엔진을 관찰한다. 짧은 총합 변동을 실패로 간주해 즉시 연속 수정하지 않는다.

기술 오류가 실제로 재현되면 해당 URL의 응답·UA·발생 시각·정책 예외를 확보한 후 P0 제한 패치안을 작성할 수 있다. 현재는 그 진입 조건이 충족되지 않았다.
