# 문맥 링크 검증 결과

작성일: 2026-11-05 KST · [기계 검증 결과](evidence/verification.json)

| 항목 | 결과 | 근거·한계 |
|---|---|---|
| Markdown·frontmatter 파싱 | PASS | 실제 gray-matter 및 포스트 로더 사용 |
| 일반 HTML anchor | PASS | 실제 `getPostBySlugStrict('ko', ...)` → marked → 기존 내부 URL 정규화 결과 |
| 새 목적지 링크 | PASS | href 정확히 1개, 일반 문단의 a 태그, nofollow 미추가 |
| 기존 링크 보존 | PASS | 기존 6개 href와 앵커 문자열·순서를 그대로 유지, 총 7개 |
| 로컬 내부 링크 목적지 | PASS | 본문 내부 링크 6개 모두 실제 KO 포스트 로더로 확인. [검사표](evidence/internal-link-local-check.csv) |
| 목적지 로컬 존재·언어 | PASS | KO 원문·실제 slug 확인. EN 대응은 의도적으로 없음 |
| 현재 목적지 HTTP | PASS | 새 직접 GET 200·self-canonical. [배포 전 응답](evidence/live-before-deployment.json) |
| 현재 출발 HTTP | PASS | 직접 GET 200·self-canonical. 새 패치는 아직 미배포 |
| 보호 필드·기존 heading·JSON-LD | PASS: 소스 비교 | frontmatter 바이트·heading 목록·본문 스키마 원문 동일 |
| 자동 관련 글·도구 CTA | PASS: 입력·소스 비교 | metadata 및 관련 로직 파일 동일. 본문을 선택 입력으로 쓰지 않음 |
| 기존 JSON-LD 검증 | PASS | `node scripts/validate-jsonld.js` 성공 |
| Git diff 공백 검사 | PASS | `git diff --check` 성공 |
| 전체 Next build·hydration | NOT_RUN | npm postbuild가 public sitemap을 재생성하므로 실행하지 않음 |
| 기존 외부 링크 HTTP 전수 | NOT_RUN | 기존 href 보존을 확인했으며 이번에 외부 링크를 추가·수정하지 않음 |
| 새 링크의 운영 HTML 반영 | NOT_DEPLOYED | 배포하지 않았으므로 운영 출발 페이지에서 새 링크 수는 0 |
| 현재 색인·검색 성과 효과 | CHECK_REQUIRED / MISSING_DATA | 계정 결과나 배포 후 자료 없음 |

## 실제 렌더링

```html
<a href="/posts/personalFinance/home-price-by-monthly-mortgage-payment">생활비를 남기고 감당할 월 대출 상환액을 정하는 방법</a>
```

[실제 로더의 본문 HTML](evidence/source-after-content.html)에 존재한다. JavaScript 클릭 핸들러나 클라이언트 전용 링크가 아니다. 새 내부 경로는 현재 200으로 확인했으며 기존 anchor는 전후 동일하다. 전체 Next 페이지를 새로 빌드하거나 브라우저에서 조작한 결과를 PASS로 표시하지 않았다.

## 실행 명령

```text
node reports/seo-recovery-2026-11-04/phase3b-minimal-patch/evidence/check-live.js
node reports/seo-recovery-2026-11-04/phase3b-minimal-patch/evidence/verify-patch.js
node reports/seo-recovery-2026-11-04/phase3b-minimal-patch/evidence/verify-artifacts.js
node scripts/validate-jsonld.js
git diff --check
git diff -- content/posts/personalFinance/ko/four-account-salary-automation.md
```

기존 JSON-LD 검증기는 읽기 전용임을 확인한 뒤 실행했다. 새 일반 유닛 테스트나 의존성은 추가하지 않았다. 이번 검증 스크립트는 적용된 실제 diff·포스트 로더·보호 파일 해시를 대조한다. 재실행 시 HTTP 증거를 덮어쓰는 명령을 사용하지 말고 기존 증거를 검토한다.

웹 열람 도구는 목적지에서 cache miss를 반환해 HTTP 검증 근거로 쓰지 않았다. 직접 GET은 정상 완료했다. Node의 ESM 재해석 경고와 Git의 LF/CRLF 설정 경고는 실행 실패가 아니다. package.json·Git 설정을 바꾸지 않았고 삽입분 제거 후 원래 바이트가 보존됨을 확인했다.

보고서 검사 초기 stdin 명령은 코드블록 안의 diff 예시 URL을 로컬 파일 링크로 오인해 `BROKEN_REPORT_LINK`를 반환했다. 실제 내부 링크는 정상이며, 코드블록을 제외하도록 보고서 검사기를 수정해 완료했다. 최종 명령은 위 `verify-artifacts.js`이고 [최종 보고서·양식 검사](evidence/artifact-validation.json)는 PASS다.
