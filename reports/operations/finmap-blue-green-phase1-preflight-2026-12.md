# FinMap Blue-Green 배포 Phase 1 사전점검 및 Dry-Run

## 최종 판정

**`PHASE1_READY_FOR_STAGING`**. Windows 로컬 격리 환경에서 Node 테스트 7개가 통과했다. Green 사전 검증 실패 차단, Blue 요청 완료, 구버전 정적 파일과 페이지 데이터 유지, Green 장애 후 Blue 복귀를 검증했다. Chromium 검증에는 모의 HTML·JS·CSS·페이지 데이터가 사용됐다. 실제 Linux Next.js 릴리스 두 개, Nginx·PM2, Cloudflare를 통한 검증은 `NOT_TESTED`이며 자원 판정은 `RESOURCE_GATE_NOT_PASSED`다. 운영 전환은 별도 승인과 아래 필수 조건 충족 이후로 보류한다. [기존 타당성 분석](finmap-zero-downtime-deployment-feasibility-2026-12.md)

## 변경 파일 및 운영 영향

| 추가 파일 | 기능 |
| --- | --- |
| [preflight.js](../../ops/blue-green/preflight.js) | Linux 기반 읽기 전용 사전점검과 수동 확인 항목 출력 |
| [release.js](../../ops/blue-green/release.js) | 산출물 출처·빌드 ID·호환성·해시 기록 및 검증 |
| [ready.js](../../ops/blue-green/ready.js) | Green 원본의 HTML, 라우팅, SEO 응답, 정적 파일과 읽기 전용 시장 API 검증 |
| [compatibility.js](../../ops/blue-green/compatibility.js) | 구버전 정적 파일 SHA-256과 Pages Router JSON을 전환 전후로 검증 |
| [resource-gate.js](../../ops/blue-green/resource-gate.js) | 실측 증거의 누락 및 초기 자원 기준 미달 차단 |
| [dry-run.test.js](../../ops/blue-green/dry-run.test.js) | 임의 포트 모의 origin·프록시와 Chromium에서 전환·복구 검증 |
| [README.md](../../ops/blue-green/README.md) | 명령, 증거 형식, 스테이징 및 승인 후 운영 절차 |
| 이 보고서 | 구현·검증 결과와 운영 보류 조건 |

기존 웹·크롤러 프로세스, 운영 포트 8002, Nginx, Next 설정, 사이트 콘텐츠·SEO, DB와 기존 진단 자료를 보존했다. 테스트는 임의 루프백 포트와 임시 릴리스 디렉터리에서 수행했다. 운영 서버·공개 서비스 요청, 배포, 커밋, 푸시는 수행하지 않았다.

## 실제 시험 결과

Windows x64, Node v22.22.0, 설치된 Chrome을 사용했다. Chrome의 최초 샌드박스 실행은 시작 시간 초과로 끝났으며, 루프백 fixture와 임시 디렉터리만 사용하는 승인된 재실행에서 전체 7개가 통과했다. 브라우저 테스트는 외부 리소스 요청을 차단한다.

| 검증 | 결과 |
| --- | --- |
| Blue 정상 응답 후 Green 준비 실패 주입 | Green 전환 차단, Blue 유지 |
| Green 준비 통과 후 프록시 전환 | 전환 이후 새 요청은 Green. 전환 전 지연 요청은 Blue에서 완료 |
| 빌드 ID 불일치, CSS 누락, 운영 포트 입력 | 각각 차단. 필수 응답 실패 시 `NOT_READY` |
| 구버전 파일·데이터 및 Green 장애 | 구 JS/CSS 바이트 일치 및 구 BUILD_ID JSON 확인. 파일 미보존 및 구 서버 종료 후 데이터 유실 차단. 주입한 모의 502 후 Blue 복귀와 원본 준비 검사 통과 |
| Chromium의 전환 전 탭 및 모의 stale HTML | 이전 빌드 CSS/JS와 페이지 데이터, 페이지 이동, KO/EN 이동, 모의 계산 결과, 롤백 뒤 동작 확인 |
| 릴리스 무결성 | 파일 변조, Windows 출처, glibc 차이, 경로 중첩, 이름이 같은 서로 다른 정적 파일 모두 차단 |
| 사전점검 및 자원 정책 | fixture 설정에서 필요한 루프백 후보만 출력. 증거 누락과 메모리·inode 부족은 차단. 정책상 충분한 합성 입력만 통과 |

`node --check`는 신규 JavaScript 6개 모두 통과했다. `node ops/blue-green/preflight.js 18081`는 Windows에서 `MANUAL_VERIFICATION_REQUIRED`를, 증거 파일 없이 실행한 `node ops/blue-green/resource-gate.js`는 `RESOURCE_GATE_NOT_PASSED`와 종료 코드 1을 반환했다.

