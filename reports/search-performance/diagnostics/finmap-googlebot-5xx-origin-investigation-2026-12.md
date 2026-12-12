# FinMap P0 Googlebot 5xx 및 크롤링 안정성 조사

2026-12-12 KST · 분석 및 보고서 작성만 수행

## 1. Final Verdict

**`ROOT_CAUSE_UNRESOLVED_LOGS_REQUIRED`** · 원인 상태 `ROOT_CAUSE_NOT_ESTABLISHED` · 현재 공개 표본에서 `NOT_REPRODUCED`

- **확인된 장애 증거** — 사용자 제공 GSC 자료에서 9월 21~26일 여러 페이지의 크롤링 5xx와 과거 호스트 연결 문제를 확인했다는 사실을 출발점으로 삼았다. URL별 요청과 응답 원문은 제공되지 않았다. 별개로 12월 12일 기존 공개 진단에서 XML 네 경로의 HTTP 502가 실제 관측됐고 약 129초 뒤 정상 XML 200을 확인했다. 그 요청은 진단 클라이언트 요청이었다.
- **확인되지 않은 실패 원인** — 9월 오류의 정확한 URL·코드·시간, 12월 502의 실패 Ray ID와 계층, Nginx/PM2/커널/Cloudflare의 당시 동시 기록이 없다. 현재 조사 세션에서 운영 서버나 Cloudflare 계정 로그를 열 수 없었으며, 과거 로그가 실제로 회전·삭제됐는지 또한 확인하지 못했다.
- **현재 판단** — 11개 공개 URL에 한 번씩 순차 GET해 11개 모두 200을 확인했다. 이 결과는 당시 장애가 있었다는 증거와 양립한다. 현재 재발률과 운영 프로세스 상태는 공개 HTTP 표본으로 평가할 수 없다. **운영 서버 변경보다 로그 확보가 먼저다.**

## 2. 시간대와 9월 15~26일 타임라인

