# 기술 SEO 감사 — 소스와 라이브 분리

기준일: 2026-11-04 KST · 공개 사이트 GET과 로컬 읽기만 수행 · 대표 정규 URL: https://www.finmaphub.com

## 범위와 재현 방법

- 대표 호스트/프로토콜, robots, sitemap 4종, 계산기 KO/EN 16개, 브랜드·도구/카테고리 허브, 부동산, 기존 글과 10월 신규 글을 점검했다.
- 아래 압축 표는 **2026-11-04T13:05:34.984Z(22:05:34 KST)** 종료된 재검증 56개 경로다. 최초 상세 GET의 출력이 길어 잘린 뒤, 누락 없는 요약 표로 재확인했다. 별도 정책 검사에 아파트 상세·오류·정규화·UA 사례를 포함했다.
- Node 내장 fetch + cheerio. redirect는 manual, 요청 간 250~350ms 대기, 자동 재시도 없음. 접근 가능한 공개 문서만 읽었다. 쿠키·인증 헤더·비밀값은 기록하지 않았다.
- JS를 실행하는 브라우저 검사는 하지 않았다. 포스트의 클라이언트 코드는 조회수 POST를 실행하므로 읽기 전용 경계를 지키기 위해 초기 HTML만 검사했다. UI 동작·hydration·광고·댓글·계산 결과의 실제 상호작용은 이번 검증 범위 밖이다.
- 기본 샌드박스의 네트워크 GET은 EACCES였다. 승인된 읽기 전용 네트워크 실행에서 직접 GET이 성공했다. 최초 웹 읽기 도구는 robots/sitemap 접근 오류와 오래된 홈 스냅샷을 반환해, 이를 운영 장애나 현재 콘텐츠로 해석하지 않았다.

## 1. 호스트·프로토콜·중복 URL

| 요청 | 응답 | 판정 |
|---|---|---|
| http://finmaphub.com/ | 301 → https://www.finmaphub.com/ | PASS |
| http://www.finmaphub.com/ | 301 → https://www.finmaphub.com/ | PASS |
| https://finmaphub.com/ | 301 → https://www.finmaphub.com/ | PASS |
| https://finmaphub.com/tools/compound-interest | 301 → www의 같은 경로 | PASS |
| http://finmaphub.com/tools/compound-interest?lang=en | 301 → HTTPS www의 경로·query 유지, 이후 EN 정규화 | 정상 두 단계, 루프 증거 없음 |
| /ko/tools/compound-interest | 301 → /tools/compound-interest | PASS |
| /en/en/tools/compound-interest | 301 → /en/tools/compound-interest | PASS |
| /tools/compound-interest/ | 301 → 슬래시 없는 URL | PASS |
| /tools/compound-interest?lang=en | 301 → /en/tools/compound-interest | PASS |
| /tools/compound-interest?utm_source=seo-audit | 301 → query 없는 URL | PASS, proxy.js 추적 query 제거와 일치 |
| /market/real-estate?sido=41&top=20 | 200, canonical=/market/real-estate | 정상 상태 query. 일괄 redirect/차단 금지 |
| /en/posts/personalFinance/is-dca-better-in-bear-market | 301 → is-dca-better-in-a-bear-market | 기존 slug 매핑 정상 |

호스트 전환의 실제 인프라 설정은 읽지 않았다. 확인한 것은 공개 HTTP 응답이며 이를 근거로 운영 설정 변경을 제안하지 않는다. proxy.js·web.js·next.config.js의 역할이 겹쳐도 표본이 정상인 상태에서 정규화 코드를 정리하지 않는다.

## 2. robots·헤더·수집

라이브 robots.txt는 200이며 User-agent *에 Allow /, Disallow /api/·/admin/·/private/·/cdn-cgi/를 선언한다. sitemap.xml·sitemap-ko.xml의 HTTPS www URL을 안내한다. 루트 전체 차단, 계산기/포스트 경로 차단은 없다.

