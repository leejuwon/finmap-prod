# 3. Bing Webmaster Tools API 인증과 최초 연결

**판정** · 공식 JSON/REST 성과 수집 가능. 기존 API 키 수집기를 재사용할 수 있으며, FinMap 인증과 실제 응답 범위는 미검증이다. Microsoft가 공지한 SOAP/POX 종료일은 2026-08-31이다. 현재 코드는 이미 공식 `/webmaster/api.svc/json/` 경로를 사용한다. [Microsoft API 개요](https://learn.microsoft.com/en-us/bingwebmaster/) · [JSON/REST 전환 안내](https://www.bing.com/webmasters/help/?topicid=s0appox01)

## 인증

- **API 키** · 사용자가 Bing Webmaster Tools에 로그인하고 FinMap 사이트를 등록·소유 확인한다. Settings → API Access에서 처음이면 약관을 확인하고 API Key 메뉴에서 기존 키를 사용하거나 키를 발급받는다. 키는 사용자당 하나이며 그 사용자의 검증된 사이트에 적용된다. 정확한 사이트 URL과 키를 로컬의 `BING_SITE_URL`, `BING_WEBMASTER_API_KEY`에 지정한다. 현재 코드는 `apikey` 쿼리 파라미터와 조회 전용 메서드 목록을 사용한다. 로그에 전체 요청 URL을 기록하면 키가 포함되므로 메서드명과 상태만 기록한다. [Microsoft 인증 가이드](https://learn.microsoft.com/en-us/bingwebmaster/getting-access)
- **OAuth 2.0** · Microsoft 권장 경로다. Settings → API Access → OAuth Client에서 이름과 redirect URI를 등록하고 client ID/secret을 받는다. 로그인한 사이트 관리자가 `Webmaster.read`에 동의한 뒤 authorization code를 교환해 access/refresh token을 발급받는다. REST는 Bearer 토큰으로 호출하고 이후 공식 토큰 갱신을 사용한다. FinMap에 OAuth 연결과 토큰 갱신 구현은 없다. 개인 로컬 첫 검증에는 이미 구현된 키 경로를 사용한다. [Microsoft OAuth 가이드](https://learn.microsoft.com/en-us/bingwebmaster/oauth2)

## 조회 범위와 제약

| 구분 | 확인된 지원과 적용 범위 |
| --- | --- |
| 사이트와 일별 트래픽 | 기존 `GetUserSites`와 `GetRankAndTrafficStats(siteUrl)`. 일자·클릭·노출이 공식 응답 모델에 있고 평균 순위 필드는 없다. 메서드 공식 설명은 일일 갱신이며, 2023-03-24부터 웹·채팅·뉴스 등 전체 vertical 클릭·노출을 포함한다. |
| 검색어와 페이지 | 기존 `GetQueryStats(siteUrl)`, `GetPageStats(siteUrl)`는 상위 검색어·페이지 통계다. 공식 응답에 Date, 클릭, 노출, 평균 노출 위치와 평균 클릭 위치가 있다. Microsoft는 두 메서드가 주간 갱신된다고 설명한다. 페이지 통계의 XML 예시는 `Query`에 URL을 두고, JSON 예시는 같은 필드에 일반 예시 문자열을 두므로 실응답에서 URL 형태를 검증한다. |
| 교차 상세 | 공식 인터페이스에 `GetQueryPageStats`, `GetPageQueryStats`, 상세 메서드와 특정 검색어 트래픽 조회가 있다. 초기 구현 범위 밖이며 전체 조합, 날짜 필터, 페이지네이션 지원은 API 응답 검증 후 판단한다. |
| 크롤·색인 | 기존 `GetCrawlStats`. 공식 인터페이스는 `GetCrawlIssues`, `GetUrlInfo`(URL별 색인 상세) 및 사이트맵 조회도 제공한다. 수집 시 성과 데이터와 분리한다. |

[메서드 목록](https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.iwebmasterapi?view=bing-webmaster-dotnet) · [일별 메서드](https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.iwebmasterapi.getrankandtrafficstats?view=bing-webmaster-dotnet) · [트래픽 모델](https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.rankandtrafficstats?view=bing-webmaster-dotnet) · [페이지 응답](https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.iwebmasterapi.getpagestats?view=bing-webmaster-dotnet) · [검색어 응답](https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.iwebmasterapi.getquerystats?view=bing-webmaster-dotnet)

- Bing 포털의 Search Performance는 최대 16개월을 제공한다고 공식 발표했다. 확인한 세 성과 메서드의 공개 시그니처는 `siteUrl`만 받고 시작일·종료일·검색유형 필터를 명시하지 않는다. **REST 조회 가능 기간, 날짜 버킷과 최대 행 수, 상위 페이지·검색어의 REST 채널 범위, 읽기 호출의 구체적 쿼터 수치는 공개 문서에서 확정하지 못했다.** 실제 응답별 최초·최종 날짜, 간격, 필드, 사이트 등록 시점과 UI 필터 범위를 대조한다. URL 제출 쿼터는 조회 쿼터와 별개다. [포털 보관 기간 발표](https://blogs.bing.com/webmaster/2024/10/Bing-Webmaster-Tools-Extends-Search-Performance-Data-to-16-Months/) · [Search Performance 도움말](https://www.bing.com/webmasters/help/search-performance-c680da36) · [REST 전환 안내](https://www.bing.com/webmasters/help/?topicid=s0appox01)
- 공식 예시에 오프셋이 있는 날짜가 있으며 기존 코드는 Microsoft Date를 UTC 날짜로 변환한다. API 날짜 원문과 포털 버킷을 대조하기 전에는 기존 UTC 표기를 검증값으로 취급하지 않는다.

## 최초 연결 테스트와 최소 변경

자격증명을 설정한 뒤 `npm.cmd run search:check:bing -- --date=<미사용-실행일>`로 확인한다. 꺾쇠는 실제 YYYY-MM-DD 값으로 교체한다. 현재 `check:bing`은 `probe: true`를 넘기지만 동일 수집기가 받으며 실제로 CSV와 manifest에 쓴다. 대상 파일·폴더가 비어 있는 실행일을 고른다. `GetUserSites` 공식 응답의 사이트 항목과 URL이 정확히 일치하는지 확인하고, 일별 endpoint 성공과 데이터가 있는 날짜의 포털 값을 확인한다. query/page/crawl은 각각 HTTP·스키마·행·기간 상태를 검증한다. 현재 문자열 부분 일치와 `GetUserSites` 단독 성공으로도 찍힐 수 있는 PARTIAL_READY는 통과 근거가 부족하다.

기존 `bingGet`·재시도를 보존하고 먼저 응답 껍질과 필드를 엄격하게 검사한다. `GetPageStats`의 `Query`가 URL이면 페이지 필드에 배치하며 검색어 집계에서 제외한다. 현재 Bing raw JSON은 실제 HTTP 응답 대신 정규화된 행이다. 정규화 전에 받은 JSON 원문을 기록하고 미제공 지표는 null로 둔다. 서버 날짜 필터가 확인되지 않았으므로 검증된 일별 행만 현지 날짜로 월 범위에 잘라 집계한다. 페이지·쿼리 자료는 날짜 버킷과 범위가 확인된 경우에만 월별로 사용하고 그 외에는 반환 범위의 상위 스냅샷으로 보존한다. 429/일시적 오류는 순차 호출과 제한된 재시도로 처리한다.
