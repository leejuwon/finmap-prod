# FinMap Blue-Green Phase 1

이 디렉터리는 읽기 전용 CLI와 격리된 테스트를 제공한다. 현재 정상 서비스 중인 웹, 크롤러 및 Nginx를 전환하는 실행 경로는 이 단계의 도구에 없다.

## Windows 로컬 테스트

Node 22와 저장소에 설치된 기존 Cheerio·Puppeteer 의존성을 사용한다.

```powershell
node --test ops/blue-green/dry-run.test.js
$env:FINMAP_TEST_CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node --test ops/blue-green/dry-run.test.js
```

브라우저 경로가 없으면 브라우저 케이스는 NOT_TESTED로 건너뛴다. 테스트 origin과 프록시는 임의의 로컬 루프백 포트를 사용한다. 임시 디렉터리와 프로세스는 테스트가 직접 생성한 것만 정리한다. Chromium의 테스트 페이지는 fixture 프록시 이외의 요청을 차단한다.

## Linux 스테이징용 읽기 도구

포트 18081·18080과 경로는 예시다. 18081에는 실제 스테이징 Green이 직접 바인딩하고, 18080은 별도 스테이징 프록시의 포트로 대체한다. 보호하는 운영 포트 8002는 HTTP 검증기가 받아들이지 않는다. 터널이나 외부 origin URL 대신 대상 스테이징 호스트의 루프백에서 실행한다.

현재 custom server는 `0.0.0.0`에 바인딩한다. 두 릴리스는 외부에서 접근할 수 없는 격리 스테이징 네트워크에서만 준비한다. 향후 운영 적용 전에는 기존 네트워크 정책으로 예비 포트의 외부 비노출을 검증하거나 바인딩 변경을 별도 검토한다.

```bash
node ops/blue-green/preflight.js 18081 /srv/finmap/releases /etc/nginx/nginx.conf
node ops/blue-green/release.js verify /srv/finmap/releases/green /srv/finmap/releases/blue
node ops/blue-green/ready.js 18081 /srv/finmap/releases/green/.next/BUILD_ID
node ops/blue-green/resource-gate.js /path/to/measured-evidence.json
```

- **preflight**는 Linux의 프로세스·TCP listen 정보, Nginx 파일의 include 및 loopback 후보, 가용 메모리·PSI·swap, 디스크·inode, 릴리스 구조, 로그 파일 읽기 가능성을 확인한다. PM2 CLI나 Nginx 설정 검사 명령을 실행하지 않는다. PM2 프로세스의 명령행 또는 정확히 지정된 스크립트 경로 필드만 보고하고 환경 원문·Nginx 설정 원문·외부 IP·로그 본문은 출력하지 않는다. 필요하면 네 번째 인자로 PM2 홈 경로를 지정한다. 활성 vhost와 실행 설정, 로그의 실제 기간·필드, 빌드·배포 경로는 담당자가 따로 확인한다. 예비 포트의 listener 부재는 같은 네임스페이스의 관측이며 포트를 예약해 주지는 않는다.
- **release**는 후보와 활성 디렉터리의 중첩, BUILD_ID, 필수 런타임 파일, Next 서버·정적 자산과 콘텐츠의 해시, 직접 런타임 의존성의 lockfile 버전, 구·신 자산 이름 충돌을 확인한다. Node·ABI·아키텍처·Linux/glibc 기준은 기록한 빌드 환경과 정확히 일치해야 한다. 이 검증은 실행 smoke, 외부 패키지 provenance 검증 및 서명된 artifact 전송을 대체하지 않는다.
- **ready**는 Green의 BUILD_ID가 표본 HTML에서 실제 반환되는지 확인하고, 헬스·홈·복리계산기·시장지수 KO/EN, canonical/hreflang, robots, XML 인덱스와 자식의 URL 포함 여부, 출처 내 JS/CSS, 읽기 전용 시장 API를 검사한다. 모든 요청은 127.0.0.1로 직접 GET하며 리디렉션을 따라가지 않는다. API는 데이터 행과 지표가 제공되어야 통과한다. 데이터 최신성, 광고·분석 이벤트, 계산식의 정답은 별도 검증 대상이다. 필수 항목 하나라도 실패하면 NOT_READY와 비정상 종료 코드를 반환한다.

### 릴리스 산출물

릴리스 디렉터리는 Git SHA 등 불변 ID로 구분한다. 앱은 web.js가 있는 물리 경로로 CWD를 변경하므로 각 웹 프로세스의 CWD·script를 해당 릴리스에 고정한다. 활성 디렉터리에서 파일을 교체하거나 서로 다른 릴리스의 .next, public, node_modules를 합치지 않는다. 공용이 필요한 구버전 정적 자산 보존 영역은 별도로 둔다.

