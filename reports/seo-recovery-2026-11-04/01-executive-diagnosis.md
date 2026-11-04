# FinMap SEO Recovery & Google Growth Audit — Phase 1

기준일: **2026-11-04, Asia/Seoul** · 대상: `finmaphub.com` / 대표 호스트 `https://www.finmaphub.com` · 저장소 HEAD: `253d3f127c143af70f33821e501adeaef090bab1`

## Overall Verdict

**INSUFFICIENT_EVIDENCE — 네이버 하락의 현재 원인과 Google 성장 정체 원인을 확정할 검색 성과 데이터가 부족하다.**

**TECHNICAL_SPOT_CHECK_PASS_WITH_NON_BLOCKING_FINDINGS**: 라이브 표본에서 사이트 전체 색인·수집 장애는 확인되지 않았다. 즉시 운영 수정이 필요한 **확인된 P0는 0건**이다. 이는 전체 URL·과거 장애·실제 검색로봇 접근에 대한 무결성 보증이 아니다.

Phase 1에서는 운영 코드·콘텐츠·설정·DB·배포 파일을 수정하지 않았다. 공개 HTTP GET, 파일 읽기, Git 조회와 읽기 전용 JSON-LD 검증만 수행하고, 이 디렉터리의 보고서 8개만 신규 생성했다. 색인 요청·사이트맵 제출·배포·커밋·푸시는 수행하지 않았다.

## 판정 기준과 핵심 증거

| 코드 | 의미 |
|---|---|
| CONFIRMED_CURRENT | 11월 4일 라이브 또는 현재 소스에서 직접 확인 |
| HISTORICAL_CONFIRMED | 당시 원자료/보고서에 근거한 과거 사실. 현재 상태와 구분 |
| HYPOTHESIS / INSUFFICIENT_EVIDENCE | 인과관계 또는 현재 검색 성과를 검증할 근거 부족 |
| MISSING_DATA | 해당 기간·차원의 실제 데이터 없음. 0으로 대체 금지 |
| PROTECTED_URL | 과거 검색 성과가 있거나 통제 대상으로 보호할 URL |
| CROSS_ENGINE_RISK | 두 검색엔진에 영향을 줄 수 있는 변경 |

| ID | 확인 내용 | 근거와 범위 |
|---|---|---|
| E01 | 대표 호스트 정규화 정상 | HTTP www/non-www, HTTPS non-www → HTTPS www, 각각 301. 경로 보존도 표본 확인 |
| E02 | 공개 수집 차단 증거 없음 | robots 200, `/` 허용. 일반·Yeti·Googlebot UA의 복리 페이지 GET 200. 실제 로봇 IP/WAF 정책은 미검증 |
| E03 | 사이트맵 정상 | 라이브 228개 고유 URL = KO 121 + EN 107. 네 XML 파일이 로컬과 일치. 금지 패턴·포스트 누락 0 |
| E04 | 주요 페이지 HTML 정상 | 압축 재검증 56개 경로: 의도한 페이지 55개 200, 존재하지 않는 EN 글 1개 404. 55개 모두 H1 1개·self canonical·title/description·초기 HTML 확인 |
| E05 | 보호 정책 유지 | 실제 아파트 상세 KO/EN에 meta noindex + X-Robots-Tag noindex. sitemap 제외. 현재 12개 포스트의 명시적 hreflang opt-out 유지 |
| E06 | 9월 최종 정상 판정 유지 | 9/17 Query Ownership CLEAR 79 / REVIEW 1 / CONFLICT 0, TRUE_CANNIBALIZATION 0, QUERY_BOUNDARY_WEAK 1, 깨진 hreflang·KO 스키마 충돌 0 |
| E07 | 영문 구조화 데이터 정합성 개선 후보 | 기존 로컬 HTML의 EN 59개에 Article + BlogPosting. 그중 headline 차이 21개, 발행일 차이 3개, 수정일 차이/누락 3개. 일부 라이브 재확인. KO에는 동일 중복 0 |
| E08 | 문맥 링크가 적은 신규 글 존재 | 현재 167개 포스트 본문 그래프 975개 연결, 없는 포스트 목적지 0. 본문 유입 0개인 글 22개 중 10월 신규 7개. 카테고리·자동 관련 글 링크가 있어 orphan 확정 아님 |
| E09 | 최신 성과 자료 없음 | GSC/네이버 8·9·10월 완전한 실측 성과 및 최신 확정 성과 MISSING_DATA. 9월 보고서에 제한적인 사용자 제공 관측만 존재 |
| E10 | 테스트 데이터의 실적 오인 방지 필요 | `search-performance/normalized/2026-08-06/`는 example.com fixture. manifest READY도 실제 인증·FinMap 데이터의 증명이 아님 |

