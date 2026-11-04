# 핵심 계산기·부동산 URL 라이브 진단

직접 GET 확인: 2026-11-05 KST · 소스 HEAD `253d3f1` · READ_ONLY_DIAGNOSTIC

## 결과

핵심 7개 URL은 모두 **200, self-canonical 1개, H1 1개, 초기 HTML의 주요 콘텐츠 존재**다. 비의도 noindex·X-Robots-Tag 차단·JSON-LD 파싱 오류는 관측되지 않았다. DSR/Home-buying/Mortgage의 한도·현금예산·월상환액 구분도 유지된다. 현재 기술적 색인 차단은 확인되지 않았으므로 VERIFIED_TECHNICAL_ISSUE 또는 즉시 수정 P0로 분류하지 않는다.

현재 결과는 과거 장애 부재나 실제 Yeti 접근·현재 색인을 증명하지 않는다. 실제 봇 로그·Search Advisor 진단·Google Inspection은 없다. 범용 웹 열람 도구는 과거 캐시를 반환할 수 있어 현재 판단은 시각과 원문을 보존한 직접 GET에 근거했다.

## 현재 metadata와 초기 HTML

title의 `| FinMap` 접미사는 표에서만 생략했고, 제목 안의 파이프 구분자는 ·로 표시했다. description 전문·응답 헤더·hreflang·검색 성과는 [URL별 CSV](data/current-url-audit.csv), 원문·파싱 결과는 [직접 GET 증거](evidence/live-core.json)에 있다. meta robots가 없으면 기본 허용이며 noindex가 있다는 뜻이 아니다.

| URL | 현재 title / H1 | robots·canonical | 초기 HTML·의도 |
|---|---|---|---|
| /tools/dsr-ltv-calculator | LTV DSR 계산기 - 주택담보대출 한도와 대출 가능액 계산 / LTV DSR 계산기: 주택담보대출 한도와 대출 가능액 계산 | meta 미지정·X-Robots 없음·self | 본문 약 5,526자, 입력·선택 10개. 소득·기존 부채·LTV·DSR의 한도 중심 |
| /tools/compound-interest | 복리 계산기 · 월복리·적립식 투자 미래가치 계산 / 복리 계산기 | meta 미지정·X-Robots 없음·self | 약 4,879자, 입력·선택 10개. 고정 수익률·월 납입·세금·수수료·인플레이션 가정 |
| /tools/cagr-calculator | CAGR 계산기 - 연평균 수익률 바로 계산하기 / CAGR 계산기 | meta 미지정·X-Robots 없음·self | 약 2,798자, 입력·선택 11개. 시작/종료 금액·기간으로 연율화 |
| /tools/home-buying-budget-calculator | 아파트 구매 계산기 - 보유 현금·부대비용 포함 구매 예산 / 아파트 구매 계산기 | meta 미지정·X-Robots 없음·self | 약 3,084자, 입력·선택 10개. 현금·부대비용·구매 예산 중심 |
| /tools/mortgage-loan-calculator | 주담대 원리금 계산기 - 아파트 담보대출 월상환액 계산 / 주담대 원리금 계산기: 아파트 담보대출 월상환액 계산 | meta 미지정·X-Robots 없음·self | 약 3,379자, 입력·선택 6개. 대출금·금리·기간·상환 방식 |
| /tools/dca-calculator | DCA 계산기 - ETF·주식 적립식 투자 시뮬레이터 / DCA 계산기 | meta 미지정·X-Robots 없음·self | 약 2,951자, 입력·선택 12개. 적립 시나리오·자산 경로 |
| /market/real-estate/seoul-top100 | 서울 아파트 집값 Top 100 · 서울 실거래 순위 / 서울 아파트 집값 TOP 100 | index,follow·Googlebot도 허용·X-Robots 없음·self | 약 11,859자, 실제 목록 100행. 최신 데이터 기준월 2026-10 |

위 글자 수는 공백을 정리한 main/article 텍스트 기준이다. 품질 점수나 색인 보장 조건으로 사용하지 않는다. 각 URL의 description은 누락 없이 초기 HTML에 있다. 7개 모두 KO/EN 대체 링크가 있으며 기존 언어 정책과 어긋나는 변화는 관측되지 않았다.

## 계산기 사용 가능성의 확인 수준

현재 HTML에서 폼·라벨·버튼·설명·기본 결과를 확인했고 소스의 계산 이벤트와 계산 함수 연결을 읽었다. DSR와 Home-buying은 같은 계산 코어를 사용하되 `variant=dsrLtv/homeBuying`으로 설명·결과 우선순위를 구분한다. 공유 코어 자체는 중복 오류가 아니다. Mortgage는 `calculateMortgageLoan`, DSR은 `calculateDsrLtvAffordability`에 연결돼 있다. Compound/CAGR/DCA/Goal은 사용자 입력 뒤 결과를 갱신하는 구조다.

