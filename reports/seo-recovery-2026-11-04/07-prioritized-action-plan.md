# P0~P3 실행 후보와 Phase2 조건

기준일: 2026-11-04 KST · **실행 계획만 작성. 아래 운영 변경은 전부 미실행.**

## 우선순위와 의사결정

- P0: 기술적 수집/색인 장애. 현재 확인된 즉시 수정 대상 0건.
- P1: 네이버 기존 query/URL 회복·보호. 기존 9월 변경의 결과 검증 우선.
- P2: Google 의도된 색인과 발견·노출 확대. 네이버 영향도 함께 확인.
- P3: 색인·노출이 확인된 URL의 CTR/콘텐츠 개선.

데이터 확보는 모든 우선순위의 선행 작업이다. 기술 장애가 발견되면 데이터 수집 완료를 기다릴 필요 없이 해당 오류를 별도 Phase2 범위로 검토할 수 있지만, 이 Phase1에서는 수정하지 않는다. 당시 보고서의 P0 명칭과 아래 우선순위는 혼용하지 않는다.

## P0 — 현재 비활성, 증거가 생기면 활성화

| ID / URL | 문제·증거 | 엔진별 영향 | 예상 효과 | 위험도 / 수정 필요 여부 | 검증 | 관찰 |
|---|---|---|---|---|---|---|
| P0-01 /, /tools/*, /posts/*, /robots.txt | 전면 차단·5xx 가설은 현재 미재현. 정상 HTML 55개·robots/UA 200 | 양쪽 수집에 직접 영향 가능 | 실제 장애가 있다면 접근 회복. 순위 회복 보장 없음 | 높음, **현재 수정 불필요**. 실제 봇 로그·다른 관측지에서 재현될 때 검토 | 검증된 봇 IP 로그·WAF·일자별 403/429/5xx, 같은 URL GET | 교정 즉시 및 24~72시간 접근 확인, 7~14일 재수집, 28일 검색 관찰 |
| P0-02 /tools/dsr-ltv-calculator, /tools/compound-interest 및 KO/EN 대응 | unintended noindex·잘못된 canonical 가설은 현재 미재현. self/색인허용 정상 | 양쪽 대표 URL·색인에 직접 영향 | 오설정이 생긴 경우만 올바른 대표/색인허용 회복 | 매우 높음, **현재 수정 불필요**. apt noindex 제외 | HTML·X-Robots·robots·sitemap·실제 engine canonical 비교 | 교정 당일 기술 재검증, 14~28일 검색 관찰 |

즉시 가능한 일은 읽기 전용 상태 확인과 외부 자료 확보다. apt noindex 710개 해제·없는 EN 글 생성·사이트맵 반복 제출은 P0가 아니다.

## P1 — 네이버 보호와 회복

| ID / URL | 문제·증거 | 엔진별 영향 | 예상 효과 | 위험도 / 수정 필요 여부 | 검증 | 권장 관찰 |
|---|---|---|---|---|---|---|
| P1-01 /tools/dsr-ltv-calculator, /tools/home-buying-budget-calculator, /tools/mortgage-loan-calculator | 9/15 과거 손실 집중·동일 query 중복 관측. 의도 분리는 적용 완료. 최신 효과 MISSING_DATA | 네이버 회복 핵심. 제목/공유 UX 변경은 Google에도 영향 | 대출 한도·현금 예산·원리금의 owner 관계 검증 | 높음, PROTECTED_URL. **추가 코드 수정 보류**, 관찰 필요 | query별 URL·클릭/노출·수동 SERP·배포/수집일, Mortgage 통제 | 자료 확보 후 14일 점검, 28일 주판단. 과거 평가는 당시 자료로 수행 |
| P1-02 /tools/compound-interest, /tools/cagr-calculator, /tools/dca-calculator | 9월 Compound/CAGR 손실·DCA 긍정 관측. 현재 수집/메타 정상 | 네이버 헤드 query 보호, Google 도구 노출에도 영향 | 노출 query 폭·순위·수요 변화 구분 | 높음, PROTECTED_URL. **title/H1 재수정·일괄 롤백 보류** | 고정 query 집합·기기 분리, 9/3·9/15 변경점 표시 | 14~28일, 저표본 4~6주 |
| P1-03 /posts/personalFinance/how-much-monthly-invest-for-100m, /posts/personalFinance/how-much-per-month-for-100m, /posts/personalFinance/monthly-investment-for-100m-table | 최종 WEAK 1건, TRUE 0건. 옛 Step3 historical override는 낡은 값 | 양쪽 owner 선택·내부 앵커에 영향 | owner/supporting/table 분리의 실제 작동 여부 확인 | 높음, supporting은 PROTECTED_URL. **merge·slug·title 변경 보류** | 세 URL의 query별 교체·합계 손실·기존 link map 확인 | 28일. 충돌 증거 없으면 유지 |

## P2 — Google 색인과 노출 확대

| ID / URL | 문제·증거 | 엔진별 영향 | 예상 효과 | 위험도 / 수정 필요 여부 | 검증 | 권장 관찰 |
|---|---|---|---|---|---|---|
| P2-01 /en/tools/compound-interest, /en/tools/goal-simulator, /en/tools/home-buying-budget-calculator, /en/posts/investingInfo/tnx-basics 등 | 8/14 INTENDED_INDEX 99개에 포함. 당시 소스 차단 0. 현재 색인 상태 없음 | Google 미색인 확인 우선. 대응 변경은 네이버에도 영향 가능 | 실제 미색인과 정상 제외를 나눠 대상 축소 | 확인은 낮음/코드는 중간 이상. **Inspection 필요, 일괄 코드 수정 불필요** | [우선 URL 12개](05-google-indexing-growth.md)의 최신 coverage·googleCanonical·lastCrawl·Crawl Stats | 기준선 즉시 확보, 14~28일 확인. 이번 색인 요청 없음 |
| P2-02 /posts/personalFinance/compound-vs-dca-calculator-guide 및 /en 대응, /posts/personalFinance/four-account-salary-automation 및 /en 대응 | 신규 본문 유입 0인 7개 중 대표. category/related/sitemap 존재. orphan 확정 아님 | 양쪽 발견·문맥 이해·owner 신호 | 문맥 접근성 향상 가능. 노출 증가 보장 없음 | 낮음~중간 CROSS_ENGINE_RISK. **최근 실적/전체 링크 대조 후 검토** | 같은 언어의 신규/비보호 글에 관련 링크 1~2개. 목적지 200·owner 침범 없음·보호 필드 diff 0 | 재수집 후 14~28일, 신규 query/색인 상태 비교 |
| P2-03 /en/posts/personalFinance/apt-dashboard-home-goal-roadmap, /en/posts/investingInfo/usd-krw-exchange-rate-and-kospi, /en/posts/personalFinance/rent-jeonse-buy-cashflow-opportunity-cost, /en/posts/personalFinance/goal-amount-fast-strategy | 라이브 Article/BlogPosting 날짜·headline 차이. EN 59개 중 4개 명확 사례 | Google 의미 정합성, EN 네이버에도 영향 가능. KO PASS 번복 아님 | 구조화 데이터의 혼동 감소. 순위 효과는 미확인 | 중간 CROSS_ENGINE_RISK. **정합성 수정 검토 필요**, 날짜 원본·네이버 EN 실적 확인 후 | 발행/수정 기록 대조, 중복 manual Article만 개별 정리 검토. BlogPosting·FAQ/Breadcrumb·본문·KO·canonical·hreflang 유지 | 재수집 확인 후 14~28일. 스키마 정합성 자체도 성공 기준 |
| P2-04 /market/real-estate, /en/market/real-estate, /market/real-estate/seoul-top100 | hub 데이터는 client fetch, Top100은 SSR 목록. 현재 200·설명·링크 정상. 8월 EN hub 미색인 | 양쪽 데이터 query/수집 경로 영향. KO 보호 | 기존 SSR landing과 허브의 query 역할 평가 | 중간~높음. **현재 SSR 전면 전환·라우팅 변경 불필요** | Inspection 렌더링·실제 query, landing별 노출·모바일 CWV·응답 | 기준선 28일. 수정 근거가 생기면 별도 실험 |

P2-02에 해당하는 7개 전체 목록은 [신규 글 문맥 링크 후보](05-google-indexing-growth.md)에 있다. 링크 출발 URL도 수정 대상으로 평가해야 하며, 목적지가 새 글이라는 이유로 보호 글을 자유롭게 고치지 않는다.

P2-03은 노드 2개가 있다는 사실만으로 전부 오류라는 뜻이 아니다. 필드가 일치하는 EN tnx-basics 등은 우선순위를 낮춘다. 실제 날짜 증거가 없으면 날짜를 새로 만들거나 dateModified를 오늘로 바꾸지 않는다. 렌더러를 전역 변경해 KO까지 영향을 주는 방식을 우선하지 않는다.

## P3 — Google CTR·콘텐츠

| ID / URL | 문제·증거 | 엔진별 영향 | 예상 효과 | 위험도 / 수정 필요 여부 | 검증 | 권장 관찰 |
|---|---|---|---|---|---|---|
| P3-01 /posts/personalFinance/four-account-salary-automation, /en/posts/economicInfo/inflation-down-prices-still-high 등 신규 16개 | title/description 고유·본문 정상. 현재 CTR 불량 증거 없음 | 양쪽 snippet/검색 의도에 영향 | 저CTR이 확인되면 답변·description 명료화 가능 | 중간 CROSS_ENGINE_RISK. **현재 리라이트 불필요, 실측 후 조건부** | 색인·비브랜드 query·동일 기기/순위군 비교. title/H1 고정, description 또는 도입 답변 한 변수만 실험 | 변경/재수집 후 28~42일. 저표본은 연장 |
| P3-02 /posts/personalFinance/compound-vs-dca-calculator-guide, /posts/personalFinance/home-price-by-monthly-mortgage-payment 및 존재하는 EN 대응 | 기존 tool/guide와 접점. 실제 query 중복·품질 문제 미확인 | 네이버 기존 owner 보호, Google 롱테일 기회 | 새 질문과 실제 계산 흐름의 연결 개선 가능 | 중간~높음. **내용 확장 조건부, 기존 글 변경 보류** | 신규 query가 도구 owner query인지 구분. 가정·사례·기능 일치와 출처 확인 | 28~42일. 보호 owner 손실 시 확대 중단 |

FAQ 스키마 추가나 모든 title 축약을 CTR 계획으로 채택하지 않는다. Google FAQ rich result는 2026년 5월 종료했으며 기존 FAQ는 독자 도움·정합성 관점으로 보존한다.

## Phase2의 구체적인 순서

| 단계 | 산출물 / 작업 | 시작 조건 | 완료 조건 |
|---|---|---|---|
| A. 데이터 기준선 | 8·9·10월+최신 확정 GSC/네이버 export, 범위·필터·누락표 | 계정 권한 또는 export 확보 | fixture 제외, 실제 0/미수집 분리, URL/query/국가/기기의 제공 범위 기록 |
| B. 보호·색인 대조 | 보호 33개·Monitoring 80개·신규 16개를 현재 실적과 매핑, 과거 미색인 우선 12개 상태 확인 | A 및 최신 색인 자료 | 현재 미색인/정상 제외/실제 오류 구분. 보호 필드 기준선 보존 |
| C. 첫 작은 패치 | P2-03의 EN 1~3개 또는 P2-02의 새 글 1~3개 중 한 가설 선택 | 최신 네이버 EN 성과 확인, 개별 증거·검증/되돌림 패치 준비 | 한 가설·한 패치. 보호 title/H1/slug/canonical/hreflang diff 0 |
| D. 검증·배포 | 기존 검증과 대상 URL의 메타·링크·스키마·모바일 점검 | Phase2에서 구체 패치 검토 후 별도 배포 허가 | 정상 HTTP·KO/EN·apt 정책 보존, 실제 배포 시각 기록 |
| E. 관찰·확대 판단 | 14일 중간·28일 주판단·저표본 42일까지 동일 query/기기/통제 비교 | 실제 배포·수집 시점 확인 | 네이버 보호와 Google 상태 동시 평가. 근거 없이 확대하지 않음 |

운영 배포 권한은 이번 Phase1에 포함되지 않는다. 미래의 제출/색인 요청도 이 보고서만으로 자동 실행하지 않는다. 정상 제외·아파트 상세·redirect 출발 URL에는 색인 요청을 하지 않는다.

## 검증과 되돌림 기준

기술 검증은 필요한 경우 기존 build/언어·sitemap 검증을 Phase2에서 실행하되 산출물 diff를 검토한다. 작은 메타 변경은 기존 검증과 실제 HTML로 확인한다. 수식 변경은 이 계획에 없다.

예상 밖 noindex·canonical 변경·깨진 hreflang·정상 URL의 404/5xx는 배포 중단/해당 패치 되돌림 대상이다. 단기 클릭 감소만으로 자동 롤백하지 않는다. 네이버 기존 owner의 지속 손실과 Google 변화를 같은 조건에서 검증한 뒤 결정한다.

검색 성과 개선을 보장하지 않는다. 최신 실적 기준선과 실제 배포/수집일 없이 28일 관찰을 완료했다고 표시하지 않는다.