E04는 전체 사이트 전수 라이브 크롤링이 아니다. 전체 현재 소스와 기존 정적 HTML도 별도로 확인했다. [기술 감사와 URL별 표](03-technical-seo-audit.md), [원자료·수집 제약](08-required-external-data.md)에 상세 범위를 기록했다.

## 확인된 문제와 확인되지 않은 설명

확인된 개선 대상은 **일부 EN Article 메타데이터 불일치**, **일부 신규 글의 본문 문맥 유입 부족**, **최신 검색 성과 수집 공백**이다. 앞의 두 항목이 노출 감소를 일으켰다는 인과관계는 확인되지 않았다. 수집 공백은 진단의 제약이지 검색엔진 순위 하락의 직접 원인이 아니다.

전면 robots 차단, 주요 계산기 unintended noindex, canonical의 다른 호스트 지정, KO/EN 전면 매핑 오류, 사이트맵의 아파트 상세 혼입, 모든 본문의 CSR 전용 렌더링, 현재 전면 5xx는 **검사 범위에서 확인되지 않았다**. 이들을 확정 원인으로 보고 수정하지 않는다.

## 네이버 하락 원인 후보 TOP 5

아래 순서는 **검증 우선순위**다. 현재 순위·변화율·원인 확정 순위가 아니다. 현재 인과 판정은 모두 INSUFFICIENT_EVIDENCE다.

| 순서 | 후보 | 지지 증거 / 반대·한계 | 다음 검증 |
|---|---|---|---|
| 1 | 대출·주택구매 쿼리에서 URL 선택/순위 재분배 | 9/15 과거 손실의 큰 부분이 DSR에 집중. Mortgage는 증가. **9/15 의도 분리 수정 완료**이므로 옛 중복을 현재 문제로 단정 금지 | DSR/Home-buying/Mortgage의 동일 쿼리·기기별 변경 전후 노출 URL 비교 |
| 2 | 복리·CAGR 헤드 쿼리 경쟁력 또는 쿼리 폭 축소 | 9월 손실 관측은 있음. DCA는 반대 방향의 긍정 관측. 9/3 수정 실패라는 증거는 없음 | 고정 query 집합의 순위·노출·검색 결과 유형 비교 |
| 3 | 수요·기기·SERP 구성 변화 | 과거 노출 감소에 비해 CTR 유지. 그 자체로 알고리즘 변경·수요 감소를 증명하지 않음 | 동일 query·device 고정, 경쟁 결과와 검색 수요 분리 |
| 4 | 1억원 owner/supporting 경계의 잔여 약함 | 9/17 최종 판정 QUERY_BOUNDARY_WEAK 1건. 실제 충돌 0건 판정 유지. 사이트 전체 하락을 설명하기에는 범위가 작음 | 세 관련 글의 query→URL 교체 및 실측 성과 |
| 5 | 과거 간헐 수집·응답·캐시 문제 | 현재 GET/UA/SSR은 정상. 과거 로그 부재로만 남는 낮은 근거의 가설 | Yeti 검증 IP 로그, WAF 차단·429/5xx·수집일 이력 |

[네이버 회복 계획](04-naver-ranking-recovery.md)은 이미 적용된 9월 수정을 재실행하지 않고 그 효과부터 검증한다.

## Google 노출 부족 원인 후보 TOP 5