이번에는 브라우저에서 입력을 바꾸거나 JS를 실행하지 않았다. **실제 클릭·hydration·계산 결과 정확성·모바일 조작은 BROWSER_INTERACTION_UNVERIFIED**다. 이를 ‘계산기 기능 PASS’로 부풀리지 않는다. 포스트는 mount 시 조회수 POST가 있어 브라우저 자동 열람을 피했고, HTML GET은 그 동작을 실행하지 않는다. 계산기 오류의 구체적인 증거도 발견하지 않았다.

## HTTP·robots·캐시

총 41개 GET은 28개 고유 콘텐츠 URL, 카테고리 6개, robots/sitemap 5개, Compound의 UA 문자열 비교 2개다. 모두 200이다. JS·이미지·외부 광고·추가 API는 실행/호출하지 않았다. 500ms 간격, 요청당 제한시간 20초, 반복 재시도 없이 확인했다.

현재 robots는 `Allow: /`, `/api/`, `/admin/`, `/private/`, `/cdn-cgi/` 제외다. 조사 경로는 차단 대상이 아니다. Compound의 일반/Yeti/Googlebot UA 문자열 GET은 같은 크기 48,913바이트, 같은 title·canonical·본문·스키마를 반환했다. 이는 UA 시뮬레이션이며 실제 검증된 봇 IP나 WAF 허용 이력을 증명하지 않는다. [네이버 공식 수집 가이드](https://searchadvisor.naver.com/guide/seo-basic-intro)도 robots와 서버·방화벽 접근을 별도로 설명한다.

Seoul Top100은 100행과 2026-10 기준월을 SSR로 내려주며 `s-maxage=300, stale-while-revalidate=86400`이다. 이번 응답에서 빈 목록·오래된 9월 기준월은 보이지 않았다. 일부 정적 포스트의 cache HIT나 긴 s-maxage만으로 오래된 문서가 1년간 고정된다고 판정하지 않는다. 관측 페이지들은 같은 Next build ID를 반환했지만 그 ID로 Git 커밋이나 배포 시각을 역산할 수는 없다. 단일 GET 응답시간은 CWV·모바일 성능 측정값이 아니다.

## 내부링크·성과·Git 대조

| URL | 네이버 90일 클릭/노출 | GSC Pages 노출 8→9→10월 | 관련 링크·최근 변경 |
|---|---:|---|---|
| DSR | 223 / 53,509 | 2→10→미등재 | Mortgage·구매예산·DSR 한도표 등. 9/15 `4e9f987` 의도 분리 |
| Compound | 94 / 20,351 | 12→47→3 | 목표자산·DCA·관련 복리 설명글. 9/3 2회, 9/15 추가 보강 |
| CAGR | 16 / 4,161 | 10→50→미등재 | CAGR 해설·다른 도구. 9/3 `d8037a4` 보강 |
| Home-buying | 73 / 4,444 | 모두 미등재 | DSR·월상환액·현금/부대비용 글. 9/15 분리 |
| Mortgage | 283 / 37,460 | 4→14→미등재 | 한도·예산 다음 행동. 9/3 보강 대상 아님, 기존 유입 보호 |
| DCA | 2 / 253 | 4→50→5 | 복리·목표·DCA hub 관계 유지. 9/3 보강 |
| Seoul Top100 | 1 / 40 | 13→32→1 | 지역 Top100·대시보드·DSR 경로. 9/15 부동산 보강 |

네이버는 8/6~11/3 누적, Google은 각 달 Pages 집계다. 표 미등재는 0이 아니다. 월별 네이버 URL 손실을 추정하지 않았다. 각 source 파일의 Git 이력과 변경 통계는 [증거 JSON](evidence/git-change-evidence.json) 및 기존 [타임라인](../02-historical-change-timeline.md)에 있다. 9월 작업 이후 이 계산기들의 추가 변경 근거는 없으며, Git 날짜는 배포일이 아니다.

## 보호 상태

42개 보호 목록 중 이번 직접 GET 대상에 해당하는 8개(핵심 7개+Goal)는 현재 위 기술 조건을 통과했다. 나머지 34개는 이번에 다시 GET하지 않았고 정책만 유지한다. 전체 42개를 현재 정상 응답으로 확정하지 않는다. [42개 상태표](data/protected-url-current-status.csv).

아파트 상세의 소스 `noindex,follow` 및 X-Robots-Tag 정책, 포스트 12개의 hreflang opt-out은 변경하지 않았다. DSR title/H1을 포함한 보호 필드 변경은 근거 확보 전 금지다.
