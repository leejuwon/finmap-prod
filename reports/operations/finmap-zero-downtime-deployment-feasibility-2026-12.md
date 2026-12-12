# FinMap 무중단 배포 전환 가능성과 운영 안정성

2026-12-12 KST · ANALYSIS ONLY · 저장소 기준 `38d6363`

## 결론

**추천 · 기존 fork 실행 방식을 사용하는 2포트 Blue-Green.** 현행 8002에서 서비스하는 웹을 계속 실행한 상태로 별도 릴리스 디렉터리와 예비 포트에서 새 버전을 준비한다. 직접 헬스·대표 라우트·정적 자산 검증이 끝난 뒤 Nginx upstream만 바꾸고, 구 버전을 남겨 복귀에 사용한다. 이 방식은 12월 12일에 확인된 **단일 upstream이 재시작 동안 사라지는 문제**를 예정된 배포 경로에서 피할 수 있다.

**4GB·무스왑 서버에서 적용 가능 여부는 미검증**이다. 빌드 외부화, 두 웹 프로세스와 크롤러가 겹칠 때의 메모리 여유, DB 연결 여유, 구버전 브라우저의 자산·데이터 요청 테스트를 모두 통과할 때 적용한다. 조건을 충족할 때까지 운영 방식과 자원을 유지한다. 같은 서버의 OOM, Nginx 또는 호스트 장애는 Blue-Green에서도 공유 위험이다.

12월 12일 502의 직접 경로는 **사용자가 새로 확인한 운영 근거에 따라** PM2 웹 재시작 → Nginx의 `127.0.0.1:8002` upstream 연결 거부로 반영했다. PM2 재시작을 시작한 명령·주체는 미확인이다. 이 결론은 12월 사건에 해당하며, 9월 Googlebot 오류에도 같은 원인이 있었다고 볼 증거는 없다. [이전 502 조사](../search-performance/diagnostics/finmap-googlebot-5xx-origin-investigation-2026-12.md)

## 1. 현재 배포와 시작 순서

| 항목 | 확인된 사실 | 판단에 필요한 미확인 항목 |
| --- | --- | --- |
| 운영 경로 | 사용자 확인 Ubuntu/DigitalOcean, Nginx → loopback 8002, PM2 `finmap`, `fork_mode`·1개, `autorestart=true`. 별도 `finmap-crawler`. | 실제 Nginx vhost/include 경로, keepalive·retry·timeout 설정, 운영 PM2 버전과 실행 CWD |
| PM2 선언 | `finmap`이 `web.js`를 직접 실행한다. 저장소의 900MB 메모리 재시작과 종료 대기는 **크롤러** 설정이다. 웹의 ready handshake·drain 관련 설정은 선언에 없다. | 운영에서 별도 override를 적용했는지, 특정 배포에서 어떤 명령을 썼는지 |
| 빌드 | `npm run build` → `next build --webpack` → npm `postbuild`에서 `next-sitemap`과 언어별 사이트맵 생성. 같은 경로에서 빌드하면 `.next`와 `public`의 XML이 바뀔 수 있다. | 운영 설치·빌드 위치, 전송 단위, 파일 교체 순서와 구버전 보존 여부 |
| 시작 | `npm start`는 production `node web.js`. `web.js`는 자신의 디렉터리로 CWD를 맞추고 `next({dev:false, dir:APP_DIR})`의 `prepare()`를 기다린다. 준비 오류에서는 종료한다. | 실제 cold start p50/p95와 준비 실패 분포 |
| 포트와 헬스 | Express 라우트를 구성한 뒤 `server.listen(PORT, '0.0.0.0')`. 포트 기본값 8002이며 `PORT`를 주입할 수 있다. `/healthz`는 no-store의 HTTP 200 `ok`로 리스너를 확인한다. | 앱 핸들러·대표 HTML·DB 읽기·자산 준비도는 현 헬스만으로 확인되지 않음 |
| 종료 | `web.js`에는 HTTP drain과 DB 풀 정리를 연결한 SIGINT/SIGTERM 처리가 없다. 종료·예외 처리가 별도로 있는 크롤러와 구별해야 한다. | 진행 요청의 최대 시간, 신호 이후 종료 시간, 실제 오래 열린 연결 유형 |

