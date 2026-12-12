# 2. Google Search Console API 인증과 최초 연결

**판정** · 공식 API 수집 가능. 기존 수집기로 단일 property를 조회할 수 있으며 FinMap 인증·권한·실데이터 응답은 미검증이다.

## 인증과 property

1. Google Cloud 프로젝트에서 Search Console API를 활성화한다. 기존 로컬 CLI에는 서비스 계정 방식이 가장 짧다. 사용자가 서비스 계정을 준비하고 JSON은 저장소 밖에 보관한다. Windows 실행 계정에서 그 파일을 읽을 수 있어야 한다.
2. FinMap Search Console 소유자가 대상 property의 사용자 및 권한에서 서비스 계정 이메일을 추가한다. 제한된 사용자 권한부터 시험하고 실제 성과 조회로 필요한 접근을 확인한다. Cloud 쪽 역할과 Search Console 사이트 권한은 각각 설정한다.
3. 사용자가 `.env.search.local` 또는 실행 환경에 `GOOGLE_APPLICATION_CREDENTIALS`를 지정한다. 조회된 정확한 식별자를 `GSC_PROPERTIES`에 넣는다. 도메인은 `sc-domain:finmaphub.com`, URL 접두어는 예를 들어 `https://www.finmaphub.com/` 형식이다. 두 예시는 가능한 형태이며 어느 쪽이 현재 자료와 일치하는지는 discovery와 UI에서 확인한다. 겹치는 property는 독립 관측으로 다룬다. [Google 인증](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing) · [Sites.list](https://developers.google.com/webmaster-tools/v1/sites/list)
4. `package.json`의 `googleapis`는 `^174.0.1`, 잠금 파일과 현재 설치본은 174.0.1이다. `GoogleAuth`가 ADC 자격증명을 읽고 `webmasters.readonly` 범위의 OAuth 2.0 액세스 토큰으로 호출한다. CLI는 현재 자격증명 환경변수 유무를 게이트로 사용한다. Google은 사용자 OAuth도 지원한다. 사용자 동의 화면, 사용자 로그인/콜백, 갱신 토큰 관리와 `OAuth2Client` 연결은 FinMap에 구현되어 있지 않다. GSC만 시험할 경우 GA4 설정은 필요 없다. [Google 인증](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing)

## Search Analytics와 URL Inspection

- `sites.list` 결과와 설정 property를 대조한 뒤 `searchanalytics.query`로 일별, 페이지, 검색어, 기기, 국가, 페이지×검색어를 요청한다. 기본 기간은 종료일 포함 28일이고 기본 종료 지연은 3일이다. `--start-date`, `--end-date`, `--search-type`, `--include-page-query=false`로 조정한다. API 기간 경계는 PT이며 CLI 기본 종료일은 보고 시간대(KST 기본)에서 계산하므로 월 기준은 PT 날짜를 명시한다.
- 요청당 25,000행 페이지네이션이 있다. Google은 일·검색유형별 최대 50,000행과 상위/비공개 쿼리 누락을 문서화한다. 월별 총량은 사이트 일별 집계에서 얻고, 상세 테이블은 해당 범위의 관측값으로 사용한다. 기존 요청의 `searchType`은 deprecated이며 `type` 전환이 필요하다. 기존 CLI는 `dataState`, 차원 필터, 집계 방식을 명시하지 않는다. 공식 기본값은 확정된 데이터만 반환한다. 월별 경로에서 `dataState: final`, `type: web`, 선택한 필터 및 집계 방식과 응답 범위를 기록한다. 공급자 확정 상태와 해당 날짜 행의 존재 여부를 별도 검증한다. [query 명세](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) · [성능 데이터 수집 가이드](https://developers.google.com/webmaster-tools/v1/how-tos/all-your-data) · [쿼터](https://developers.google.com/webmaster-tools/limits)
- 공식 `index.inspect`는 Google 색인에 저장된 버전의 상태, canonical, 마지막 크롤 등 URL 단위 증거를 조회할 수 있다. 지원 property에 속한 URL과 동일한 읽기 범위를 사용한다. property당 2,000회/일·600회/분이며 API 기능은 색인된 버전 조회에 한정된다. 현재 FinMap에는 수동 검사 CSV import와 대상 목록이 있다. 실제 검사 호출과 결과 변환은 별도 후속 단계다. [URL Inspection](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect) · [쿼터](https://developers.google.com/webmaster-tools/limits)

## 최초 연결 테스트

인증을 설정한 뒤 `npm.cmd run search:discover:gsc -- --date=<미사용-실행일>`로 property와 권한을 확인한다. 이어 property 하나만 설정하고 `npm.cmd run search:fetch:gsc -- --date=<미사용-실행일> --start-date=2026-11-01 --end-date=2026-11-07 --include-page-query=false`처럼 UI에 값이 있는 종료된 7일을 선택한다. 꺾쇠 표기는 실제 YYYY-MM-DD 값으로 교체한다. discovery 및 fetch 대상 manifest와 해당 실행일의 raw/normalized 파일이 비어 있는 경로인지 실행 전에 확인한다.

통과 기준은 실제 인증 모드의 `sites.list` 성공, 기대 property 일치, 검색 성과 호출 성공 및 동일한 property·웹·PT 기간의 UI 일별 클릭/노출 대조다. 빈 결과는 호출 성공과 데이터 가용성을 나눠 기록하고, 401/403이면 인증·API 활성화·property 권한을 확인한다. 기존 manifest의 READY만으로 통과 처리하지 않는다.

월별 반복은 실행일 기반 저장을 교체한 뒤 시작한다. 현재 normalized 파일은 property 루프 안에서 같은 이름으로 기록되어 마지막 property가 남는다. raw 이름에는 정규식으로 바꾼 property만 들어가고 날짜는 실행일이며 기간·유형·필터가 빠져 있다. 같은 실행일에 다른 기간을 실행하거나 재실행하면 raw·CSV·manifest에 충돌이 생긴다. 현 GSC 정규화는 비어 있는 지표와 일별 구간 내부의 빠진 날짜를 0으로 만든다. 월별 경로는 응답 원본에서 누락을 보존해 Phase 2의 날짜·URL·CTR 검증과 연결한다. API 출처를 별도 증거 유형으로 기록하고 현재 `page_query` 이름을 Phase 2의 `page-query`에 매핑한다.