운영과 호환되는 Linux 빌드 환경에서 지정 커밋과 lockfile로 의존성을 설치한 뒤 Next 빌드 및 sitemap postbuild를 완료한다. 빌드가 끝난 시각과 실제 커밋을 제공하여 release.json을 생성한다. 이 도구는 JSON을 표준 출력으로만 내보낸다. 승인된 외부 빌드 작업에서 검증된 stdout을 **후보 디렉터리의 새 파일**로 저장한다.

```bash
node ops/blue-green/release.js record "$CANDIDATE" "$COMMIT_SHA" "$BUILD_ENDED_UTC"
```

BUILD_ENDED_UTC는 밀리초를 포함한 UTC ISO 8601 형식이다. 파일에는 웹 엔트리·Next 설정, 사이트맵·robots·정적 자산, build ID·서버 manifest, 실제 콘텐츠와 필요한 런타임 의존성이 함께 있어야 한다. .next/cache는 릴리스 해시 범위에서 제외되는 가변 영역이다. Windows 빌드 디렉터리를 Linux 운영 artifact로 복사하지 않는다. Native 모듈 및 전이 의존성은 Linux에서 부팅·대표 요청으로 추가 확인한다. 사용자 인증 파일은 이 manifest나 artifact에 넣지 않는다.

Blue와 Green 외에 마지막 정상 롤백 artifact가 따로 있을 때의 비용도 산정한다. 구 웹 정리 후에도 이전 HTML이 제공될 수 있는 최대 기간과 캐시 경로를 확정한 뒤 오래된 자산을 제거한다. 정상 버전과 그 직전 버전은 최소 롤백 기간에 보존한다.

### 구 자산과 Pages Router 데이터 검증

별도 스테이징 프록시에서 전환 전 Blue의 실제 브라우저 Network 기록으로 KO/EN의 이전 BUILD_ID 페이지 데이터 경로를 저장한다. query를 빼고 동일 BUILD_ID의 실제 경로 두 개 이상을 JSON 배열에 넣는다. capture 결과는 스테이징 임시 폴더에 UTF-8로 저장한다.

```bash
node ops/blue-green/compatibility.js capture 18080 /srv/finmap/releases/blue/.next/BUILD_ID /tmp/observed-data-paths.json > /tmp/old-build-http-evidence.json
# 승인된 스테이징 전환 후. 새 HTML과 보존된 구 자산·구 BUILD_ID 데이터 경로를 검사
node ops/blue-green/compatibility.js verify 18080 /srv/finmap/releases/green/.next/BUILD_ID /tmp/old-build-http-evidence.json
# 롤백 검증은 기대 HTML의 BUILD_ID를 Blue로 바꿔 같은 방식으로 검사
```

정상 새 HTML에 새 BUILD_ID가 있어야 하고, 이전 HTML에 참조된 JS/CSS의 응답 바이트는 전환 전과 같아야 한다. 오래 열린 탭의 Pages Router JSON 경로도 유효한 페이지 데이터로 응답해야 한다. 릴리스 verifier의 자산 이름 충돌 검사는 같은 경로의 서로 다른 바이트가 보존 영역을 오염시키는 것을 차단할 검수 항목이다. 비활성 웹을 종료해도 정적 파일은 별도 보존할 수 있으나 이전 BUILD_ID 페이지 데이터는 그 자체로 남지 않는다.

스테이징에서 이전 build ID의 페이지 데이터 경로를 제한 기간 기존 웹으로 넘기거나, 실제 Next.js 브라우저에서 깨짐 없는 복구 경로를 따로 검증해야 한다. 전자의 경우 구 웹 종료는 CDN·오래 열린 탭과 관련한 보존 시간 또는 새로고침 처리 검증 이후다. deploymentId는 보조 수단이다. 기존 버전 HTML에 새 파일만 응답하는 구성, DATA JSON 대신 오류 HTML을 200으로 반환하는 구성, 캐시된 HTML만 성공하는 구성은 통과시키지 않는다.

실제 브라우저 검수는 **Blue 탭을 열고 전환 → 이전 JS/CSS·이전 JSON → 링크 탐색과 KO/EN 전환 → 계산 결과 → 구 HTML을 반환하는 캐시 케이스 → 롤백 후 동일 흐름**을 기록한다. 두 실제 Next 빌드, 운영과 같은 스테이징 Nginx 규칙, 엣지 캐시 구성에서 각각 증거를 남긴다. Phase 1 fixture는 이 흐름을 설명하는 브라우저용 모의 앱이다.

### 자원 증거 입력과 적용 조건

resource-gate는 아래 이름의 측정 증거를 검증한다. 도구가 서버 부하를 발생시키거나 값을 수집하지 않는다. 운영과 같은 자원 한도의 격리 Linux에서 두 웹, 크롤러·Chromium 실작업, 전환 및 rollback이 모두 겹치는 최소 15분과 크롤러 한 주기의 피크를 기록한다. 빌드와 압축 해제 오버랩은 별도로 산정하고 운영 호스트에서 빌드하지 않는다.