일반 UA 및 Yeti/Googlebot UA 문자열을 사용한 /tools/compound-interest GET은 모두 200, 같은 title·canonical·본문 크기·스키마를 반환했다. robots도 두 UA에 200이었다. 이는 **UA 시뮬레이션**이며 실제 Yeti/Googlebot IP 접근 또는 WAF의 verified bot 처리를 입증하지 않는다. IP 검증을 포함한 실제 봇 로그는 MISSING_DATA다. 네이버도 robots 허용과 웹서버/방화벽 접근을 별도로 확인하도록 안내한다. [네이버 공식 수집 가이드](https://searchadvisor.naver.com/guide/seo-basic-intro).

proxy.js의 /api X-Robots-Tag=noindex,nofollow는 정상 API 정책이다. 주요 색인 대상의 meta noindex 및 X-Robots-Tag noindex는 표본에서 발견되지 않았다. meta robots 태그가 없다는 사실 자체는 차단 오류가 아니다.

## 3. sitemap·canonical·hreflang

| 파일 | 라이브 HTTP | URL 수 / 고유 수 | 로컬 내용 일치 |
|---|---:|---:|---|
| /sitemap.xml | 200 | sitemap-0.xml 하나를 참조 | 공개 index 구조 확인 |
| /sitemap-0.xml | 200 | 228 / 228 | YES |
| /sitemap-ko.xml | 200 | 121 / 121 | YES |
| /sitemap-en.xml | 200 | 107 / 107 | YES |
| /en/sitemap.xml | 200 | 107 / 107 | YES, 기존 EN 미러 |

- KO121 + EN107 = 전체228. 여러 sitemap의 같은 loc 반복은 채널 미러 구조이며 별도 중복 콘텐츠 URL이 아니다.
- 현재 167개 포스트 파일의 URL은 각 해당 sitemap에 모두 포함됐다. query·apt 상세·/ko·/en/en·언어 중복 세그먼트·템플릿 URL은 loc에 없다.
- 라이브 sitemap-0의 lastmod 범위는 2025-11-18~2026-10-29. 날짜만 최신으로 바꾸는 조치 금지.
- 9/17 전체212/KO112/EN100에서 신규16(KO9/EN7)이 더해져 228/121/107이 됐다. 기존 10/30 sitemap-clean 보고서의 loc229는 sitemap index의 loc 하나까지 포함한 값이며, 이번 urlset228과 모순되지 않는다.
- 대표 canonical은 HTTPS www, KO는 prefix 없음, EN은 /en. 표본 정상 페이지55개 모두 self다.
- 명시적인 hreflangEquivalent:false 포스트12개는 self 언어만 출력하는 정상 opt-out이다. 없는 번역의 EN alternate를 만들지 않는다. 목록은 [보호 매트릭스](06-cross-engine-risk-matrix.md).
- KO/EN 서로 다른 slug의 DCA bear-market pair는 실제 양방향 hreflang을 확인했다. x-default는 홈 pair만 KO 홈으로 지정한다.
- 번역 없는 compound-calculator-guide EN, 신규 주택가격/ETF세금 글 EN은 404이며 가짜 EN sitemap URL이 없다. 이들을 미색인 복구 대상으로 올리지 않는다.

sitemap 포함은 색인 보장이 아니다. [Google 공식 sitemap 설명](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview). canonical 선언도 검색엔진의 실제 선택 결과와 구분해야 한다. [Google canonical 설명](https://developers.google.com/search/docs/crawling-indexing/canonicalization).

## 4. 의도적인 아파트 상세 noindex

서울 Top100의 실제 링크에서 나인원한남 key를 얻어 KO/EN을 각각 GET했다.

| 항목 | 결과 |
|---|---|
| 경로 | /market/real-estate/apt/11170%7C%7C%ED%95%9C%EB%82%A8%EB%8F%99%7C%EB%82%98%EC%9D%B8%EC%9B%90%ED%95%9C%EB%82%A8 및 /en 접두사 |
| HTTP / canonical | 둘 다 200 / 각 언어 self |
| meta robots | 둘 다 noindex,follow |
| X-Robots-Tag | 둘 다 noindex, follow |
| cache | private, no-cache, no-store, max-age=0, must-revalidate |
| 소스 | pages/market/real-estate/apt/[aptKey].js의 seoRobots·헤더, next-sitemap.config.js의 buildAptDetailPaths()=[] |
| 판정 | EXPECTED_NOINDEX / 정책 보존 |

8/14 GSC의 NOINDEX710을 이번 감사의 오류710건으로 재분류하지 않는다. 아파트 상세 색인 확대는 이 감사의 개선 범위에서 제외한다.

## 5. 3xx·4xx·5xx와 soft 404

정규화 301은 목적 페이지의 200과 함께 확인했다. 임의 미존재 경로 /seo-audit-nonexistent-20261104와 없는 EN 글은 실제 404+noindex였다. 정상 콘텐츠를 200 오류 화면으로 반환하는 soft 404는 표본에서 발견되지 않았다. 검색엔진이 판정한 soft 404 전체 목록은 GSC 최신 Page Indexing 자료가 없어 미확인이다.

404 화면은 EN 요청에서도 한국어·KO /404 canonical을 출력한다. 검색 대상이 아닌 실제 404의 표현 일관성 검토 사항이며 색인 대상 EN 페이지의 canonical 오류로 계산하지 않았다. 현재 표본에 예상 밖 3xx/4xx/5xx는 없다. 장기 장애·전체 URL 상태는 로그로 추가 확인해야 한다.

## 6. title·description·H1·SSR·내부링크

현재 소스167개 글에서 title/description/datePublished/dateModified 누락0, 같은 언어 title/description 중복0이다. 라이브 정상55개 페이지에서도 title/description 존재·H1 1개·self canonical·Next 초기 데이터가 확인됐다. 폼·글 본문·허브 설명·목록 링크가 초기 HTML에 포함돼 있으며 사이트 전체가 빈 CSR 화면이라는 주장은 뒷받침되지 않는다.

| 보호 계산기 | 현재 KO title의 핵심 표현 | 현재 description 의도 |
|---|---|---|
| /tools/compound-interest | 복리 계산기, 월복리·적립식 미래가치 | 세후·수수료·물가·연복리 비교 |
| /tools/cagr-calculator | CAGR 계산기, 연평균 수익률 | 시작·종료 자산·기간으로 성과 비교 |
| /tools/dca-calculator | DCA 계산기, ETF·주식 적립식 | 월 투자금·예상 수익률·수수료·증액 |
| /tools/dsr-ltv-calculator | LTV DSR 계산기, 주택담보대출 한도·대출 가능액 | 소득·기존 상환액·금리·기간·LTV/DSR |
| /tools/home-buying-budget-calculator | 아파트 구매 계산기 | 현금·최소 잔여현금·부대비용·구매 예산 |
| /tools/mortgage-loan-calculator | 주담대 원리금 계산기 | 월상환액·상환 방식 |
| /tools/fire-calculator | 은퇴자금·노후자금·FIRE | 생활비·출금률·자산 지속 |
| /tools/goal-simulator | 목표자산·목표 금액 계산기 | 목표 금액·월 투자액/기간/수익률 역산 |

길거나 유사한 단어가 있다는 이유만으로 보호 title을 바꾸지 않는다. 실제 CTR/검색 의도가 우선이다. 네이버는 고유하고 주제를 설명하는 제목과 검색 노출 목적의 잦은 변경에 주의하도록 안내한다. [네이버 콘텐츠 마크업](https://searchadvisor.naver.com/guide/markup-content).

167개 원문을 gray-matter+marked+cheerio로 읽은 본문 그래프는 고유 방향 연결975개, 존재하지 않는 포스트 목적지0개다. 본문 유입0개인22개는 **문맥 링크 부족 후보**이며 카테고리·Header·자동 related·sitemap까지 없는 고아 페이지가 아니다. 신규7개와 후보는 [Google 계획](05-google-indexing-growth.md)에 기록했다. 외부 링크·전체 렌더링 링크의 HTTP 전수 검증은 미실행이다.

부동산 메인 허브는 초기 안내·탐색 링크가 있으나 실시간 필터 결과는 클라이언트 요청에 의존한다. 반면 seoul-top100은 getServerSideProps로 데이터 카드를 HTML에 넣으며 실제 아파트 링크를 제공한다. 기존 SEO landing과 interactive hub를 구분한다. 이 구조를 새 수집 장애로 확정하지 않는다.

## 7. structured data

전체 원문 JSON-LD 파싱과 FAQ 기본 구조 검사인 node scripts/validate-jsonld.js는 PASS다. 이는 의미 일치나 검색 결과 표시를 보장하지 않는다.

기존 정적 HTML218개(404/500 포함, 동적 SSR 페이지 제외)도 읽었다. JSON 파싱 오류0, KO Article 중복0, 깨진 대체 언어 목적지 후보0이었다. 오류 템플릿 500 두 언어의 description 누락은 검색 콘텐츠 누락으로 집계하지 않았다. 이 빌드는 재생성하지 않았으며 현재 운영 상태와 동일하다고 가정하지 않는다.

**기존 EN HTML59개에서 manual Article + 템플릿 BlogPosting을 확인**했다. 같은 엔티티의 노드가 두 개라는 사실만으로 오류·패널티를 확정하지 않는다. headline 불일치21개, datePublished 불일치3개, dateModified 차이/누락3개는 의미 정합성 개선 후보다. 날짜 차이/누락의 합집합은 아래4개 URL이다. 모두 라이브에서도 재확인했다.

| EN URL 경로 | 템플릿 BlogPosting | manual Article | 분류 |
|---|---|---|---|
| /en/posts/investingInfo/usd-krw-exchange-rate-and-kospi | published 2025-12-28 | published 2025-12-30 | 실제 발행일 불일치 |
| /en/posts/personalFinance/apt-dashboard-home-goal-roadmap | published/modified 2026-01-29, 영문 headline | 둘 다 2026-01-28, headline에 다른 문구·한국어 거래 포함 | 실제 날짜·headline 불일치 |
| /en/posts/personalFinance/rent-jeonse-buy-cashflow-opportunity-cost | published 2026-02-01, modified 2026-02-03 | 둘 다 2026-01-28 | 실제 날짜 불일치 |
| /en/posts/personalFinance/goal-amount-fast-strategy | modified 2025-11-19, 현재 headline | modified 누락, 과거 headline | 누락·headline 차이 |

추가 라이브 예: EN inflation-basics와 simple-vs-compound는 두 headline이 다르다. EN tnx-basics의 두 노드는 주요 필드가 일치하므로 동일한 심각도로 묶지 않는다. **9/17 KO62개 정리 PASS는 그대로 유효한 과거 판정**이다. EN59개를 그 작업의 실패59건으로 해석하지 않는다.

신규16개 URL은 BlogPosting·BreadcrumbList·FAQPage 각각의 구성이 확인되고 파싱 오류는 없다. 기존 일부 글에는 FAQPage가 없지만 이를 색인 차단으로 분류하지 않는다. Google은 2026-05-07부터 FAQ rich result를 표시하지 않으며 6/15 관련 문서를 제거했다. 따라서 FAQ 스키마 추가로 Google CTR 상승을 약속하지 않는다. 기존 FAQ/JSON-LD 정책을 일괄 삭제할 이유도 아니다. [Google 공식 문서 변경 이력](https://developers.google.com/search/updates).

## 8. 캐시·성능과 미확인 영역

- 주요 문서는 Cloudflare 응답이며 HTML은 br 압축, 표본 cf-cache-status=DYNAMIC이었다. robots는 재검증 후 REVALIDATED/max-age14400을 보였다.
- 정적 홈/포스트의 s-maxage31536000·x-nextjs-cache HIT는 빌드 기반 캐시와 함께 관측됐다. 이것만으로 1년간 낡은 문서가 제공된다는 뜻은 아니다. 신규 글16개와 라이브 sitemap은 현재 저장소 반영을 확인했다.
- 압축 표의 단일 GET TTFB는 150~471ms. 워밍/접속 위치 영향을 포함하며 SLO 또는 LCP/INP/CLS가 아니다. CrUX/CWV/모바일 실사용 성능은 MISSING_DATA다.
- seoul-top100 HTML은 압축 해제 기준304,235bytes. 성능 관찰 후보지만 실제 사용자 전송량·LCP 저하/수집 실패는 미측정이다. 소스는 300초 공유 캐시+stale-while-revalidate 정책을 갖는다. 설정 변경 금지.
- 장기 3xx/4xx/5xx·WAF 이벤트·진짜 봇 IP·운영 빌드 ID/배포 시각·최근 수집일·검색엔진 canonical 선택은 아직 확인하지 못했다.

## 9. 라이브 페이지별 결과

아래 링크 수는 a[href] 전체 개수이며 내부링크만의 수나 고유 도메인 수가 아니다. 글의 내용 품질을 링크 수로 점수화하지 않는다. 없는 EN 글1개는 의도한 404이며 self canonical 비교의 기대 대상에서 제외한다.

| URL 경로 | HTTP | H1 | self canonical | hreflang | JSON-LD type | JSON 오류 | 링크 수 | TTFB ms |
|---|---:|---:|---|---|---|---:|---:|---:|
| / | 200 | 1 | YES | ko,en,x-default | - | 0 | 27 | 471 |
| /en | 200 | 1 | YES | ko,en,x-default | - | 0 | 27 | 174 |
| /tools | 200 | 1 | YES | ko,en | ItemList | 0 | 23 | 158 |
| /en/tools | 200 | 1 | YES | ko,en | ItemList | 0 | 23 | 174 |
| /tools/compound-interest | 200 | 1 | YES | ko,en | FAQPage,HowTo,BreadcrumbList,SoftwareApplication | 0 | 19 | 175 |
| /en/tools/compound-interest | 200 | 1 | YES | ko,en | FAQPage,HowTo,BreadcrumbList,SoftwareApplication | 0 | 18 | 153 |
| /tools/cagr-calculator | 200 | 1 | YES | ko,en | FAQPage,BreadcrumbList,SoftwareApplication | 0 | 20 | 171 |
| /en/tools/cagr-calculator | 200 | 1 | YES | ko,en | FAQPage,BreadcrumbList,SoftwareApplication | 0 | 20 | 171 |
| /tools/dca-calculator | 200 | 1 | YES | ko,en | FAQPage,WebPage | 0 | 18 | 175 |
| /en/tools/dca-calculator | 200 | 1 | YES | ko,en | FAQPage,WebPage | 0 | 18 | 161 |
| /tools/dsr-ltv-calculator | 200 | 1 | YES | ko,en | FAQPage,WebApplication,BreadcrumbList | 0 | 31 | 175 |
| /en/tools/dsr-ltv-calculator | 200 | 1 | YES | ko,en | FAQPage,WebApplication,BreadcrumbList | 0 | 32 | 150 |
| /tools/home-buying-budget-calculator | 200 | 1 | YES | ko,en | WebApplication,BreadcrumbList | 0 | 26 | 154 |
| /en/tools/home-buying-budget-calculator | 200 | 1 | YES | ko,en | WebApplication,BreadcrumbList | 0 | 25 | 160 |
| /tools/mortgage-loan-calculator | 200 | 1 | YES | ko,en | WebApplication,BreadcrumbList,FAQPage | 0 | 17 | 175 |
| /en/tools/mortgage-loan-calculator | 200 | 1 | YES | ko,en | WebApplication,BreadcrumbList,FAQPage | 0 | 17 | 168 |
| /tools/fire-calculator | 200 | 1 | YES | ko,en | WebApplication,FAQPage,BreadcrumbList | 0 | 17 | 229 |
| /en/tools/fire-calculator | 200 | 1 | YES | ko,en | WebApplication,FAQPage,BreadcrumbList | 0 | 17 | 156 |
| /tools/goal-simulator | 200 | 1 | YES | ko,en | FAQPage,SoftwareApplication | 0 | 22 | 157 |
| /en/tools/goal-simulator | 200 | 1 | YES | ko,en | FAQPage,SoftwareApplication | 0 | 22 | 152 |
| /market/real-estate | 200 | 1 | YES | ko,en | WebApplication | 0 | 33 | 162 |
| /en/market/real-estate | 200 | 1 | YES | ko,en | WebApplication | 0 | 30 | 161 |
| /market/real-estate/seoul-top100 | 200 | 1 | YES | ko,en | WebApplication,BreadcrumbList,FAQPage | 0 | 119 | 242 |
| /market/real-estate/seoul-apartment-top100 | 200 | 1 | YES | ko | BreadcrumbList,FAQPage | 0 | 16 | 158 |
| /category/personalFinance | 200 | 1 | YES | ko,en | - | 0 | 66 | 255 |
| /category/economicInfo | 200 | 1 | YES | ko,en | - | 0 | 41 | 268 |
| /category/investingInfo | 200 | 1 | YES | ko,en | - | 0 | 45 | 224 |
| /posts/personalFinance/dca-guide | 200 | 1 | YES | ko | BlogPosting,BreadcrumbList | 0 | 32 | 173 |
| /posts/personalFinance/how-much-per-month-for-100m | 200 | 1 | YES | ko | BlogPosting,BreadcrumbList,FAQPage | 0 | 33 | 173 |
| /posts/personalFinance/how-much-monthly-invest-for-100m | 200 | 1 | YES | ko | BlogPosting,BreadcrumbList,FAQPage | 0 | 31 | 160 |
| /posts/personalFinance/compound-calculator-guide | 200 | 1 | YES | ko | BlogPosting,BreadcrumbList | 0 | 30 | 155 |
| /en/posts/personalFinance/how-much-to-invest-monthly-for-target-portfolio | 200 | 1 | YES | en | BlogPosting,BreadcrumbList,FAQPage | 0 | 29 | 167 |
| /en/posts/personalFinance/compound-calculator-guide | 404 | 1 | 기대 제외 | ko,en | - | 0 | 15 | 165 |
| /posts/economicInfo/inflation-basics | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList | 0 | 32 | 251 |
| /en/posts/economicInfo/inflation-basics | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,Article | 0 | 27 | 173 |
| /posts/investingInfo/dxy-dollar-index-basics | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList | 0 | 30 | 164 |
| /en/posts/investingInfo/dxy-dollar-index-basics | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 26 | 165 |
| /en/posts/investingInfo/tnx-basics | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,Article,FAQPage | 0 | 55 | 164 |
| /en/posts/personalFinance/simple-vs-compound | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,Article,FAQPage | 0 | 29 | 155 |
| /en/posts/personalFinance/is-dca-better-in-a-bear-market | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 28 | 167 |
| /en/posts/economicInfo/inflation-down-prices-still-high | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 27 | 210 |
| /en/posts/economicInfo/low-unemployment-hard-to-find-job | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 29 | 168 |
| /en/posts/economicInfo/usdkrw-100won-rise-household-cost | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 27 | 176 |
| /posts/economicInfo/inflation-down-prices-still-high | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 26 | 169 |
| /posts/economicInfo/low-unemployment-hard-to-find-job | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 28 | 165 |
| /posts/economicInfo/usdkrw-100won-rise-household-cost | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 27 | 166 |
| /en/posts/investingInfo/etf-real-cost-tracking-error-premium | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 29 | 167 |
| /en/posts/investingInfo/monthly-dividend-etf-total-return-trap | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 30 | 156 |
| /posts/investingInfo/etf-real-cost-tracking-error-premium | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 29 | 162 |
| /posts/investingInfo/korea-listed-vs-us-listed-etf-tax-cost | 200 | 1 | YES | ko | BlogPosting,BreadcrumbList,FAQPage | 0 | 37 | 172 |
| /posts/investingInfo/monthly-dividend-etf-total-return-trap | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 30 | 162 |
| /en/posts/personalFinance/compound-vs-dca-calculator-guide | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 29 | 189 |
| /en/posts/personalFinance/four-account-salary-automation | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 27 | 157 |
| /posts/personalFinance/compound-vs-dca-calculator-guide | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 29 | 160 |
| /posts/personalFinance/four-account-salary-automation | 200 | 1 | YES | ko,en | BlogPosting,BreadcrumbList,FAQPage | 0 | 27 | 174 |
| /posts/personalFinance/home-price-by-monthly-mortgage-payment | 200 | 1 | YES | ko | BlogPosting,BreadcrumbList,FAQPage | 0 | 30 | 165 |

## 10. 실행·오류·검증 경계

- Git 조회, 공개 GET, 원문/기존 HTML/sitemap의 임시 Node 메모리 분석, JSON-LD 읽기 검증을 수행했다. 위 자료를 만드는 별도 운영 스크립트는 추가하지 않았다.
- 일회성 Node stdin 분석 첫 실행은 PowerShell 입력 인코딩으로 한국어 정규식이 변형돼 SyntaxError가 났다. ASCII 정규식으로 재실행해 완료했다. rg middleware.* 조회도 Windows wildcard IO 오류가 났으며 실제 파일 proxy.js를 찾아 정상 읽었다. 두 오류 모두 애플리케이션 결함이 아니다.
- build/lint/기존 보고서를 재작성하는 검증기/API CLI는 실행하지 않았다. 코드 변경이 없는 읽기 전용 감사이며 postbuild의 public 변경을 피했다.
- 이 문서의 현재 PASS는 관측한 범위에 한정한다. 최신 색인·성과·실제 봇 접근의 최종 판정은 [외부 데이터](08-required-external-data.md) 확보 후 갱신해야 한다.

