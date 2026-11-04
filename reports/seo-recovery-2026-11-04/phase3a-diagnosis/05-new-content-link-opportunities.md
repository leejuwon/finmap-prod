# 신규 16개 글의 발견 경로와 문맥 링크 후보

진단일: 2026-11-05 KST · 실제 링크 추가 없음

## 재검증 결과

기존 글까지 167개 원문을 읽어 본문 링크 그래프를 재계산했다. **고유 방향 연결 975개, 본문 유입 0인 글 22개, 그중 신규 글 7개**로 Phase 1 결과와 일치한다. 신규 16개는 모두 현재 **200·라이브 sitemap 포함·동일 언어 카테고리의 실제 HTML 링크 존재**다. 따라서 7개를 발견 경로가 전혀 없는 고아 페이지나 확인된 색인 오류로 재분류하지 않는다.

자동 관련 글은 소스의 태그·도구·카테고리 점수와 상위 5개 선택을 모델링했다. 167×5=835개 모델 연결이다. 별도로 직접 GET한 18개 포스트의 `__NEXT_DATA__` 및 실제 anchor에서 90개 관련 글 연결을 읽었다. **모델 전체와 실제 라이브 표본은 구분**한다. 모델 유입이 있고 표본 유입이 0인 것은 전체 사이트에서 자동 링크가 없다는 뜻이 아니다.

## 16개별 현황

아래 행은 모두 sitemap·카테고리 링크가 현재 확인됐다. 자동 관련 유입은 ‘모델 전체/직접 관측 표본’이다. 모든 URL의 현재 Google 색인은 확인 필요이며 10월 GSC 행 없음은 0노출이 아니다.

| 언어 / slug (category) | 본문 유입 | 자동 관련 유입 모델/표본 | 계산기 관계 |
|---|---:|---:|---|
| KO four-account-salary-automation (personalFinance) | 0 | 4 / 1 | 자동 CTA Goal·Compound, 본문 역할은 급여 배분 |
| EN four-account-salary-automation (personalFinance) | 0 | 2 / 0 | 자동 CTA Goal·Compound, 현금흐름 설명 |
| KO compound-vs-dca-calculator-guide (personalFinance) | 0 | 4 / 1 | 본문 Compound·DCA, 자동 CTA에 Goal도 있음 |
| EN compound-vs-dca-calculator-guide (personalFinance) | 0 | 5 / 0 | 동일 언어 Compound·DCA 선택 안내 |
| KO home-price-by-monthly-mortgage-payment (personalFinance) | 0 | 0 / 0 | 자동 CTA Mortgage·DSR·Home-buying. 생활비→감당 월상환액 의도 |
| KO inflation-down-prices-still-high (economicInfo) | 2 | 2 / 2 | tool: [] 유지 |
| EN inflation-down-prices-still-high (economicInfo) | 2 | 2 / 2 | tool: [] 유지 |
| KO usdkrw-100won-rise-household-cost (economicInfo) | 1 | 1 / 1 | tool: [] 유지 |
| EN usdkrw-100won-rise-household-cost (economicInfo) | 1 | 2 / 2 | tool: [] 유지 |
| KO low-unemployment-hard-to-find-job (economicInfo) | 0 | 1 / 1 | tool: [] 유지 |
| EN low-unemployment-hard-to-find-job (economicInfo) | 1 | 2 / 2 | tool: [] 유지 |
| KO etf-real-cost-tracking-error-premium (investingInfo) | 2 | 2 / 2 | 본문 CAGR 링크 있음, 자동 CTA는 opt-out |
| EN etf-real-cost-tracking-error-premium (investingInfo) | 1 | 1 / 1 | 본문 EN CAGR 링크 있음, 자동 CTA는 opt-out |
| KO monthly-dividend-etf-total-return-trap (investingInfo) | 2 | 2 / 2 | tool: [] 유지 |
| EN monthly-dividend-etf-total-return-trap (investingInfo) | 1 | 1 / 1 | tool: [] 유지 |
| KO korea-listed-vs-us-listed-etf-tax-cost (investingInfo) | 0 | 2 / 2 | tool: [] 유지、KO 전용 |