```powershell
$env:FINMAP_TEST_CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node --test ops/blue-green/dry-run.test.js
```

## 실제 Linux 릴리스 및 사전점검

- `web.js`는 자기 파일의 물리 디렉터리로 CWD를 변경한다. `next.prepare()` 뒤 포트를 열고 `/healthz`를 제공한다. 각 프로세스의 script와 CWD는 독립 릴리스에 고정한다. 현재 포트 바인딩 주소는 `0.0.0.0`으로 고정돼 있다. 스테이징은 격리 네트워크에서 실행하고, 향후 예비 포트의 외부 비노출을 기존 네트워크 정책으로 검증하거나 `server.listen`의 바인딩 수정 후보를 검토한다. [웹 엔트리](../../web.js)
- 각 릴리스는 Git SHA와 BUILD_ID, UTC 빌드 시각, lockfile 및 런타임 의존성, `.next` 서버·정적 산출물, `public`과 해당 시점 콘텐츠를 함께 보존한다. 동일 경로의 활성 파일 교체를 피하고, 이전 정상 릴리스와 필요한 구버전 파일을 롤백 및 캐시 유지 기간 동안 보존한다. manifest는 빌드 이력과 함께 관리한다. Linux OS·arch·Node 버전·ABI·glibc와 native 모듈 실제 로딩은 운영 동등 호스트에서 확인한다. [릴리스 검증기](../../ops/blue-green/release.js)
- `next build --webpack` 후 `postbuild`가 sitemap 산출물을 만든다. 홈·포스트 정적 생성은 해당 릴리스의 콘텐츠 파일을 읽으며, `NEXT_PUBLIC_GA_ID`처럼 브라우저 번들에서 사용하는 설정은 빌드 입력을 별도로 관리해야 한다. 부동산 Top100 DB 조회는 `getServerSideProps`에서 실행되며 시장 지표 화면은 로드 후 읽기 전용 dashboard API를 호출한다. 전체 빌드에 DB나 다른 환경변수가 필요한지는 `NOT_TESTED`다. 운영 DB 자격증명 없이 격리 Linux 빌드와 그 산출물의 부팅·런타임 smoke를 먼저 실행한다. [빌드 설정](../../package.json) · [홈](../../pages/index.js) · [앱 엔트리](../../pages/_app.js) · [시장 화면](../../pages/market/indices.js)
- Ubuntu에서 실제 Node/PM2, web CWD·script, 예비 포트 리스너, vhost 및 Nginx include, 메모리/PSI/cgroup, swap, 디스크/inode, 릴리스 경로와 로그 읽기 권한을 확인한다. include 파일 스캔으로 실행 중 활성 vhost를 확정하지 않는다. 실제 활성 upstream, 파일과 실행 설정의 일치, 빌드·배포 작업 출처, 배포 시간대의 Nginx·PM2 로그 및 Cloudflare 상태 필드 가용성은 `MANUAL_VERIFICATION_REQUIRED`다. 출력은 제한된 필드와 경로 중심이며 환경변수·로그 원문과 외부 주소를 싣지 않는다. [실행 및 점검 범위](../../ops/blue-green/README.md)

## 구버전 호환성 및 실제 스테이징 통과 조건