[PM2 앱 선언](../../ecosystem.config.js) · [HTTP 초기화 코드](../../web.js) · [빌드·시작 명령](../../package.json) · [채널 사이트맵 생성](../../scripts/generate_channel_sitemaps.js)

배포 관련 파일명, 셸·PowerShell·CI 정의 및 `pm2 start/restart/reload`, `git pull`, 배포형 `rsync`를 확인했다. 저장소에는 **운영 배포 절차를 자동 실행하는 스크립트나 CI 정의, 운영 Nginx 설정을 찾지 못했다.** 기존 배포 전후 문서는 검증 근거와 수동 입력란을 제공하지만, 빌드·전송·파일 교체·PM2 재시작 순서를 확정해 주지 않는다. 검사 기준 HEAD의 변경도 진단 보고서만 포함한다. Git 시각과 운영 반영 시각은 별개다. [기존 운영 검증 기록](../search-growth-p1-2c-4-final-production-verification.md)

단일 fork가 내려간 후에는 새 프로세스가 Next 준비를 마치고 listen하기까지 Nginx가 보낼 대상이 없다. 같은 디렉터리에서 빌드나 전송을 먼저 하면서 구 프로세스를 계속 돌린다면 포트가 열려 있어도 구 HTML과 새 chunk·manifest·사이트맵이 뒤섞일 수 있다. 운영에서 그런 교체가 실제로 있었는지는 미확인이다.

## 2. 12월 12일 재시작을 촉발했을 가능성

| 후보 | 현재 증거 | 판별 자료 |
| --- | --- | --- |
| 수동 배포 | 이전 문서에 배포 시각과 PM2 restart 결과의 수동 기록란이 있다. 이 사건의 실행 기록은 확인되지 않았다. | 사건 전후 작업자·배포 기록, 명령 감사 기록, 릴리스 파일 반영 시각 |
| 자동 배포 | 조사한 저장소에 실행 경로가 없다. 외부 CI/CD와 DigitalOcean 운영 자동화는 미확인이다. | 외부 러너·Webhook·호스팅 작업 이력, 성공/실패·실행 UTC |
| 외부 스케줄러 | 웹 앱 설정에서 `cron_restart`·`watch`·`max_memory_restart` 미설정인 운영 정보를 받았다. | 사용자·root cron, systemd timers, 호스팅 자동 작업의 **당시 실행** 기록 |
| PM2 자동 복구 | `autorestart=true`로 비정상 종료·프로세스 종료 후 복구될 수 있다. | 웹 앱의 exit code/signal, PID, PM2 데몬 이벤트, `Next prepare error`, 커널 OOM·서비스 저널 |
| 기타 운영 작업 | 서비스·호스트 재시작, 수동 프로세스 제어나 종속 작업이 가능하지만 직접 근거가 없다. | journal 부팅 ID, PM2 서비스 중지/시작, 운영 작업·배포 기록 |