GSC **검색 성과**의 날짜는 캘리포니아 현지 시간(PT)이다. 아래 9월 성과일의 자정은 PDT(UTC−7)이며 같은 날짜 **07:00 UTC / 16:00 KST**부터 시작한다. **Crawl Stats UI**의 날짜 및 URL 예시 타임스탬프는 제공된 요약에 표시 시간대가 남아 있지 않다. 검색 성과의 PT를 Crawl Stats 날짜에 자동 적용하지 않는다. 원본 내보내기의 시간대 또는 오프셋을 확인하고 UTC로 합친다. 10/01·10/16은 PT가 PDT, 11/08·11/29·12/02·12/12는 PST(UTC−8)로 성과일이 08:00 UTC / 17:00 KST에 시작한다. [Google Search Console 데이터 시간대](https://support.google.com/webmasters/answer/96568) · [Crawl Stats 집계와 예시](https://support.google.com/webmasters/answer/9679690/crawl-stats-report)

| 성과일 PT | property 노출 / 클릭 | 장애 증거와 해석 |
| --- | ---: | --- |
| 9/15 | 1 / 0 | 장애 선행 여부 미확인 |
| 9/16 | 2 / 1 | 장애 선행 여부 미확인 |
| 9/17 | 31 / 0 | 31회 중 30회는 정확한 `site:` 검색어. 같은 날의 GSC 응답 코드는 미제공 |
| 9/18 | 67 / 0 | 공개 `site:` 총 12회. 같은 날의 서버·CDN 오류 기록 미확보 |
| 9/19 | 0 / 0 | 낮은 노출 구간의 관측 경계. 장애 시작 시각은 확인되지 않음 |
| 9/20 | 1 / 0 | 장애 선행 여부 미확인 |
| 9/21 | 3 / 0 | 사용자 GSC 요약의 여러 URL 5xx 구간에 해당. 당일 오류 URL·코드·건수 미제공 |
| 9/22 | 3 / 0 | 같은 구간. 일별 분해 미확인 |
| 9/23 | 0 / 0 | 같은 구간. 노출 0은 요청 실패 건수를 뜻하지 않음 |
| 9/24 | 1 / 0 | 같은 구간. 시장지수에 별도로 성공적인 저장 크롤이 기록됨(17:47:59 UTC). 실패 표본의 URL과 연결할 수 없음 |
| 9/25 | 1 / 0 | 같은 구간. 일별 분해 미확인 |
| 9/26 | 2 / 0 | 같은 구간. 시간 집중과 여러 URL의 동시 실패 미확인 |

9/21~26 성과는 6일에 10노출·0클릭이다. 9/19~20에도 이미 낮은 성과가 보인다. **보고된 오류 집중 구간과 낮은 노출이 일부 겹치지만, 9/19 하락에 오류가 선행했다는 증거는 확보되지 않았다.** GSC 응답 예시의 날짜 범위를 같은 UTC 축에 올리기 전에는 시간 단위 선후·동시성을 계산할 수 없다. 사용자 요약의 약 99% 크롤 성공과 최근 연결 실패율 개선은 집계 범위·분모가 확인되지 않았으므로 특정 6일이나 특정 URL에 적용하지 않았다. [일별 성과 CSV](finmap-gsc-daily-timeline-2026-09-to-11.csv) · [기존 노출 진단](finmap-gsc-visibility-diagnosis-2026-09-to-11.md)

| 추가 비교일 | 확인된 자료 | 비어 있는 증거 |
| --- | --- | --- |
| 10/01 PT | 0노출·0클릭 | 서버 로그 및 GSC 크롤 응답 예시 |
| 10/16 PT | 1노출·0클릭 | 동일 |
| 11/08 PT | 1노출·0클릭 | 동일 |
| 11/29 PT | 0노출·0클릭. 영문 TNX 글의 저장 색인에 23:33:04 UTC 성공 크롤 | 핵심 9개 URL의 실패 시각과 코드 |
| 12/02 | 물가 글에 **09:28:55 UTC** 성공 크롤 및 색인 상태. 12월 월별 성과 스냅샷은 조사 범위에 없음 | URL별 5xx 및 호스트 원본 시계열 |
| 12/12 | **13:31:48 UTC / 22:31:48 KST** 첫 묶음 시작. XML 네 경로 502. **13:33:57 UTC / 22:33:57 KST** 재조회 묶음의 네 경로는 200 | 첫 502의 요청별 정확한 시각·Ray ID·진단 헤더·실패 본문과 원본 로그 |

서버에서는 `timedatectl` 및 해당 로그의 오프셋을 각각 확인한다. 저장소 PM2의 앱 환경 `TZ=Asia/Seoul`은 실제 Ubuntu, Nginx, PM2 데몬 또는 journal의 시간대 보장이 아니다. 로그에서 원본 시각과 오프셋을 보존하고 정렬·조인은 UTC로 한다. 9/15~26 **PT** 선행 조사 범위는 `[2026-09-15 07:00Z, 2026-09-27 07:00Z)`다. Crawl Stats 시간대가 불명확할 때는 양끝 하루도 보존하고 시간대가 확인된 뒤 범위를 확정한다.

## 3. 실제 요청 경로와 확인 범위

| 구성 | 확인된 근거 | 미확인 |
| --- | --- | --- |
| Cloudflare | 현재 공개 응답의 `server: cloudflare`, `cf-ray` HKG 표본. 기존 12월 회복 응답에도 Cloudflare 헤더 | 502 실패 요청의 Cloudflare 처리/원본 응답과 당시 정책 |
| DigitalOcean Ubuntu와 Nginx | 사용자가 제시한 운영 토폴로지. 저장소에는 운영 vhost·`proxy_pass` 설정과 현재 호스트 상태를 증명할 자료가 없음 | 운영 호스트 제공사·OS·Nginx 실행 및 실제 upstream과 bind 상태 |
| PM2 | 저장소의 `ecosystem.config.js`에서 `finmap → web.js`, 별도 `finmap-crawler → server/crawler/runner.js` 확인 | 현재 로딩된 설정, 인스턴스 수·런타임 및 당시 재시작 기록 |
| Node/Next/Express | 저장소에서 Next production 준비, Express 압축·`public` 정적 서비스, `/healthz`, 기본 포트 8002·`0.0.0.0` bind 확인. 실제 `PORT` 환경값은 미확인 | 운영 Nginx가 현재 `127.0.0.1:8002`를 사용하는지와 Node 리스너 확인 필요 |

검증 대상 요청 경로는 **Cloudflare → 제공된 DigitalOcean Ubuntu/Nginx → 예정 upstream `127.0.0.1:8002` → PM2의 Node/Express/Next**다. 소스의 Node bind 주소와 Nginx가 연결할 주소는 별개다. `900M` 메모리 기반 재시작 설정은 저장소에서 **크롤러 프로세스**에 있으며 웹 앱의 기준으로 해석할 수 없다. XML은 `postbuild` 생성 정적 파일이므로 동일 시간 여러 XML 실패를 각 페이지 SSR 예외로 설명하기는 어렵다. [PM2 선언](../../../ecosystem.config.js) · [HTTP 앱 진입점](../../../web.js) · [사이트맵 생성 설정](../../../next-sitemap.config.js)

## 4. 조사 대상 URL별 Googlebot 증거와 현재 HTTP

9월 Googlebot **개별 5xx 표본 원문이 없으므로** 아래 모든 URL의 당시 실패 귀속은 미확인이다. 시장지수의 9/24 성공은 동일 시간 다른 요청의 실패를 배제하지 않는다. URL Inspection의 성공은 Google에 저장된 특정 크롤 결과이며, 공개 GET 200이나 색인 판정과 시점·의미가 다르다.

| URL | 이후 확인된 공개 결과 | Google 저장 상태 · 마지막 크롤 UTC |
| --- | --- | --- |
| `/` | 200 | 색인됨 · 11/30 21:05:16 |
| `/tools` | 200 | 색인됨 · 11/30 04:02:15 |
| `/tools/compound-interest` | 200 | 색인됨·fetch 성공 · 12/12 04:21:28 |
| `/tools/cagr-calculator` | 200 | 색인됨·fetch 성공 · 12/12 13:51:32. 이번 읽기 조회 |
| `/tools/dsr-ltv-calculator` | 200 | 크롤링됨·현재 미색인, fetch 성공 · 6/4 14:23:33. 9월 이후 이 URL의 Google 크롤을 입증하는 자료 없음 |
| `/tools/home-buying-budget-calculator` | 200 | Google이 URL을 알 수 없음 · 시간 미제공 |
| `/market/indices` | 200 | 크롤링됨·현재 미색인, fetch 성공 · 9/24 17:47:59 |
| `/posts/economicInfo/inflation-basics` | 200 | 색인됨·fetch 성공 · 12/2 09:28:55. 이번 읽기 조회 |
| `/sitemap.xml` | 12/12 공개 502 이후 200, 이번에도 200 | 등록 사이트맵 마지막 다운로드 12/7 15:07:54 UTC, 당시 보관본 오류·경고 0. 12/12 실패 요청의 주체는 Googlebot으로 확인되지 않음 |

이번 GSC 호출은 기존 OAuth 읽기 범위로 없던 CAGR과 물가 글의 Inspection 2건만 보충했다. GSC Crawl Stats의 예시 목록은 샘플이며 실제 요청 전수나 일별 분모가 아니다. 크롤량 변화·호스트 단위 오류율과 9월 시점의 색인 추세는 **`MANUAL_GSC_DATA_REQUIRED`**다. UI의 호스트별 **Server error (5xx), 총 요청, 응답시간, Server connectivity, DNS, robots.txt**, 그리고 표본의 URL·타임스탬프·오류 유형을 내보내면 UTC로 대조할 수 있다. [기존 색인 경로 증거](finmap-critical-url-indexing-p1-2026-12.md) · [이전 GSC 원자료](finmap-gsc-root-cause-evidence.json) · [Crawl Stats 도움말](https://support.google.com/webmasters/answer/9679690/crawl-stats-report)

## 5. 현재 공개 응답 표본과 재발 위험

2026-12-12 **14:02:30~14:02:35 UTC / 23:02:30~23:02:35 KST**. 일반 진단 UA의 공개 HTTPS GET, URL당 한 번, 순차 실행, 리디렉션 미추적. 클라이언트 요청 시작→헤더 및 본문 완료까지의 실측이며 Cloudflare→원본 시간이나 서버 내부 실행시간으로 사용하지 않는다.

| 경로 | HTTP | 헤더 / 전체 ms | 응답 확인 |
| --- | ---: | ---: | --- |
| `/` | 200 | 399 / 420 | HTML |
| `/tools` | 200 | 124 / 125 | HTML |
| `/tools/compound-interest` | 200 | 130 / 132 | HTML |
| `/tools/cagr-calculator` | 200 | 99 / 101 | HTML |
| `/tools/dsr-ltv-calculator` | 200 | 124 / 127 | HTML |
| `/tools/home-buying-budget-calculator` | 200 | 119 / 120 | HTML |
| `/market/indices` | 200 | 105 / 105 | HTML |
| `/posts/economicInfo/inflation-basics` | 200 | 130 / 133 | HTML |
| `/robots.txt` | 200 | 200 / 201 | robots 지시문 |
| `/sitemap.xml` | 200 | 123 / 124 | XML 인덱스, `loc` 1 |
| `/sitemap-0.xml` | 200 | 104 / 105 | XML URL 집합, `loc` 228 |

결과는 **11/11 HTTP 200, 전체 101~420ms, 5xx `NOT_REPRODUCED`**다. KO·EN XML의 회복은 선행 진단의 200을 재사용했다. 상태를 확인하려고 반복 요청하거나 Googlebot UA를 흉내 내지 않았다. 현재 공개 장애의 신호는 없지만, 단일 시점·Cloudflare HKG 경로의 표본으로 간헐 장애 재발률, Googlebot별 처리, Nginx/PM2 가동·자원 상태를 분리할 수 없다. 사이트맵 간헐 실패가 반복되면 URL 발견 지연이 생길 수 있고, HTML의 지속적인 5xx/연결 문제는 크롤량을 낮추거나 오래 지속될 경우 색인 유지에 영향을 줄 수 있다. 이 과정이 순위 하락을 입증하지는 않는다. [Google의 5xx 처리](https://developers.google.com/crawling/docs/troubleshooting/http-status-codes) · [크롤량과 순위의 구분](https://developers.google.com/crawling/docs/myths-about-crawling)

정상 비교용 Ray ID는 이번 `/sitemap.xml`의 `a68d447c2857ef7b-HKG`(14:02:34.190 UTC)과 자식의 `a68d447e582bef7b-HKG`(14:02:34.538 UTC)다. 이 값들은 과거 실패 요청의 식별자가 아니다.

## 6. 원인 후보 평가

| 가설 | 관측 증거 | 반대·대안 설명 및 미확인 | 판단 / 필요한 로그 |
| --- | --- | --- | --- |
| H1 PM2/Node 종료·재시작 | 공통 앱 경로에서 그런 장애가 여러 URL에 영향을 줄 수 있음 | 앱 중지·exit·restart 기록 없음. XML 502 직후 HTML 정상 표본만으로 동시 프로세스 생존이나 부재를 확인할 수 없음 | **INSUFFICIENT**. 웹 `finmap` PID·exit/signal, 부팅·Next 준비 시각과 포트 listener, Nginx 거절 시간의 대조 |
| H2 Nginx upstream timeout/연결 실패 | 502와 과거 연결 실패는 호환되는 관측 | 9월 세부 코드·Nginx 로그 없음. 502만으로 timeout, reset 또는 연결 거절을 분류할 수 없음 | **LOW**. `upstream timed out`, `connect() failed`, `prematurely closed`, `reset by peer`와 access/upstream 상태 및 지연 |
| H3 메모리·CPU·디스크 압박 | 웹과 크롤러가 같은 서버라면 자원을 공유할 가능성이 있음 | 실제 동거/압박, OOM kill, 포화 지표 미확인. 저장소의 900M는 크롤러 설정 | **INSUFFICIENT**. kernel/journal OOM, PID/cgroup, 보존된 CPU·메모리·I/O 시계열 및 파일시스템 오류 |
| H4 Cloudflare↔원본 연결 장애 | Cloudflare 경유가 현재와 회복 응답에서 확인되고 과거 연결 실패가 있었음 | 실패의 Ray ID·Cloudflare 진단 헤더·원본 매칭 없음. 원본이 생성한 502, edge 처리, 다른 중간 경로와 구분 불가 | **LOW**. edge/origin 상태, ray·colo·path, 통신 시간/오류, 같은 요청의 Nginx 기록 |
| H5 특정 페이지 SSR/API 예외 | Next 응답 및 클라이언트 데이터 로드는 예외 가능. 시장지수 클라이언트 API 의존은 이전에 확인 | 실제 예외 스택과 장애 URL 없음. 정적 XML 네 경로의 502는 개별 SSR 오류만으로 설명하기 어려움. JS API 오류와 HTML 크롤 실패는 별개 | **LOW**. 해당 요청 상태, 경로, 같은 시간의 예외 분류와 배포 빌드, 다른 정적·동적 URL 비교 |
| H6 동시 요청이 처리 한계 초과 | 다중 URL 오류 요약이 있음 | 다중 URL은 동시성의 증거가 아님. 트래픽·동시 연결·queue·worker or event-loop 지표 없음 | **INSUFFICIENT**. 분·초별 요청량/출처 유형, 동시 연결, upstream connect/header/response 시간, 부하 지표 |
| H7 검색 하락과 독립적인 개별 서버 오류 | 관측된 9/19 노출 경계는 제공된 9/21~26 오류 구간보다 앞서며, 12월 XML 오류는 별도 시기 | 9/15~20 선행 장애가 검증되지 않았고 후속 크롤 억제 가능성도 열린 상태 | **MEDIUM**, 독립 사건이었을 가능성에 한정. 선행 기간과 후기 GSC 호스트 시계열, 정확한 배포/오류 UTC 필요 |

**장애 결과가 확인된 항목은 Google이 보고한 9월 크롤 5xx와 공개 진단이 수신한 12월 502다. 원인까지 확인된 항목은 없다.** 운영 로그 접근 불가와 로그 보존 상태 미검증을 구분한다. 서버에서 회전본·외부 백업·journal 보존 범위를 확인했고 해당 시각 기록이 실제로 없을 때 해당 범위에 `HISTORICAL_LOG_UNAVAILABLE`를 부여한다. 기록 부재를 장애 부재로 해석하지 않는다.

## 7. 운영 서버에서 담당자가 실행할 읽기 전용 명령

이번 진단에서는 **SSH와 아래 서버 명령을 실행하지 않았다.** 운영 호스트가 실제 Ubuntu/Nginx인 경우에 사용하는 예시다. 먼저 현재 패킷 경로와 로그 보존 여부를 확인한다. 로그 내용을 공유할 때 IP, 쿼리 문자열, 쿠키·토큰, 환경 설정값을 제외한다.

```bash
# 시간대, 현재 상태, 운영 리스너. 설정 변경 없음
timedatectl show -p Timezone -p NTPSynchronized
systemctl show nginx -p ActiveState -p SubState -p NRestarts -p ActiveEnterTimestamp
sudo ss -lntp 'sport = :8002'
pgrep -x finmap
ps -C finmap -o pid,ppid,lstart,etime,rss,pcpu
df -h / /var/log
df -i / /var/log
free -m

# 설정 전체는 출력하지 않고 표준 설정의 8002 proxy_pass 선언 개수만 확인
sudo grep -RohE '^[[:space:]]*proxy_pass[[:space:]]+http://127\.0\.0\.1:8002([/;[:space:]]|$)'   /etc/nginx/nginx.conf /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null | wc -l

# 현재 파일과 회전본 확인. 수정일은 보존의 힌트이며 로그 첫/마지막 행과 대조
sudo find /var/log/nginx -maxdepth 1 -type f \( -name '*access*' -o -name '*error*' \) \
  -printf '%TY-%Tm-%Td %TH:%TM %s %f\n'
sudo journalctl --list-boots --no-pager
```

8002 선언의 개수는 설정 파일 존재 여부만 보조 확인한다. 실제 vhost 라우팅과 listener는 각각 확인한다. PM2 PID/재시작은 운영 계정의 **이미 존재하는** 데몬 상태 또는 보존 로그로 확인한다. PM2가 관리하는 앱 이름이 `finmap`과 다르면 해당 앱 이름으로 바꾼다. `pm2 env`, 전체 설정 덤프, 프로세스 환경변수는 제출 자료에 포함하지 않는다.

아래 예시는 Combined access 로그에서 회전본까지 읽고 UTC 분 단위 합계만 출력한다. 실제 vhost 로그 파일명이 다르면 정확한 파일을 지정한다. GSC Crawl Stats 예시의 시간대가 확인되면 그 시간대의 UTC 범위도 추가한다.

```bash
sudo python3 - <<'PY'
import glob, gzip, re
from collections import Counter
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

utc = timezone.utc
pt = ZoneInfo("America/Los_Angeles")
comparisons = ["2026-10-01", "2026-10-16", "2026-11-08", "2026-11-29", "2026-12-02"]
start = datetime(2026, 9, 15, tzinfo=pt)
windows = [(start.astimezone(utc), (start + timedelta(days=12)).astimezone(utc))]
for day in comparisons:
    a = datetime.fromisoformat(day).replace(tzinfo=pt)
    windows.append((a.astimezone(utc), (a + timedelta(days=1)).astimezone(utc)))
windows.append((datetime(2026, 12, 12, 13, 30, tzinfo=utc),
                datetime(2026, 12, 12, 13, 36, tzinfo=utc)))
targets = {
    "/", "/tools", "/tools/compound-interest", "/tools/cagr-calculator",
    "/tools/dsr-ltv-calculator", "/tools/home-buying-budget-calculator",
    "/market/indices", "/posts/economicInfo/inflation-basics", "/robots.txt",
    "/sitemap.xml", "/sitemap-0.xml", "/sitemap-ko.xml", "/sitemap-en.xml",
}
combined = re.compile(r'\[([^\]]+)\] "(?:GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS) ([^ ]+) HTTP/[^"]+" (\d{3}) (?:\d+|-) "[^"]*" "([^"]*)"')
all_requests, errors = Counter(), Counter()
coverage = []
for filename in sorted(glob.glob("/var/log/nginx/access.log*")):
    stream = gzip.open if filename.endswith(".gz") else open
    first = last = None
    with stream(filename, "rt", encoding="utf-8", errors="replace") as log:
        for line in log:
            match = combined.search(line)
            if not match:
                continue
            stamp, uri, status, ua = match.groups()
            try:
                event = datetime.strptime(stamp, "%d/%b/%Y:%H:%M:%S %z").astimezone(utc)
            except ValueError:
                continue
            first = min(first or event, event)
            last = max(last or event, event)
            if not any(a <= event < b for a, b in windows):
                continue
            minute = event.strftime("%Y-%m-%dT%H:%MZ")
            bot_hint = "Googlebot_UA_only" if "googlebot" in ua.lower() else "other"
            all_requests[minute, bot_hint] += 1
            if status.startswith("5"):
                path = uri.split("?", 1)[0]
                errors[minute, path if path in targets else "_other_", status, bot_hint] += 1
    if first is not None:
        coverage.append((first.isoformat(), last.isoformat()))

print("Observed UTC bounds per parsed log", coverage)
for (minute, path, status, agent), count in sorted(errors.items()):
    print(minute, path, status, agent, "5xx", count,
          "same_minute_requests_for_agent", all_requests[minute, agent])
PY
```

이 결과의 `Googlebot_UA_only`는 후보 표시다. 운영 환경 안에서만 **신뢰 가능한 실제 클라이언트 IP**를 확인해 Google 공개 crawler 범위 또는 역방향 DNS 후 정방향 일치로 검증한다. Nginx가 Cloudflare 전송 IP만 기록한 경우 원본 방문자 IP와 혼동할 수 있다. 검증 후에도 외부로 공유하는 보고서는 분·경로·코드·정당한 bot 여부만 포함한다. [공식 Googlebot 검증 절차](https://developers.google.com/crawling/docs/crawlers-fetchers/verify-google-requests)

```bash
# error.log의 표기 시간대에서 아래 UTC 창과 일치하는 행을 운영 환경 안에서 확인
# 요청 URL과 클라이언트 IP가 있는 꼬리는 출력하지 않고 날짜/시각과 오류 유형만 표시
sudo zcat -f -- /var/log/nginx/error.log* | awk '
  /upstream timed out/              {print $1, $2, "upstream_timeout"; next}
  /connect\(\) failed/              {print $1, $2, "connect_failed"; next}
  /upstream prematurely closed/     {print $1, $2, "premature_close"; next}
  /connection reset|reset by peer/  {print $1, $2, "connection_reset"; next}
  /worker_connections are not enough/ {print $1, $2, "worker_capacity"}
'

# 원본 journal의 9월 창. 날짜는 UTC로 고정
sudo journalctl -u nginx --utc --since '2026-09-15 07:00:00 UTC' \
  --until '2026-09-27 06:59:59 UTC' --no-pager -o short-iso |
  awk '/(Started|Stopped|Failed|Main process exited)/ {print $1, $2, $3}'

sudo journalctl -k --utc --since '2026-09-15 07:00:00 UTC' \
  --until '2026-09-27 06:59:59 UTC' --no-pager -o short-iso |
  awk 'tolower($0) ~ /out of memory|oom.kill|killed process|i\/o error/ {
    print $1, "kernel_memory_or_io_event"
  }'
```

journal은 12월 `13:30:00–13:35:59 UTC`와 나머지 비교일에 같은 방식으로 조회한다. 별도 웹 사용자 계정의 PM2 데몬 로그·`finmap` 앱 stderr에 타임스탬프가 있는 경우만 동일 UTC 창의 **exit signal/코드, PID 교체, listen 재개, Next 준비 실패, 런타임 예외**의 시각을 대조한다. `sar` 또는 기존 호스팅 자원 시계열이 보존되어 있으면 로그에 기록된 실제 날짜가 맞는지 확인한 후 CPU, 메모리, swap, 디스크 I/O를 비교한다. 오늘의 `free`·`df`는 과거 압박 증거로 쓰지 않는다. 이 절차에서 reload·restart나 로그 설정 변경은 수행하지 않는다. [Nginx upstream 상태·타이밍 필드](https://nginx.org/en/docs/http/ngx_http_upstream_module.html)

```bash
# 기존 PM2 운영 계정으로 실행. PM2 CLI를 호출하지 않고 보존 파일을 읽음
pm2_dir="${PM2_HOME:-$HOME/.pm2}"
find "$pm2_dir" -maxdepth 2 -type f \
  \( -name 'pm2.log*' -o -name 'finmap-out*.log*' -o -name 'finmap-error*.log*' \) \
  -printf '%TY-%Tm-%Td %TH:%TM %s %f\n'

# ISO 시각이 있는 웹 앱 lifecycle 행만 분류. 크롤러 이름과 로그 원문은 제외
zcat -f -- "$pm2_dir"/pm2.log* | awk '
  /App \[finmap:/ {
    t = "TIMESTAMP_UNAVAILABLE"
    if (match($0, /^[0-9]{4}-[0-9]{2}-[0-9]{2}[T ][0-9]{2}:[0-9]{2}:[0-9]{2}/))
      t = substr($0, RSTART, RLENGTH)
    if (/exited/) print t, "web_app_exit"
    else if (/online/) print t, "web_app_online"
    else if (/starting/) print t, "web_app_starting"
  }'
```

이 예시는 이벤트 존재 여부를 찾는 첫 단계다. 잘려 나온 시각에 사용할 오프셋은 원본 로그 또는 데몬 실행 환경에서 확인한다. 타임스탬프 없는 앱 로그에서 장애 시각을 추정하지 않는다.

## 8. 추가 Cloudflare 자료와 최소 변경 기준

보존된 Zone HTTP Requests 또는 이미 저장된 Logpush에서 `www.finmaphub.com`을 고른다. 필요한 데이터는 **UTC 시각, 쿼리를 뺀 URL 경로, EdgeResponseStatus, OriginResponseStatus, Ray ID, colo, cache 상태와 RequestSource, 가용한 원본 연결·응답시간**이다. 오류가 집중된 분은 총 요청량과 500/502/503/504 및 필요 시 52x를 따로 추출한다. WAF·rate limiting은 같은 창의 Security Events 동작·규칙·Ray 일치가 있을 때만 관련 후보로 올린다. 요청 IP·쿠키·인증 헤더는 내보낼 필요가 없다. [Cloudflare HTTP Requests 필드](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/zone/http_requests/) · [Cloudflare 502/504 분류](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-502-504/)

- **Edge 502와 원본 502가 같은 Ray/UTC·경로에서 연결**되면 먼저 원본 프록시·upstream 기록을 확인한다. **원본 응답 없음/0**이면 cache·Workers·RequestSource·연결 기록을 함께 확인한다. 상태 0만으로 원본 다운이나 Cloudflare 자체 장애를 판정할 수 없다. 실패 응답을 재채집하면 `cf-error-type`, `cf-error-origin`, `cf-ray`, 응답 시각과 본문 유형을 남긴다.
- 실제 계정 로그·아카이브의 시작일/종료일, 9월과 12월의 수집 공백, 유효한 샘플링 범위를 확인한다. 대시보드 집계만 남아 있으면 상태별 합계와 시간대까지만 사용하고 URL·Ray ID를 복원하지 않는다.

| 우선순위 | 조치와 최소 변경 기준 |
| --- | --- |
| **P0** | **증거 확보**. 9/15~26 UTC 정렬 자료와 12/12 13:30~13:35 UTC의 Cloudflare/Nginx/PM2 기록을 보존·대조. 지속 5xx 또는 현재 명백한 실패 계층이 확인되면 그 계층의 운영 장애로 대응 |
| **P1** | GSC 예시와 요청량·호스트 상태, 동일 URL의 실패 후 성공·재크롤을 매칭. 현재 보존 로그에 upstream 상태/시간·상관 ID가 없다는 점이 확인되면 별도 승인 후 그 필드만 추가하는 최소 관측 개선 검토 |
| **P2** | 동일 Ray/시간에서 실제 병목을 재현한 경우에만 해당 앱 경로·프록시·자원 설정의 좁은 변경 검토. 연결 거절이면 listener/프로세스 생애주기, 정상 연결 후 지연이면 느린 처리, 특정 경로의 예외면 그 경로를 우선. 로그 근거 없이 timeout·메모리·WAF를 변경하지 않음 |

**최종 운영 판단 · 당장 수정보다 추가 로그 확보가 먼저다.** 현재 공개 표본은 정상 응답했고 재발하지 않았으며, 과거의 실패 계층은 숨은 상태다. 이번 작업은 신규 보고서 작성과 제한된 공개 GET·공식 읽기 전용 GSC 조회만 수행했다.
