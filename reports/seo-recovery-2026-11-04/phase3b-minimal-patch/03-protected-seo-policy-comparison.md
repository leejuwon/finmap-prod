# 기존 SEO 보호 정책 비교

작성일: 2026-11-05 KST · 보호 필드 변경 없음

| 보호 항목 | 수정 전후 | 검증 범위 |
|---|---|---|
| 출발 글 frontmatter 전체 | 바이트 동일 | title·description·slug·link·lang·tags·tool·날짜 포함 |
| datePublished/dateModified | 둘 다 2026-10-29 유지 | 본문 링크만 추가하라는 작업 범위 준수 |
| H1 | 변경 없음 | 기존 post.title 및 렌더러 동일, 본문 heading 트리 동일 |
| canonical | 변경 없음 | 출발 KO self URL 입력·SeoHead 로직 동일. 현재 운영 응답도 self |
| hreflang | 변경 없음 | 출발 KO/EN 존재 판정·매핑 동일, 목적지 EN을 만들지 않음 |
| 보호 URL 42개 | 직접 수정 0개 | 출발·목적지는 목록 밖. 기존 콘텐츠·페이지·공통 코드 해시 대조 |
| Query Ownership 80개 | 내용·행수 동일 | 원본 Monitoring Map 및 기존 기준선 해시 유지 |
| 기존 anchor 6개 | href·문자열·순서 동일 | 새 링크 1개만 추가 |
| 자동 관련 글 | 선택 입력·로직 동일 | 태그·도구·카테고리·발행일 불변, scoring 파일 불변 |
| 자동 도구 CTA | 입력·로직 동일 | `tool: [goal]`·disableRelatedTools=false 유지, 본문을 추론 입력으로 쓰지 않음 |
| 계산기 기능·공통 SEO | 변경 없음 | 모든 기존 파일 중 허용된 Markdown 하나만 해시 변경 |
| sitemap/robots/noindex | 변경 없음 | 생성기·public 산출물·아파트 상세 의도적 noindex 유지 |
| hreflang opt-out | 변경 없음 | 기존 포스트 12개 등 관련 파일 불변 |
| package/lock·의존성 | 변경 없음 | 신규 설치 없음 |
| 두 번째 후보 | 변경 없음 | monthly-dividend 글과 compound-vs-dca 글 모두 해시 유지 |

작업 시작 시 보존 대상 1,591개 중 출발 Markdown만 변경됐고 나머지 1,590개는 동일하다. 기존 Phase 1~3A 보고서·실측 자료·수동 템플릿도 포함한다. [수정 전 해시](evidence/before-hashes.json), [검증 결과](evidence/verification.json).

본문 링크를 추가해 출발 글의 읽기 분량 같은 파생값은 소폭 달라질 수 있다. 이를 frontmatter나 자동 CTA 구조 변경으로 보지 않는다. 공통 UI를 실제 브라우저에서 다시 확인한 것은 아니며, 관련 글·CTA의 선택 입력과 코드가 동일하다는 소스 검증이다.

## 검색 의도와 위험

출발 글은 급여·고정비·생활비·저축의 배분 운영을 설명한다. 목적지는 생활비와 기존 부채를 남긴 뒤 감당 가능한 주택대출 월 상환액을 정하는 설명글이다. 신규 링크는 ‘주택 구입을 준비한다면’이라는 조건으로 범위를 제한한다.

DSR은 한도·부채 제약, Home-buying은 현금·부대비용, Mortgage는 월상환액 계산이라는 기존 도구 owner를 유지한다. 계산기 이름을 반복해 owner query를 빼앗는 앵커나 신규 메타데이터는 없다. 같은 목적의 owner/supporting 통합도 없다.

위 구조적 보존은 검색 순위가 반드시 유지된다는 보장이 아니다. 내부링크는 네이버·Google 모두에 영향을 줄 수 있어 **CROSS_ENGINE_RISK / MEDIUM**으로 관리한다. 이번 링크를 9월 5일 변화점이나 9월 3일 수정의 인과관계와 연결하지 않는다.