1. 새로운 HTML은 활성 BUILD_ID를 반환한다. 구 HTML이 참조한 `/_next/static/` JS/CSS는 별도 보존 영역에서 바이트까지 일치해야 한다. 같은 상대 경로에 다른 바이트가 발견되면 단일 정적 보존 경로 게시를 차단한다.
2. 이전 BUILD_ID의 `/_next/data/<BUILD_ID>/...`는 호환 기간 동안 해당 빌드를 이해하는 origin으로 라우팅한다. 구 프로세스를 내려도 정적 파일은 남길 수 있지만 페이지 데이터는 별도 검증이 필요하다. 구 프로세스를 보존할 수 없다면 실제 Next 브라우저에서 이전 페이지 접근·클라이언트 이동의 복구 경로를 검증한다. `deploymentId`는 보조 수단이며 설치된 버전과 Pages Router에서의 동작, 상태 손실, CDN 캐시를 검증한다. [Next.js Pages Router deploymentId](https://nextjs.org/docs/pages/api-reference/config/next-config-js/deploymentId)
3. 두 실제 빌드에서 Blue 탭을 열어 놓고 Green 전환 후 구 JS/CSS·페이지 JSON, hydration, 페이지 및 KO/EN 이동, 계산 결과를 확인한다. 구 HTML을 반환하는 스테이징 캐시, Green에서 Blue로의 롤백도 반복한다. 구버전 파일·데이터 404, HTML로 대체된 JSON, 콘솔 오류, 깨진 이동이나 계산 실패, 적용되지 않은 스타일이 하나라도 관측되면 운영 전환을 보류한다. 보호된 GSC·GA4·AdSense 동작은 별도 승인된 스테이징 smoke에서 확인한다. 이번 실제 검증 상태는 `NOT_TESTED`다. [브라우저·HTTP 검증 절차](../../ops/blue-green/README.md)

## 자원 조건 및 운영 전환 보류

4GB, 무스왑 호스트 한 번의 스냅샷으로 두 웹을 수용한다고 판단할 수 없다. 운영 동등 Linux에서 두 웹·크롤러·Chromium 작업 피크 및 전체 크롤러 주기를 포함해 최소 15분, Nginx 전환·복귀까지 측정한다. 웹·크롤러 트리별 PSS, 호스트 MemAvailable 및 cgroup 유효 여유, PSI, OOM, CPU와 지연을 수집한다. 호스트·cgroup의 최소 메모리 여유는 각각 768 MiB 또는 총 RAM 20% 중 큰 값, PSI full avg10은 1% 이하, OOM과 swap은 0이다. CPU 피크는 1분 평균 총 용량의 85% 이하로 시작해 실제 기준 지연과 함께 판단한다. 빌드는 origin 외부에서 수행하는 조건이다. [자원 기준](../../ops/blue-green/README.md)

DB 풀 기본 설정은 웹 프로세스당 10이며 두 웹은 최대 설정 합계가 20이 될 수 있다. 이는 측정 연결 수와 별개다. 크롤러와 다른 세션까지 포함해 전체 DB 최대의 15% 또는 연결 5개 중 큰 값을 여유로 확보하고 풀 timeout 0건을 확인한다. 디스크는 활성·롤백 릴리스를 보존한 상태에서 후보 한 개와 전송 임시 공간을 추가한 뒤, 명시한 여유(최소 512 MiB)와 inode 10,000개를 남긴다. 실제 Nginx reload·롤백의 Nginx 및 Cloudflare 로그와 upstream 거부·HTTP 5xx 0건도 자원 게이트 증거에 포함한다. 현재 이 실측 자료가 없어 **`RESOURCE_GATE_NOT_PASSED`**다. [DB 풀 설정](../../lib/db.js) · [자원 판정 도구](../../ops/blue-green/resource-gate.js)

## 향후 최소 변경 후보 및 롤백

- 운영 승인 전제는 Linux 읽기 사전점검, 독립 릴리스 무결성, Green 원본 준비, 두 실제 빌드 브라우저·캐시 호환, 자원·로그 게이트, 스테이징 Nginx 전환·드레인·복귀의 통과다. 최소 변경 후보는 승인된 Nginx upstream include와 구 JS/CSS·BUILD_ID 데이터 경로, 신규 웹 전용 PM2 릴리스 정의다. `web.js`는 포트 노출 제어가 기존 환경에서 불가능하거나, 종료 시 드레인·DB 정리가 실제 시험에 실패하는 경우에 한해 바인딩 또는 signal 처리 후보로 검토한다. 크롤러 정의를 함께 적용하는 배포 명령은 피하고 세션 및 웹 프로세스의 쓰기 작업 중복 여부를 확인한다.
- 승인된 전환은 단일 잠금 아래 수행한다. 현재 include와 Blue 준비 상태를 확보하고, 후보 설정 문법 검사 후 동일 파일시스템에서 원자적으로 활성 설정을 반영한다. 최종 검사에 실패하면 이전 파일을 복구하고 그 자리에서 중단한다. 검사 성공 시 승인된 reload를 진행해 새 worker와 실제 요청의 릴리스 식별자를 확인한 뒤 Blue 요청을 드레인하고, 구 프로세스와 구 자산은 합의한 호환 기간에 보존한다. reload 중에는 기존 worker가 이미 수락한 요청을 마칠 수 있으므로 기존 origin을 즉시 내리지 않는다. [Nginx reload 동작](https://nginx.org/en/docs/control.html)
- 성공 판정에는 UTC 관찰 창 전체에서 Nginx 최종 및 upstream 상태와 Cloudflare edge/origin 상태를 대조할 수 있어야 한다. 정상 전환·복귀 시 502, 기타 5xx, upstream 연결 거부가 각각 0건이고, 직접 origin과 실제 공개 경로 모두 대표 응답과 릴리스 식별자가 정상이어야 한다. 로그가 누락되거나 edge 캐시 HIT만 관측되면 판단을 보류한다. 실패 시 잠금 안에서 Blue가 준비됐는지 확인하고 이전 include를 원자적으로 복원한 뒤 문법 검사 및 승인된 reload를 수행한다. Blue와 Green의 구/신 브라우저 자산·대표 URL, Nginx/Cloudflare 응답을 재검증한다. Blue가 이미 내려갔으면 보존한 릴리스를 예비 환경에서 준비 검증한 후 복귀 절차를 진행한다. [전환 및 복구 절차](../../ops/blue-green/README.md)
