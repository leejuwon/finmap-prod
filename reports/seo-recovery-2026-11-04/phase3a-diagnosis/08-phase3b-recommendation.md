# Phase 3A 종합 판정과 Phase 3B 권고

진단일: **2026-11-05 KST** · 기존 성과 기준일 2026-11-04 · 실측 마지막 날짜 11/03

**Overall Verdict: PARTIAL_DIAGNOSIS_WITH_EXTERNAL_EVIDENCE_REQUIRED**

네이버의 지속적인 노출 수준 하락은 확인됐다. 주요 변화점 후보는 9/4~7, 단일 분할의 최적값은 9/5다. 현재 직접 점검한 핵심·신규 URL에는 기술적 색인 차단이 보이지 않는다. 특정 SEO 수정, 현재 미색인, 카니발라이제이션 또는 패널티를 원인으로 확정할 근거는 부족하다.

## 완료한 진단과 원인 후보 TOP5

검증 우선순위이며 발생확률이나 확정 원인 순위가 아니다.

| 순서 | 원인 후보 | 지지 증거 | 반증·우선순위 하향 조건 |
|---|---|---|---|
| 1 | 주요 query의 결과 위치·노출 폭 축소 | 노출의 큰 수준 변화가 9/5 부근에서 여러 분석에 공통. ltv계산기 33,400노출·3클릭 | 고정 query의 현재 위치가 유지되고 해당 query의 수요 감소로 설명되면 메타 수정 근거 약화 |
| 2 | query 구성·수요·결과 영역 변화 | 노출 손실이 클릭보다 크고 CTR 0.47→0.93%. 최근 28일 CTR은 거의 동일 | 같은 query·기기·영역 구성이 유지되고 실제 기술 차단이 확인되면 기술 조사 우선 |
| 3 | 대표 URL 선택 또는 의도 경계 변화 | LTV 단일과 LTV+DSR의 CTR 차이, 한도·예산·상환 query의 설계 경계 | 현재 DSR·Home-buying 분리가 유지되고 실제 owner가 안정적이면 재분리·제목 변경 금지 |
| 4 | 과거 Yeti/WAF/응답 장애 또는 수집 지연 | 큰 사이트 수준 변화는 이런 경우에도 가능하나 현재 지지 로그 없음 | verified bot 로그·수집 이력이 정상이라면 원인 우선순위 하향. 현재 200만으로 과거를 반증하지 않음 |
| 5 | 9/3 변경 후 재평가·재수집 과정 | Git 변경과 9/4~7 변화가 시간상 가까움 | 실제 배포가 변화점 이후거나 수집이 없었다면 약화. 클릭 변화 후보는 8/30으로 더 앞서며 단독 원인 주장에 제약 |

9/15~17과 10월 말 작업은 최초 큰 노출 감소 이후다. 이후 회복 수준의 검토 대상이지만 최초 하락의 선행 원인으로 취급하지 않는다. 중순 뒤 10/2~15 반등이 있었으나 이후 다시 낮아졌다. 최근 7일 +14.04%는 최근 28일 -9.72%와 함께 보아야 하며 지속 회복은 아직 미확인이다.

## 결과별 후속 판단

| 대상 | 완료 결과 | Phase 3B 진입 가능 여부 |
|---|---|---|
| 현재 기술 P0 | 28개 콘텐츠 URL·카테고리 6개·robots/sitemap 등 총 41 GET 모두 200, 조사 콘텐츠 self·H1·SSR 정상 | **기술 패치 착수 근거 없음**. 재현되는 비의도 차단이 나오면 URL별 별도 검토 |
| 네이버 보호 42개 | 목록 유지. 직접 GET 확인 8개, 미재검사 34개. Query Ownership 80개·opt-out 12개 보존 | **보호 메타·URL·정책 변경 착수 불가**. query→URL·수집 근거 필요 |
| 네이버 SERP | 자동 조회 미실행. 16개 query와 우선 TOP10 조사표 완료 | 수동 증거 수집 즉시 착수 가능 |
| Google 집계 | 속성 125/322/42, Pages 394/1,584/172를 집계 단위 차이로 구분 | 합계 불일치만으로 중복 색인 수정 금지 |
| Google 현재 색인 | 주요 10개 응답 정상, 과거 제외 사유와 월별 성과 대조. 저장 Inspection 없음 | 현재 색인 판정·미색인 원인 확정 불가 |
| 신규 글 내부링크 | 16개 모두 sitemap·카테고리 발견 가능. 본문 유입 0 신규 7개 재확인 | 비보호 신규 글 간 문맥 링크 **1~2개 제한 편집안 작성은 조건부 가능**. 이번에는 변경 안 함 |
| CTR·전면 콘텐츠 수정 | Google 저표본, 네이버 query별 실제 URL·순위 없음 | 일괄 title/H1 변경·리라이트·owner 통합 보류 |