| 순서 | 후보 | 증거와 한계 |
|---|---|---|
| 1 | 색인 대상 페이지의 미색인 지속 | 8/14 GSC 제외 자료에 INTENDED_INDEX 99개. 당시 소스 오류 0. **현재 99개가 계속 미색인인지는 미확인** |
| 2 | 넓은 검색 주제에서 수요·의도·경쟁력 부족 | 7월 실측 Google 표본이 작고 비브랜드 query가 매우 제한적. 현재 콘텐츠 품질/권위 부족이나 패널티를 확정하지 않음 |
| 3 | 일부 페이지 발견·재수집 및 내부 연결의 약함 | 본문 유입 0인 글 22개, 신규 7개. 카테고리·sitemap 링크가 있으므로 크롤링 불가/고아 페이지로 재분류하지 않음 |
| 4 | 10월 말 신규 URL의 짧은 관찰 기간 | 10/29 발행 16개 URL은 현재 모두 200이며 sitemap 포함. 약 6일 경과만으로 실패 판단 불가. 9월 이전 부진 원인은 될 수 없음 |
| 5 | 일부 기존 EN 구조화 데이터의 의미 불일치 | headline/date 차이는 직접 확인. 색인 차단이나 전체 Google 노출 감소를 설명하는 증거는 없음 |

외부 링크·경쟁 사이트 대비 신뢰도와 실제 검색 수요는 MISSING_DATA다. 검색엔진의 자동 선택 결과를 보지 않고 품질 패널티나 도메인 문제를 확정하지 않는다.

## 보호·공통 위험·P0

- **PROTECTED_URL**: 네이버 과거 Top30의 30개 URL 전부, Mortgage/Home-buying의 9월 관측 URL, Google 클릭 이력이 있는 홈과 Goal. 정확한 목록·보호 근거는 [위험 매트릭스](06-cross-engine-risk-matrix.md)에 있다. Top30의 No는 SERP 순위가 아니다.
- **보호 필드**: title·H1·canonical·slug·hreflang은 기본 변경 금지. 공통 렌더러·내부 링크·description·스키마·robots·redirect도 CROSS_ENGINE_RISK 심사 대상이다. EN URL도 Google 전용 안전 영역이 아니다.
- **보존 정책**: KO/EN 아파트 상세 noindex, 실제 번역이 없는 EN URL의 404, 12개 opt-out, 다른 slug를 쓰는 DCA 언어 매핑, 홈에만 x-default, 기존 1억원 owner/supporting 역할.
- **즉시 수정 가능한 확인된 P0: 없음.** 장애가 새로 재현될 때만 해당 URL의 잘못된 수집 차단·5xx·noindex·canonical을 제한적으로 교정하는 후보를 활성화한다. 이번 단계는 교정하지 않는다.

## 외부 데이터와 Phase 2 권고

가장 먼저 8·9·10월 GSC/네이버 원자료, 최신 확정일, GSC URL Inspection·Page Indexing·Crawl Stats와 네이버 수집/색인 진단을 확보한다. 자격증명·쿠키·토큰 대신 export 또는 로컬 읽기 전용 인증을 사용한다. [요청 데이터와 안전한 수집 방법](08-required-external-data.md)을 따른다.

Phase 2는 **성과 기준선 확보 → 보호 URL 고정 → 미색인 상태 분류 → 신규/비보호 URL 소규모 실험 → 14~28일 관찰** 순서로 권장한다. EN 스키마 정합성 정리도 대상 URL의 네이버 이력을 먼저 확인한다. 순위·클릭 향상을 보장하거나 데이터 부재 상태에서 대규모 제목 수정·URL 통합·색인 확장을 권고하지 않는다. [후보별 실행 조건](07-prioritized-action-plan.md).

## 보고서 안내

1. 이 문서: 진단 결론과 가설
2. [기존 작업·Git 타임라인](02-historical-change-timeline.md)
3. [기술 SEO·실사이트 검사](03-technical-seo-audit.md)
4. [네이버 회복·관찰](04-naver-ranking-recovery.md)
5. [Google 색인·노출 성장](05-google-indexing-growth.md)
6. [보호 URL·공통 위험](06-cross-engine-risk-matrix.md)
7. [P0~P3 실행 후보](07-prioritized-action-plan.md)
8. [필요 외부 데이터·수집 방법](08-required-external-data.md)