실제 URL·출처·현재 상태는 [16개 상세 CSV](data/new-content-link-audit.csv), [본문 그래프](data/contextual-post-edges.csv), [자동 관련 모델](data/related-post-source-model.csv), [라이브 표본](data/related-post-live-sample.csv)에 있다. KO는 `/posts/{category}/{slug}`, EN은 `/en/posts/{category}/{slug}`다.

## 유입 0인 7개 우선 검토

아래는 신규 비보호 글에서 신규 비보호 글로 연결할 **검토안**이다. 문맥을 실제로 읽어 필요성을 판단했으며 문장을 작성·삽입하거나 기존 앵커를 바꾸지 않았다. 전체 7개를 한 번에 실행하라는 뜻도 아니다.

| 대상 URL | 제안하는 출발 글 | 연결할 문맥·독자 이익 | 우선도 |
|---|---|---|---|
| /posts/personalFinance/four-account-salary-automation | /posts/personalFinance/home-price-by-monthly-mortgage-payment | 월상환액·생활비를 정한 뒤 급여와 납부일 운영을 점검 | 2차 |
| /en/posts/personalFinance/four-account-salary-automation | /en/posts/personalFinance/compound-vs-dca-calculator-guide | 정기 납입 가능액을 계산한 뒤 실제 급여 주기의 자동화 확인 | 2차 |
| /posts/personalFinance/compound-vs-dca-calculator-guide | /posts/investingInfo/monthly-dividend-etf-total-return-trap | 분배금 재투자 시 미래가치와 정기 투자 도구를 고르는 질문 | 1차 후보 |
| /en/posts/personalFinance/compound-vs-dca-calculator-guide | /en/posts/investingInfo/monthly-dividend-etf-total-return-trap | Reinvestment와 정기 납입의 계산 가정을 구별하는 추가 읽기 | 2차 |
| /posts/personalFinance/home-price-by-monthly-mortgage-payment | /posts/personalFinance/four-account-salary-automation | 주거 고정비·대출 출금액을 감당할 예산으로 변환 | 1차 후보 |
| /posts/economicInfo/low-unemployment-hard-to-find-job | /posts/economicInfo/inflation-down-prices-still-high | 명목임금·실질구매력과 고용 경험이 함께 다른 이유 | 2차 |
| /posts/investingInfo/korea-listed-vs-us-listed-etf-tax-cost | /posts/investingInfo/etf-real-cost-tracking-error-premium | 총보수·체결비용 검토 후 상장시장·계좌별 비용 비교 | 2차 |

모든 후보는 `SAFE_CHANGE_CANDIDATE`이되 위험도 **MEDIUM / CROSS_ENGINE_RISK**다. ‘SAFE’는 보호 메타·기능·URL을 건드리지 않는 작은 검토 범위라는 뜻이며 검색 영향이 없다는 뜻이 아니다. 단계별 편집 지시와 운영 적용은 별도 Phase 3B 범위다. 1차는 두 출발 글에 각각 유용한 문맥 링크 1개를 검토하는 정도로 제한한다.

## 검색 의도와 소유권 보호

- Compound/DCA 설명글은 상황별 도구 선택을 돕고, 계산기 자체 query의 owner를 대체하지 않는다. 기존 `dca-guide` hub도 유지한다.
- 월상환 예산 글은 생활비에서 감당 가능한 금액을 정하는 설명이다. 규제 한도 DSR, 현금 예산 Home-buying, 상환액 Mortgage와 역할을 나눈다.
- ETF 시장·계좌 글은 비용·조건 설명이다. CAGR 계산기나 기존 ETF 입문 owner와 통합하지 않는다.
- 경제·투자정보의 `tool: []`는 의도적인 자동 CTA 억제다. 신규 16개 중 11개에 있으며, 본문에 유용한 수동 도구 링크가 있는 경우와도 양립한다. 도구 CTA를 강제로 넣지 않는다.
- 번역 없는 주택가격·ETF 세금 글에 EN URL이나 hreflang을 만들지 않는다. 기존 opt-out 12개도 보존한다.

새 글은 front matter datePublished 10/29, Git 추가는 10/29~30이며 실제 배포일은 미확인이다. 10월 GSC에서 관찰 가능한 기간은 최대 3일이다. 이 링크 후보는 발견 경로를 보강할 가능성에 관한 것이며, 9월 초 노출 하락의 원인이나 신규 글의 실패를 입증하지 않는다.