Phase 3B의 첫 편집 후보는 신규 월상환 예산 글로 향하는 급여 자동화 글의 문맥 링크, 신규 Compound/DCA 선택 글로 향하는 월배당 총수익 글의 문맥 링크다. 출발·목적 모두 비보호 신규 URL이며 기존 내용과 실제 query 의도를 확인한 뒤 각각 1개 수준으로 검토한다. **CROSS_ENGINE_RISK·MEDIUM**이며 검색 효과를 보장하지 않는다. 현재 색인을 확인하고 배포·재수집 시각을 기록한 뒤 14~28일, 저표본이면 28~42일 관찰한다.

## 반드시 필요한 수동 증거

우선 `ltv계산기`와 `ltv dsr 계산기`의 현재 결과 URL·순위·경쟁 유형, GSC 정확한 속성 문자열, 네이버 기기 필터, 핵심 7개 수집 진단, 주요 Google URL 저장 Inspection, 9/3 실제 배포·가능한 재수집일을 확보한다. [20개 우선 체크리스트](06-manual-verification-checklist.md)에 화면·기록값·필요 이유와 템플릿을 제공했다. 키·토큰·쿠키는 필요 없다. 이미 받은 CSV·Excel은 다시 가져오지 않았다.

## 산출물

1. [네이버 하락 시점·요일·7/14일 평균](01-naver-drop-timeline.md)
2. [16개 query·TOP10·LTV 비교](02-naver-query-serp-investigation.md)
3. [핵심 7개 라이브·소스·성과 감사](03-core-calculator-audit.md)
4. [Google 공식 집계와 주요 10개 색인 검토](04-google-data-and-indexing-review.md)
5. [신규 16개 발견 경로·링크 7개 후보](05-new-content-link-opportunities.md)
6. [수동 확인 20개·기록 시트](06-manual-verification-checklist.md)
7. [62개 URL 위험·후보 매트릭스](07-risk-and-change-candidate-matrix.md)

정량 결과는 [진단 JSON](data/diagnosis-summary.json), 원문 HTTP 증거는 evidence/live-core.json 및 live-content.json, Git 증거는 evidence/git-change-evidence.json에 보관했다. 실제 수집 시각은 UTC 원문과 KST 작성일을 구별했다. 기존 보고서 23개와 기준선·정규화 자료를 재사용하고, 과거 판단을 최신 상태로 덮어쓰지 않았다.

## 변경·검증 범위

이번 신규 파일은 보고서·분석 CSV/JSON·공개 응답 사본과 분석 보조 스크립트뿐이다. `scripts/search-analytics/phase3a-live.js`는 공개 GET만, `phase3a-diagnosis.js`는 기존 정규화 자료의 오프라인 분석만 수행한다. 신규 `phase3a-diagnosis.test.js`의 7개 검증은 이동평균·변화점·HTML 읽기·query 결측·내부링크·현재 응답의 판정 경계를 확인한다. 기존 수집기·검증기·앱 파일은 수정하지 않았다.

실행한 명령: `node scripts/search-analytics/phase3a-live.js core`, `node scripts/search-analytics/phase3a-live.js content`, `node scripts/search-analytics/phase3a-diagnosis.js`, 두 보조 스크립트의 `node --check`, `node --test scripts/search-analytics/phase3a-diagnosis.test.js`. 신규 테스트 7개는 모두 통과했다. build/postbuild·기존 보고서 재생성 검증기는 실행하지 않았다.

검증은 신규 테스트 **7/7 통과**, 기존 운영·자료·보고서·스냅샷 **1,511개 SHA-256 유지**, 공개 응답 **41개 해시·200 상태 확인**, 보호 42개·소유권 80개·본문 연결 975개 보존, 신규 글 16개 발견 경로, query 결측·수동 빈 템플릿, 보고서 8개·체크리스트 20개·로컬 링크 검사를 통과했다. [최종 검증](evidence/final-verification.json). 해시 대조는 `node reports/seo-recovery-2026-11-04/phase3a-diagnosis/evidence/verify-phase3a.js`로 재현할 수 있다.

초기 파일 탐색의 경로/PowerShell 오류와 sandbox 네트워크 EACCES는 도구 환경 문제였고, 실제 경로 확인 및 승인된 공개 GET 실행으로 해결했다. 애플리케이션 오류나 검색봇 차단의 증거로 사용하지 않았다. [오류·해결 기록](evidence/tooling-notes.md).

운영 SEO·계산기 기능·콘텐츠·DB·서버 설정·사이트맵을 수정하지 않았고 배포·색인 요청·사이트맵 제출·commit/push도 하지 않았다.