| JSON 경로 | 값과 초기 통과 기준 |
| --- | --- |
| source, matchesTargetCapacity, overlapStartedAtUtc, overlapEndedAtUtc, crawlerCycleCovered, chromiumIncluded, twoWebsMeasured, buildOutsideOrigin | source는 ISOLATED_LINUX_MEASUREMENT. 두 시각은 Z가 붙은 UTC이고 나머지 증거 필드는 true |
| memory | totalBytes, minimumAvailableBytes, minimumEffectiveCgroupHeadroomBytes, webBluePeakPssBytes, webGreenPeakPssBytes, crawlerTreePeakPssBytes, oomEvents, fullPsiPeakAvg10Percent, swapTotalBytes |
| 메모리 바닥 | MemAvailable과 유효 cgroup 여유 각각 총 RAM의 20% 또는 768 MiB 중 큰 값 이상. 제한이 모두 없음을 확인했다면 유효 헤드룸에 호스트 최저 MemAvailable을 사용한다. OOM과 swap은 0, memory PSI full avg10 최댓값은 1% 이하 |
| db | maxConnections, peakConnections, poolTimeouts. 두 웹과 크롤러 포함 피크 상한은 최대 연결에서 5개 또는 15% 중 큰 값을 뺀 값, 풀 시간초과 0 |
| disk | availableBytesBeforeStaging, availableInodesBeforeStaging, candidateBytes, candidateInodes, transferScratchBytes, transferScratchInodes, freeReserveBytes, activeAndRollbackAlreadyAccountedFor. 활성과 보존 릴리스를 이미 차감한 공간에서 후보+전송 임시 사용량+512 MiB 이상의 명시 여유. inode 여유 10,000 이상 |
| cpu | peakOneMinutePercentOfCapacity 85 이하, latencyWithinAgreedBaseline true. CPU 사용량은 대상 환경의 전체 CPU 용량을 분모로 계산 |
| 전환 관측 | realNginxReloadMeasured, reloadAndRollbackPassed, logCoverageVerified true. upstreamRefusals, http5xx 0 |

이 수치는 4GB·무스왑 전환의 보수적인 초기 통과 기준이다. 측정된 프로파일과 운영 기준을 검토한다. 호스트 한 번의 스냅샷, 가정한 수치, fixture 결과는 RESOURCE_GATE_NOT_PASSED 상태를 해제할 근거가 되지 않는다.

## 향후 승인된 운영 전환 절차

1. 배포 잠금과 운영 변경 승인을 먼저 확보한다. 전환 작업은 한 번에 하나만 허용하고 잠금은 헬스 확인부터 실패 복귀와 최종 기록까지 유지한다. 기존 활성 포트, 이전 설정·artifact, 파일 해시, 롤백 목적지를 먼저 기록한다.
2. 기존 upstream을 유지한 채 별도 물리 경로·예비 포트의 웹만 준비한다. 릴리스·readiness·브라우저/캐시·피크 자원 증거가 통과하지 않으면 활성 include는 유지한다.
3. 운영 승인 이후에만 활성 include와 같은 파일시스템 위에서 후보 파일을 만들고, staging에서 검증한 구조로 문법 검사한다. 배포 잠금 안에서 변경 전 내용을 별도 보존하고 검증된 후보를 원자적으로 게시한다. 실제 운영 구성의 최종 문법 검사에서 실패하면 기존 내용을 원자적으로 되돌리고 reload 없이 중단한다. 통과했을 때만 승인된 정상 reload를 수행하고 명령 성공, 새 worker, 내부 및 공개 응답의 새 릴리스 식별자를 확인한다.
4. 구 upstream과 이전 자산·페이지 데이터를 유지한 채 drain하고, UTC 관찰 창 전후의 Nginx 최종·upstream 상태와 Cloudflare edge·origin 상태를 확인한다. 실제 origin 요청과 해당 시각의 로그 범위가 입증된 창에서 502·기타 신규 5xx·연결 거부가 전부 0이어야 한다. 캐시 HIT만 있는 테스트나 로그 누락은 진행 근거로 부족하다.
5. 오류가 생기면 이전 웹이 살아 있고 준비되어 있는지 확인하고 이전 include를 원자적으로 복원한다. 검사 및 승인된 reload 후 이전 릴리스의 대표 HTTP와 구·신 자산 호환성을 확인한다. 이미 이전 웹이 내려갔다면 보존 artifact로 먼저 준비·검증하고 복귀한다. 배포 절차는 크롤러를 제어하지 않는다.

실제 vhost 경로, 권한, 최종 포트, 예상 drain 시간과 캐시 보존 기간은 스테이징에서 확정한다. [이전 타당성 분석](../../reports/operations/finmap-zero-downtime-deployment-feasibility-2026-12.md)
