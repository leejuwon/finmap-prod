# Phase 3B — 문맥 링크 1개 패치

작성일: 2026-11-05 KST · **Overall Verdict: PATCH_READY_FOR_REVIEW_NO_DEPLOY**

수정한 운영 콘텐츠는 [급여 자동화 Markdown](../../../content/posts/personalFinance/ko/four-account-salary-automation.md) **1개**다. 출발·목적지 모두 신규 비보호 KO 글이다. 다른 글·계산기·공통 SEO 코드·메타데이터는 수정하지 않았다. 운영 배포·색인 요청·사이트맵 제출·DB 변경·commit/push는 수행하지 않았다.

## 변경 내용과 이유

출발: `/posts/personalFinance/four-account-salary-automation`

목적지: `/posts/personalFinance/home-price-by-monthly-mortgage-payment`

월급 배분표 다음 문단에서 월세·자동차 할부·돌봄 등 가구별 필수 지출 때문에 같은 소득도 저축 여력이 다르다고 설명한다. 이 문단 뒤, 완충 잔액 설명 앞에 다음 한 문장을 추가했다.

> 주택 구입을 준비한다면 [생활비를 남기고 감당할 월 대출 상환액을 정하는 방법](https://www.finmaphub.com/posts/personalFinance/home-price-by-monthly-mortgage-payment)을 참고해 고정비 예산을 먼저 점검하세요.

급여 배분을 시작하는 독자가 집을 살 예정인 경우, 투자 자동이체를 정하기 전에 생활비를 남기고 감당할 월 상환액을 점검할 수 있다. 목적지 글은 은행 승인 한도가 아닌 가계 현금흐름을 다루므로 출발 문맥과 맞는다. 기존 DSR·구매예산·원리금 계산기의 owner를 대체하지 않는다.

설명형 앵커 1개이며 키워드 반복, 기존 앵커 변경, 새 섹션·FAQ·도구 CTA 추가는 없다. 원문에 없던 금융 수치나 정책 주장을 넣지 않았다.

## Diff

```diff
 250만원 사례에서 월세가 예상보다 20만원 높다면 ... 소득이 같아도 가구의 필수 지출은 다릅니다.

+주택 구입을 준비한다면 [생활비를 남기고 감당할 월 대출 상환액을 정하는 방법](/posts/personalFinance/home-price-by-monthly-mortgage-payment)을 참고해 고정비 예산을 먼저 점검하세요.
+
 완충 잔액은 이번 달에만 쓸 여유금이 아닙니다. ...
```

위 문맥은 가독성을 위해 줄였으며 [정확한 patch](evidence/content.patch), [수정 전 원본](evidence/source-before.md), [추가 문장](evidence/added-paragraph.txt)을 별도 보존했다. 추가 문장과 문단 구분을 제거하면 원래 파일과 바이트 단위로 같아진다. 추가량은 230바이트이며 기존 줄바꿈을 변환하지 않았다.

## 검증과 검토 범위

- 실제 `lib/posts.js` 로더로 생성한 HTML에서 새 `a[href]` 1개와 기존 링크 6개 보존을 확인했다.
- 출발·목적지의 현재 공개 HTTP 200·self-canonical을 확인했다. 운영 응답은 배포 전 상태이며 새 링크가 없는 것이 정상이다.
- frontmatter·날짜·제목·본문 heading·기존 JSON-LD는 동일하다. 보호 URL 42개·Query Ownership 80개 및 기존 자료도 유지됐다.
- 작업 시작 시 기존 파일 1,591개 중 허용된 Markdown 외 **1,590개 해시가 동일**하다. 새 보고서·증거 파일은 별도로 추가했다.

[문맥 링크 검증](02-context-link-validation.md), [보호 정책 비교](03-protected-seo-policy-comparison.md), [배포·성과 기록](04-deployment-performance-record.md), [7~42일 관찰](05-observation-plan.md), [두 번째 후보 보류](06-next-candidate-review.md).

이 패치는 네이버·Google 공통 영향이 있을 수 있는 **CROSS_ENGINE_RISK / MEDIUM**의 제한 실험이다. 9월 네이버 하락의 직접 해결책이나 색인·클릭 개선 성공으로 판정하지 않는다. 로컬 검토 준비 상태이며 배포 승인은 별도다.
