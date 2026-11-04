# 외부 증거 수동 확인 시트

작성일: 2026-11-05 KST · **총 20개 항목** · P1은 네이버 우선, P2는 Google 색인 확인

현재 계정 결과·SERP·봇 로그가 필요한 부분만 남겼다. 기존 CSV·Excel의 재다운로드나 키·토큰·쿠키 공유는 필요 없다. 조회 날짜, 속성, 기기, query를 함께 기록한다. 그룹에 URL/query가 여러 개 있으면 결과는 각각 별도 행에 남긴다. 아래는 자료 조회이며 색인 요청·사이트맵 제출·설정 변경을 포함하지 않는다.

| 번호·우선도 | URL / 검색어 | 확인할 화면 | 기록값 | 필요한 이유 |
|---|---|---|---|---|
| 1 · P1 | `ltv계산기`, `ltv dsr 계산기` | 네이버 통합검색·웹 영역, PC 우선 | query별 시각 KST·기기·영역·확인 범위 N·FinMap URL 전부·영역 내 순위·상위 경쟁 URL 3개/유형 | 33,400/3과 633/20의 순위·URL·영역 차이를 구별 |
| 2 · P1 | `dsr 계산기`, `ltv 계산기`, `대출 가능액 계산기` | 같은 조건 네이버 결과 | 각 query의 실제 owner, 붙여쓰기 변형의 별도 결과 | Top30 미등재를 0으로 판단하지 않고 한도 owner 확인 |
| 3 · P1 | `복리 계산기`, `복리계산기` | 네이버 결과, PC/모바일 가능하면 각각 | FinMap URL·순위·경쟁 계산기의 입력/결과 유형 | 일반 복리의 현재 가시성·변형 차이 |
| 4 · P1 | `적립식 복리계산기`, `월복리 계산기`, `월복리계산기` | 네이버 결과 | query별 URL·순위·계산기/설명글/블로그 구분 | Compound/DCA의 실제 의도 경계 확인 |
| 5 · P1 | `주담대 금리 계산기`, `주담대 계산기` | 네이버 결과 | 실시간 금리/한도/상환 도구의 영역·비중, 실제 FinMap URL | 금리 조회와 상환 계산의 의도 차이 |
| 6 · P1 | `주담대 원리금 계산기`, `아파트 구매 계산기` | 네이버 결과 | Mortgage/Home-buying 관측 여부·순위·기기 | 보호할 참고 query와 구매예산 분리 확인 |
| 7 · P1 | `cagr 계산기` | 네이버 결과 | 실제 URL·순위·공식/개인 계산기 등 경쟁 유형 | CAGR 가시성 손실 후보 검증 |
| 8 · P1 | `dca 계산기`, `적립식 투자 계산기` | 네이버 결과 | 도구 vs dca-guide URL, 현재 결과 범위 | hub와 도구를 합치지 않고 역할 확인 |
| 9 · P1/P2 | FinMap GSC 속성·8~10월 성과 | GSC 좌측 속성 선택·성과 필터 | 정확한 속성 문자열, 검색유형, 추가 필터, 날짜. 인증정보 제외 | property ID 미확인과 집계 조건 확인 |
| 10 · P1 | 네이버 daily·Top30 URL·Top30 query | Search Advisor 검색 성과의 기기 선택 | 각 표의 PC/모바일/전체, 적용 기간 8/6~11/3 재확인 | Top30/전체 비중과 기간 비교의 조건 확인 |
| 11 · P1 | 핵심 7개 URL | Search Advisor의 수집 현황·색인/웹페이지 진단에서 제공되는 범위 | 조회일·페이지별 수집 성공/실패·마지막 수집일·색인/진단 표시 원문 | 현재 200과 실제 Yeti 수집을 구별. 제공되지 않는 URL 상태는 미제공 기록 |
| 12 · P2 | /tools/compound-interest, /tools/cagr-calculator | GSC URL Inspection의 저장 결과 | URL별 verdict·coverage·last crawl·fetch·robots/noindex·사용자/Google canonical | 10월 저노출/행 부재가 현재 미색인 때문인지 확인 |
| 13 · P1/P2 | /tools/dsr-ltv-calculator, /tools/home-buying-budget-calculator | 같은 저장 결과 | 동일 필드와 현재 선택한 property | 한도·예산 보호 URL의 현재 상태 확정 |
| 14 · P2 | /tools/goal-simulator, /en/tools/goal-simulator | 같은 저장 결과 | 동일 필드, 언어별 결과 별도 기록 | 기존 Google 클릭 보전과 과거 EN 미색인 재확인 |
| 15 · P2 | /en/tools/compound-interest, /en/posts/investingInfo/tnx-basics | 같은 저장 결과 | 동일 필드·실제 Google canonical | 과거 Crawled not indexed와 이후 노출을 현재 상태와 구별 |
| 16 · P2 | /en/posts/economicInfo/fx-basics, /posts/personalFinance/compound-vs-dca-calculator-guide | 같은 저장 결과 | 동일 필드·발견 경로·최근 수집일 | FX 감소 및 신규 글의 짧은 관측을 구별 |
| 17 · P1 | 9/3 `d8037a4`, `ed06d22` | 기존 배포 기록·가능한 서버/Yeti 로그 | 운영 배포 시각 KST·커밋/빌드 대응·해당 URL 첫 재수집·응답코드 | 9/4~7 변화점과 실제 처리 시점 대조 |
| 18 · P1 | 9/15~17 네 작업군 | 기존 배포 기록·수집 로그 | 4e9f987/6e73e1d/4012d8f/ce2d81b의 배포·수집일. 실제 봇 검증 근거 | Git 날짜를 단일 효과로 해석하지 않기 위해 필요 |
| 19 · P2 | 10/29~30 신규 16개, 특히 본문 유입 0인 7개 | 기존 배포 기록·GSC 저장 색인·카테고리 | 실제 최초 배포일·마지막 수집·현재 색인. 필요 시 표본부터 기록 | 발행일과 운영 반영일, 3일 표본 한계 보완 |
| 20 · P1 | 핵심 계산기 6개와 Seoul Top100 | 일반 브라우저 PC·모바일의 계산기 화면 | 입력→계산→결과 변화·단위·오류·콘솔·최초 화면. Seoul 목록·필터 동작 | 이번 HTML/소스 검사가 확인하지 못한 실제 JS·조작 가능성 확인 |

모든 URL은 `https://www.finmaphub.com`을 앞에 붙인다. SERP 미발견은 ‘상위 N개/영역 X에서 미발견’으로 기록한다. 광고 순서와 웹문서 순위를 섞지 않는다. A열 목록 번호는 검색순위로 쓰지 않는다. PC/모바일이나 개인화·지역 조건이 다르면 별도 기록한다.

Google 저장 결과에서 다른 canonical이 나와도 정상 대체인지 먼저 확인한다. HTTP 200이나 ‘라이브 접근 가능’을 INDEXED로 쓰지 않는다. 아파트 상세는 정책상 의도적 noindex이며 검사 결과를 이유로 해제하지 않는다. 제공되지 않는 네이버 평균순위·query×URL×date 자료는 생성하지 않는다.

기록 템플릿: [SERP](data/manual-serp-observations.csv), [URL Inspection](data/manual-url-inspection.csv), [운영·필터 증거](data/manual-operations-evidence.csv). 템플릿은 `MISSING_DATA` 상태이며 채워지지 않은 행은 실제 관측으로 사용할 수 없다. 우선 1·9·10·11·12·13·17번을 확보하면 원인 후보를 가장 빠르게 줄일 수 있다.
