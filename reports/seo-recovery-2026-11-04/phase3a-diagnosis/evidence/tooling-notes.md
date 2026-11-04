# 실행 환경의 탐색 오류와 수정

아래 항목은 파일 탐색·실행 환경 오류이며 애플리케이션이나 봇 수집 장애의 증거가 아니다. 최종 데이터 분석·테스트·직접 GET은 완료됐다.

| 실행한 명령 | 오류 | 해결 |
|---|---|---|
| `rg --files app src pages lib components`에 경로 필터 파이프 적용 | 이 저장소에 app/src/components 디렉터리 없음 | 실제 pages/lib/_components 구조를 탐색해 해당 파일을 읽음 |
| `rg --files pages lib components* utils public`에 경로 필터 파이프 적용 | Windows의 components* 경로 인수 오류 | `rg --files`의 실제 목록에서 _components를 확인 |
| `Get-Content 'pages/posts/[category]/[slug].js' -LiteralPath 'pages/posts/[category]/[slug].js' -Encoding utf8` | 경로를 위치 인수와 LiteralPath로 중복 전달 | `Get-Content -LiteralPath 'pages/posts/[category]/[slug].js' -Encoding utf8`로 정상 확인 |
| `Get-Content -LiteralPath 'pages/category/[category].js' -Encoding utf8 -TotalCount 90` | 실제 파일은 category/[slug].js | 실제 경로를 확인해 `[slug].js`를 읽음 |

초기 기본 sandbox에서 실행한 공개 robots GET의 `fetch`는 EACCES를 반환했다. 이 응답은 서버 HTTP 상태가 아니다. 사용자 요청 범위의 공개 GET 전용 보조 스크립트를 require_escalated로 실행해 자동 검토를 통과했고, 실제 41개 요청은 모두 200을 받았다. 자동 승인 거절이나 미해결 승인은 없다.

웹 열람 도구에서 search.naver.com/robots.txt 접근은 실패했다. 네이버 정책 페이지는 확인했지만 SERP 자동 접근의 허용 조건을 확인하지 못했으므로 자동 검색은 하지 않았다. Google 집계 불일치 공식 문서는 첫 열람에서 일시 timeout이 있었고, 같은 공식 페이지를 다시 열어 확인했다. 어떤 실패도 실제 순위·색인 판정으로 바꾸지 않았다.
