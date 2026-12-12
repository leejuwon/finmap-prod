# 4. Naver Search Advisor 수집 방식과 제약

**판정** · 수동 다운로드 후 로컬 자동 import 가능. 검토한 공식 성과 리포트·개발자 가이드·지원 문서에서 사이트별 검색 성과를 읽는 공개 API와 인증 절차를 확인하지 못했다. 제휴 수집요청 API는 네이버 로봇에 URL 수집을 요청하는 인터페이스다. IndexNow는 변경 URL을 알리고, 문서 상태 확인은 색인·수집 상태를 보여 준다. 성과용 API 권한으로 사용할 근거는 없다. [성과 리포트](https://searchadvisor.naver.com/guide/report-expose-ctr) · [제휴 수집요청](https://searchadvisor.naver.com/guide/crawl-request-api) · [IndexNow](https://searchadvisor.naver.com/guide/indexnow-faq) · [문서 상태 확인](https://searchadvisor.naver.com/guide/url-inspection)

공식 리포트는 웹 검색 관련 영역의 노출·클릭·CTR을 제공한다. 보관 범위는 업데이트 기준일 기준 최근 90일이고 기준일은 약 1주 전 데이터를 기준으로 한다. 기간 옵션은 1·7·30·60·90일이며, 검색어와 URL 표는 클릭 기준 Top 30이다. 실제 선택값과 화면의 시작·종료일을 기록한다. Top 30 밖 URL의 실적과 평균 검색 순위는 결측으로 유지하며, 시트의 번호는 표 순번으로 저장한다. [성과 리포트](https://searchadvisor.naver.com/guide/report-expose-ctr)

## A. 수동 다운로드 후 자동 import

1. 사용자가 자신의 계정으로 접속해 소유 확인된 FinMap 사이트의 콘텐츠 노출 및 클릭 리포트를 연다. UI에서 제공하는 일별 CSV와 URL·검색어 XLSX를 받는다. 사이트, 업데이트 기준일, 선택 기간의 양 끝, PC/Mobile 범위, 다운로드 시점을 파일별로 함께 기록한다. 기간·필터가 빠진 과거 파일은 미검증으로 보존한다.
2. 지정된 로컬 인박스에 원본과 등록 메타데이터를 둔다. CSV는 기존 `decode`·`normalize`·`importCsv`를, XLSX는 `readWorkbook`·`extractTables` 후 CSV import를 이용한다. 범용 인박스 명령을 추가해 원본과 시트 해시를 남기고 준비되지 않은 파일·모호한 날짜/CTR/시트는 검토 상태로 보낸다. 지원 형식은 CSV와 XLSX이며 구형 XLS를 받으면 사용자가 XLSX 또는 CSV로 변환한다.
3. 다음 달에도 확보할 수 있도록 정기적으로 원본을 저장한다. 일별 CSV에 시작일·종료일을 적용해 달력 월별 관측을 계산한다. 90일 롤링 파일이 겹치면 같은 사이트·필터·날짜의 행을 중복 합산하지 않는다. URL·검색어의 30일 창도 달력 월 기간이 정확히 일치할 때에만 월간 표에 연결한다.
4. 첫 점검은 대표 CSV 한 개와 URL·검색어 XLSX 각 한 개로 한다. 일자 범위와 결측일, 지표, Top 30의 대표 행과 표시 CTR을 UI에서 대조한다. 동일 파일을 다시 넣어도 중복되지 않고 동일 기준선이 보존되는지 검사한다. 기존 XLSX 테스트는 실제 저장된 사례의 URL·검색어 표 각 30행과 90일 CSV를 읽는다.

## B. 허용된 브라우저에서 다운로드 자동화 추가 검토

네이버 약관·운영정책과 공식 허용 여부를 먼저 확인한다. 허용 근거가 확보되면 사용자가 로그인한 브라우저에서 공개 UI 조작과 다운로드 결과만 별도 실험한다. 2단계 인증이나 CAPTCHA, 접근 차단 시 사람의 조작이 필요한 상태로 종료한다. 검토 범위에서 로그인 세션·쿠키·토큰 추출, 비공식 내부 API 호출, 접근 제어 우회는 제외한다. 허용 확인 전에는 A 방식으로 운영할 수 있다. [Search Advisor 이용약관](https://searchadvisor.naver.com/policy/terms) · [네이버 서비스 접근 및 이용에 관한 안내](https://policy.naver.com/rules/disclaimer.html)