PM2 누적 재시작 **1,271회**는 횟수의 집계다. 해당 시각의 작업자·종료 이유 또는 현재 재시작 빈도를 보여주지 않는다. 이를 이후의 재시작률로 보려면 앱·PM2 수명과 시간별 증가분이 필요하다. SIGINT 같은 신호 하나로 수동과 자동을 구분하기보다 PM2 종료→기동→listen, Nginx 연결 거절, 작업 기록을 UTC로 묶는다. 기존 공개 XML 오류 묶음은 **12월 12일 13:31:48 UTC / 22:31:48 KST 전후**이므로 상관 기록의 검색 창으로 사용할 수 있다. [PM2 자동 복구와 재시작 조건](https://pm2.keymetrics.io/docs/usage/restart-strategies/)

## 3. 세 방식 비교

아래 메모리는 운영 측정값이 아니다. **부하가 어느 정도 찬 웹 하나의 추가 메모리 `W`**를 먼저 실측하고, 비교를 위해서만 `W ≈ 0.3–0.8 GiB`를 임시 산정 범위로 사용했다. 워밍업·캐시·API 요청에서 범위를 넘을 수 있다. Node heap 제한·크롤러 재시작 임계값으로 대체하지 않는다.

| 방식 | 현재 구조에서의 조건 | 추가 메모리와 복잡도 | 실패·복구 |
| --- | --- | --- | --- |
| **A. PM2 cluster + reload** | PM2가 같은 리스너를 클러스터 worker에 공유. 안정 용량은 2 worker 기준. 새 worker 준비 확인, 종료 drain, 릴리스 라우팅과 자산 보존 필요. 현재 fork를 cluster로 전환하는 최초 작업 자체에도 별도 전환 계획이 필요 | 단일 fork 대비 **평상시 +W**(예시 0.3–0.8 GiB). 2 worker의 순차 교체 중 **일시 +2W**(0.6–1.6 GiB)까지 산정. 중간 복잡도 | reload 제한 시간 초과 시 PM2가 기존 restart로 되돌아갈 수 있다. 같은 포트에서 새·구 worker가 섞이는 동안 잘못된 릴리스 자산의 원인 추적이 어렵다. 이전 바이너리·manifest 복귀와 worker 준비 재검증 필요 |
| **B. 두 포트 Blue-Green** | fork 1개씩, 예비 포트와 독립 artifact, 직접 readiness 후 Nginx upstream 전환. 신규 버전을 외부 요청 없이 점검 가능 | 전환·롤백 대기 중 **+W**(예시 0.3–0.8 GiB), 구 버전 종료 후 단일 웹으로 복귀. 복잡도 중상 | 전환 전 실패면 기존 서비스가 계속 동작. 전환 후 구 포트가 건강하면 upstream을 되돌려 복구하고, 새 worker drain까지 양쪽을 유지. 단일 호스트·DB 위험 공유 |
| **C. 단일 fork 공백 최소화** | 서버 밖 빌드와 완성본 사전 배치, 이전 릴리스 보존, 대상 앱만 재시작. 대기 시간을 빌드와 분리 | 동시 웹 **+0W**. 복잡도 낮음 | Node의 stop→listen 공백이 남는다. 실패하면 이전 artifact의 fork 재기동이 필요해 두 번째 공백이 생길 수 있음 |

A의 `wait_ready`를 쓰려면 앱이 준비 후 `process.send('ready')`를 내보내야 한다. `listen_timeout`·`kill_timeout`을 시작·drain 실측에 맞춰야 하며, 현행 코드에 신호 없이 해당 옵션만 켜는 방식은 적합하지 않다. B는 PM2 ready 신호를 추가하더라도 독립적인 직접 HTTP 검증을 전환 기준으로 삼을 수 있다. Nginx의 정상 reload는 새 설정의 worker를 시작하고 이전 worker를 점진적으로 내리므로, 이전 설정으로 진행 중인 연결이 사라질 때까지 구 upstream을 열어 둔다. [PM2 cluster와 fallback](https://pm2.keymetrics.io/docs/usage/cluster-mode/) · [PM2 readiness 및 종료](https://pm2.keymetrics.io/docs/usage/signals-clean-restart/) · [Nginx 설정 재적용 동작](https://nginx.org/en/docs/control.html)

## 4. 자원·파일·상태 위험

- **4GB, 무스왑** — 크롤러·Chromium 자식, Nginx, OS, 웹 PSS와 메모리 압력을 같이 본다. 크롤러 휴지기 평균 대신 평상시·작업 피크·새 웹 cold start/워밍업·전환 직후의 최악 중첩을 본다. `MemAvailable`의 최저치, 프로세스 트리 PSS, cgroup 메모리와 OOM 이벤트, PSI 및 CPU/I/O 대기를 이력으로 확인한다. CPU 코어 수와 실제 PSS는 이번에 미확인이다. 1차 판단식은 **기존 웹·크롤러 동작 중 최소 MemAvailable − 새 웹의 증가 피크 − 기타 증가분 ≥ 운영 여유 예산**이다. 여유 예산 0.8 GiB의 예에서 새 웹 피크가 0.7 GiB라면 기타 증가분을 빼기 전에도 최소 1.5 GiB가 필요하다. 이 값은 시작 검토의 예시이며 운영 기준은 측정으로 정한다.
- **빌드와 staging 디스크** — 운영 활성 디렉터리에서 `npm ci`, `next build`, XML 후처리를 실행하면 RAM뿐 아니라 디스크와 I/O를 같이 쓴다. 호환되는 Linux·아키텍처와 운영 Node 버전에서 lockfile로 빌드한 뒤, 완성한 artifact를 전송한다. native 모듈·파일 권한, 실제 배포 전용 환경값, 빌드 시 데이터 의존을 격리 환경에서 확인한다. 매니페스트에 Git SHA, lockfile, `.next/BUILD_ID`, 빌드·자산 해시를 포함하고 코드·`.next`·`public`·런타임 의존성을 한 릴리스로 유지한다. 현재 `web.js`는 custom server이므로 Next standalone 산출물을 그대로 바꿔 끼우는 전제는 두지 않는다. [Next.js custom server와 standalone 제약](https://nextjs.org/docs/pages/guides/custom-server)
- **릴리스 고정과 버전 혼재** — 각 PM2 웹 인스턴스의 script와 CWD를 버전별 실제 경로로 고정한다. 실행 중인 디렉터리 위에 rsync하거나 두 릴리스의 `.next`를 공유하면 안 된다. 콘텐츠도 `process.cwd()`를 기준으로 읽는 코드가 있다. 새 upstream 전환 직후에도 기존 탭·CDN HTML은 예전 빌드의 `/_next/static/*`와 `/_next/data/<BUILD_ID>/*`를 요청할 수 있다. 버전별 immutable chunk를 보존하고 파일 경로 충돌은 바이트가 동일한 경우만 공유한다. 이전 build ID의 데이터 요청을 구 버전으로 보내는 보존 구간 또는 Pages Router에서 검증한 새로고침 경로가 필요하다. `NEXT_DEPLOYMENT_ID`를 릴리스마다 고정하는 방안은 보조 수단이다. 현재 설치 코드에 해당 환경값 처리 경로는 있지만 CDN·Express 조합에서 구버전 정적 자산과 페이지 데이터가 실제로 호환되는지 시험해야 한다. [Next.js Pages Router self-hosting](https://nextjs.org/docs/pages/guides/self-hosting) · [deploymentId](https://nextjs.org/docs/pages/api-reference/config/next-config-js/deploymentId)
- **DB 풀·세션·스케줄러** — `lib/db.js`의 풀 한도 기본값은 웹 프로세스당 10개라 두 웹에서 설정 기본 상한 합계가 20개다. 풀은 필요 시 사용되며 실제 연결은 크롤러·다른 접속원까지 포함해 DB 여유와 대기 시간을 확인한다. 웹 메모리 캐시와 Next 파일 캐시는 복수 인스턴스에서 분리되므로 동일 경로의 데이터 허용 신선도를 검증한다. 웹 진입점에 세션 미들웨어나 스케줄러 시작 호출은 찾지 못했고 주요 계산 저장은 브라우저 저장소를 사용한다. 이 표본을 근거로 모든 상태·쿠키 호환성을 보장할 수는 없다. 스케줄러는 별도 크롤러 entry point에서 호출되므로 새 웹 배포는 **웹만** 시작하고 크롤러 인스턴스를 복제하지 않는다. 댓글·좋아요·조회수 API는 쓰기를 하므로 5xx를 숨기려고 비멱등 요청을 자동 재시도하지 않는다. 향후 DB 변경이 동반된다면 두 버전에 호환되는 변경과 앱 롤백 간 경계를 먼저 정의한다. [DB 풀](../../lib/db.js) · [크롤러 시작](../../server/crawler/runner.js) · [Nginx upstream 재시도 조건](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_next_upstream)

## 5. 추천 방식의 적용 조건과 최소 변경 범위

B의 선택 이유는 **준비 실패를 트래픽에서 격리**하고, 기존의 검증된 단일 fork를 계속 실행한 채 upstream을 되돌릴 수 있기 때문이다. A의 2-worker 구성처럼 영구적으로 웹을 하나 더 운영하는 전제가 적고, C에 남는 단일 upstream 공백을 제거할 수 있다. 앞 단계의 메모리 예산 또는 자산·데이터 호환성 검사가 실패하면 운영 전환은 보류한다.

향후 별도 승인 시의 최소 변경 후보는 다음과 같다.

| 위치 | 필요한 변경 후보 |
| --- | --- |
| 운영 Nginx vhost의 **작은 upstream include** 및 필요한 자산 라우트 | 하나의 활성 포트로 보내는 검토 가능한 설정. 기존 호스트·헤더·TLS·SEO 리디렉션 보존. 구 build ID·chunk의 보존 경로는 필요 범위만 추가 |
| **웹 전용 PM2 실행 정의 또는 릴리스 명령** | 예를 들어 `finmap-blue`·`finmap-green`의 명시적 포트와 물리 릴리스 경로. 현행 `finmap`을 처음에는 Blue로 그대로 보존할 수 있다. 크롤러 선언과 시작 명령을 별도로 유지 |
| `web.js`의 **graceful shutdown** | SIGINT/SIGTERM에서 새 연결을 받지 않고 진행 중인 HTTP를 유한 시간 drain한 후 소유한 DB 풀을 닫는다. 기존 `/healthz` 호환성을 유지한다. 필요 시 릴리스 확인 정보를 노출하는 readiness를 내부에서만 사용한다. 예비 포트가 지금처럼 `0.0.0.0`으로 열리지 않도록 앞단 방화벽 또는 선택적 loopback bind를 검증 |
| **릴리스 절차** | 완성본 준비, 실행 상호 배제, 트래픽 전환·복귀 및 구 파일 보존 시간을 하나의 운영 절차로 기록. 새 스크립트는 절차 자체가 먼저 검증된 뒤 도입 |

운영에서 사용할 두 번째 포트·실제 Nginx include 경로·drain 시간은 아직 정하지 않았다. 기존 `8002`와 별도로 비어 있는 로컬 포트를 확인하고, 일반 외부 요청이 예비 포트를 직접 접근할 수 없도록 한다. 오래 남은 요청을 강제 종료하는 경계는 실제 API 정상 처리 시간보다 충분히 길게 잡고, PM2의 kill 한도는 앱의 drain 상한보다 늦게 두는 방안을 검증한다. drain 중 DB를 먼저 닫아 정상 요청을 5xx로 바꾸지 않는다.

## 6. 테스트, 전환, 롤백 기준

아래는 **향후 승인된 적용과 검증 절차**다.

1. **격리된 환경에서** 같은 artifact로 시작·종료·롤백을 연습한다. Next 준비 실패, health 실패, 자산 누락, Nginx 설정 검증 실패를 각각 넣어 기존 upstream이 유지되는지 확인한다. 오래 진행 중인 읽기 요청을 둔 채 정상 drain과 종료 시한을 확인한다. 기존 탭에서 만든 구 build ID 요청, KO/EN 이동·canonical·hreflang, HTML과 해당 JS/CSS, robots·sitemap XML, 읽기 전용 시장 API를 검사한다.
2. **전환 전** 활성 웹과 크롤러는 계속 실행하고 새 물리 경로의 앱만 예비 포트에서 준비한다. 릴리스 식별자, `/healthz`, 대표 HTML·읽기 API, 해당 빌드 자산을 loopback에서 확인한다. 자산은 현재 HTML뿐 아니라 이전 HTML의 참조도 검사한다. 추가 메모리·DB·CPU 조건과 기존 웹 상태를 다시 확인한다. 조건이 실패하면 대상을 전환하지 않는다.
3. **전환과 drain** — Nginx 설정 검사 성공을 확인하고 활성 upstream을 예비 포트로 변경한 후 정상 reload가 이뤄졌는지 확인한다. 공개 HTTPS와 내부 Nginx에서 새 릴리스가 실제 응답하는지 검증한다. 구 worker·keepalive 요청이 끝날 때까지 구 upstream을 열어 두고, 이후 정한 롤백 관찰 구간만 구 앱을 보존한다. 구 앱 종료 후에도 약속한 기간 동안 구 정적 자산을 제공한다. 릴리스 교체 시 로그·보존을 위해 5xx를 오류 페이지 200으로 감추지 않는다.
4. **롤백** — 전환 이전에는 새 릴리스만 격리하고 활성 경로를 유지한다. 전환 이후 502·자산 오류·상태 비호환·자원 압박이 발생하면 이전 웹이 건강한지 확인하고 Nginx include를 기존 포트로 복원한다. 설정 검사 후 정상 reload를 거쳐 기존 버전 공개 응답과 정적 자산을 확인한다. 새 upstream도 drain 이후 정리한다. 이전 프로세스가 이미 종료됐으면 보존 artifact로 먼저 기동·검증하고 복원한다. 이 경우 빠른 전환의 이점은 줄어든다. 이 복구는 두 버전의 DB 호환을 전제로 한다.

**배포에서 502가 발생하지 않았다고 기록할 통과 기준**

- 관찰 창은 예비 웹 기동 직전부터 Nginx 전환, 구 worker drain 및 구 웹 종료 후의 안정화 구간까지다. 실패 시 복귀까지 같은 창으로 이어 기록한다. UTC로 기록한 시작·전환·종료 시각 및 릴리스 ID가 있어야 한다.
- 기존 Cloudflare/Nginx 관측 경로에서 **edge 및 원본의 HTTP 502가 각각 0건**, Nginx의 **upstream 연결 거절이 0건**이다. Nginx에는 최종 응답과 upstream 상태를 함께 확인하고, 재시도에 가려진 실패가 있는지도 본다. 500/503/504, 리디렉션 변화, cold start 지연, 자산 404·문서의 chunk 로드 실패를 별도 통과 조건으로 기록한다.
- 소수의 승인된 순차 읽기 확인을 통해 공개·내부 경로의 대표 HTML과 XML, 정적 자산, 읽기 API에서 예상 응답을 확인한다. CDN 캐시 HIT만으로 원본 통과를 판단하지 않는다. 이전 탭의 자산 요청과 롤백 절차도 격리 환경에서 검증한다.
- 각 로그가 해당 창을 완전히 포함하고 실제로 요청이 있었는지 확인한다. 모니터링 표본만 성공했거나 원본·edge 자료 중 일부가 빠져 있으면 **관측 표본 내 502 미검출**로 기록하며 전체 0건으로 판정하지 않는다.

이번 작업은 Git·소스·기존 보고서 열람과 공식 문서 확인으로 한정했다. 운영 설정·포트·프로세스·배포·서비스 트래픽은 변경하지 않았고 부하 테스트도 수행하지 않았다.
