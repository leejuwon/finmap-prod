# 기존 SEO 작업과 변경 타임라인

기준일: 2026-11-04 KST · 읽기 전용 감사 · HEAD `253d3f1`

## 증거 우선순위

현재 라이브 응답/현재 소스, 최종 검증 보고서, 구현 보고서, 초기 진단 순서로 **각 문서의 대상과 시점을 구분**한다. Git 커밋 시각은 배포 시각이 아니다. 커밋명에 네이버 노출 수정이라고 적혀 있어도 검색 성과 개선을 증명하지 않는다.

이번 작업 전 `git status --porcelain=v1`은 비어 있었다. 기존 미커밋 변경은 발견되지 않았다. 아래 커밋 시간은 `--date=iso-strict`의 +09:00 기준이다.

## Git·작업 이력

| 시각 / 커밋 | 확인된 변경 | 해석·보호 사항 |
|---|---|---|
| 5/18 `3d5ce58` | `proxy.js` 최근 변경 이력. URL 정규화·추적 query 제거·API noindex 정책 | 9월 하락 시점의 새 회귀로 연결할 근거 없음 |
| 6월 기존 보고서 | noindex/중복 URL·채널 분리·GA4 네이버 하락 점검 | 과거 감사이며 11월 현재 성과를 대신하지 않음 |
| 7/30 `2a33211` | AdSense bootstrap을 React hydration 뒤로 이동 | 기존 hydration 개선 이력. 현재 하락 원인으로 재확정하지 않음 |
| 8/14 14:45 `9528435` | GSC 제외 URL 감사, 언어/slug legacy 301 추가, 검색 분석 CLI·설정·fixture 추가 | 아파트 noindex를 정상 정책으로 분류. API 실제 연결 완료와 구분 |
| 8/14 15:33 `46a92ae` | 성능 관련 변경 | 현재 CWV 결과·적용 배포 시각은 별도 확인 필요 |
| 9/3 15:54 `d8037a4` | Compound/CAGR/DCA 3개 페이지 보강, 총 7파일 | DSR/Mortgage/Home-buying 수정 없음. 과거 명칭 P0는 당시 작업명이며 이번 우선순위와 다름 |
| 9/3 21:49 `ed06d22` | Compound 페이지와 관련 포스트 7개 등 총 15파일 | 관련 내부링크/설명 보강. 현재 복리 정상 응답 확인 |
| 9/15 12:08 `4e9f987` | DSR/Home-buying metadata·공유 컴포넌트 variant·CTA 분리, KO 글 3개 연결 조정 | 과거 발견된 의도 중복을 이미 개선. 재구현 후보로 등록하지 않음 |
| 9/15 16:38 `6e73e1d` | Compound 입력/요약, 부동산 landing/대시보드·관련 컴포넌트 보강, 총 26파일 | 소스 PASS와 실제 순위 개선은 별개 |
| 9/16 01:41 `4012d8f` | Goal/FIRE 문구·폼 배치 개선, 총 7파일 | Goal 목표 역산, FIRE 은퇴 생활비 의도 분리. FIRE 수식·URL 유지 |
| 9/17 14:57 `ce2d81b` | 전체 146파일, KO 포스트 관련 77파일, sitemap·Step A~G·Monitoring Map 반영 | 기존 79→80 KO 글. `dca-guide` 신규. canonical/slug 대규모 교체 아님 |
| 10/29 21:48 `238d3ec` | 재테크 신규 5개 언어 파일, 렌더러의 실제 번역 존재 조건과 도구 배지 추가, 총 35파일 | KO3/EN2. 번역 없는 주택가격 글에 가짜 EN hreflang 방지 |
| 10/29 22:55 `50cbba8` | 경제정보 신규 6개 언어 파일, `lib/posts.js`·`ToolBacklinkKit`의 빈 tool 배열 처리, 총 49파일 | KO3/EN3. `tool: []`는 자동 도구 CTA 억제. 버그로 재분류 금지 |
| 10/30 00:14 `253d3f1` | 투자정보 신규 5개 언어 파일·이미지·sitemap·검증, 총 49파일 | KO3/EN2. ETF 세금 비교글은 KO 전용 |
| 11/4 이번 감사 | 공개 GET·소스/성과 자료 검사 및 신규 보고서 8개 | 운영 수정·배포·색인 요청 없음 |

`ce2d81b..HEAD`에서 계산기 페이지/수식의 추가 변경은 확인되지 않았다. 최근 변경은 신규 콘텐츠와 공유 포스트의 hreflang/CTA 처리에 집중된다. 10월 말의 변경은 9월 초 하락의 시간적 원인이 될 수 없다.

## 9/15 진단에서 9/17 최종 판정까지

| 주제 | 이전 기록 | 적용 후 최종 상태 | 이번 감사 처리 |
|---|---|---|---|
| DSR/Home-buying | 9/15 초기 감사에서 제목·결과/CTA 의도 중복 지적 | 9/15 P1 `PASS_WITH_CONTROLLED_INTENT_SEPARATION` | 현재 DSR title은 대출 한도, Home-buying은 현금/구매 예산. 공유 컴포넌트 자체를 중복 오류로 판단하지 않음 |
| Query Ownership | 9/16 초기 intent/ownership map | 9/17 CLEAR79 / REVIEW1 / CONFLICT0 | 최종 지위 보존. 최신 query→URL 성과는 별도 필요 |
| Cannibalization | 초기 Step3 및 BatchF 실행기에 TRUE_CANNIBALIZATION 잔존 | 최종 Step7 TRUE0 / WEAK1 | historical override가 낡았다고 기록된 초기 결과를 현재 진단으로 재사용하지 않음 |
| 1억원 cluster | 두 월 투자금 글의 generic 앵커 경쟁 | owner=`how-much-monthly-invest-for-100m`, supporting=`how-much-per-month-for-100m`, table parent=`monthly-investment-for-100m-table` | supporting 제목 변경은 미실행 선택지. 자동 제목 변경·merge 금지 |
| hreflang | 8개 KO 전용 후보에 없는 EN 대응 | BatchG 8개 정리, broken0 / reciprocal0 / canonical mismatch0 | 정상 단일 언어 페이지 보존 |
| Article JSON-LD | KO manual Article 후보62 | KO62 정리, 충돌/중복/parse error0 | 이번 EN 잔존 사례는 별도 범위. KO PASS 번복 아님 |
| DCA hub | 전용 hub 부재 | 신규80번째 KO글, hub↔spoke 각각9/9 | 정상 내부링크 구조 보존 |
| HOUSEHOLD hub | 전용 허브 제안 | deferred, non-blocking | 필수 기술 수정으로 승격하지 않음 |
| Monitoring Map | 대표 query80, 중요도 HIGH33/MEDIUM23/LOW24 | 구조적 기준선 준비 | 실제 rank/impression/click/CTR는 모두 외부 기준선 필요 표시 |

최종 근거: [9/17 전체 검증](../naver-ko-full-site-final-validation-2026-09-17.md), [BatchG](../naver-ko-technical-seo-batch-g-2026-09-17.md), [BatchF](../naver-ko-100m-cannibalization-batch-f-2026-09-17.md), [DSR 의도 분리](../naver-dsr-homebuying-intent-separation-p1-2026-09-15.md).

Monitoring 자료: `naver-ko-final-monitoring-baseline-2026-09-17.{csv,json}`, `naver-ko-representative-query-monitoring-2026-09-17.csv`, `naver-ko-query-ownership-matrix-2026-09-16.csv`, `naver-ko-step1-vs-step7-comparison-2026-09-17.csv`를 확인했다. **MANUAL_OR_EXTERNAL_BASELINE_REQUIRED는 실적 0이 아니다.**

## 10월 말 신규 포스트

아래 경로의 KO는 `/posts/{category}/{slug}`, EN은 `/en/posts/{category}/{slug}`다. 모든 16개 실제 URL의 라이브 200·self canonical·H1 1개·사이트맵 포함을 확인했다.

| category / slug | KO | EN | 의도와 기존 글의 경계 |
|---|---|---|---|
| personalFinance/four-account-salary-automation | 있음 | 있음 | 급여·결제일 자동 분배. 기존 재무 입문/우선순위 글과 구분 |
| personalFinance/compound-vs-dca-calculator-guide | 있음 | 있음 | 질문별 도구 선택. 기존 복리 도구 사용법·DCA 개념 hub와 구분 |
| personalFinance/home-price-by-monthly-mortgage-payment | 있음 | 없음 | 실수령액·생활비 → 감당 월상환액 역산. 규제 한도·초기 비용 글과 구분 |
| economicInfo/inflation-down-prices-still-high | 있음 | 있음 | 물가상승률 둔화 vs 물가 수준/생활비 |
| economicInfo/usdkrw-100won-rise-household-cost | 있음 | 있음 | 환율의 생활비 영향. 환율 개념/코스피 영향과 구분 |
| economicInfo/low-unemployment-hard-to-find-job | 있음 | 있음 | 고용지표와 구직 경험의 차이 |
| investingInfo/etf-real-cost-tracking-error-premium | 있음 | 있음 | 주문 전 실질비용·가격 비교. 과거 보유 CAGR 평가와 구분 |
| investingInfo/monthly-dividend-etf-total-return-trap | 있음 | 있음 | 분배금 vs 총수익. 생활비/은퇴자산 계산과 구분 |
| investingInfo/korea-listed-vs-us-listed-etf-tax-cost | 있음 | 없음 | 상장시장·계좌별 비용·세금 비교 |

현재 파일 재고는 **KO89 / EN78 =167개**다. 9월 KO80에서 신규9개가 추가됐다. 같은 언어의 title·description 중복 0, 필수 title/description/datePublished/dateModified 누락 0을 확인했다. 파일 수는 페이지 전부의 색인 수가 아니다.

신규 글의 차별화는 소스와 10월 검증 보고서의 설명에 근거한다. 검색 결과에서 의도 분리가 실제 작동하는지, 기존 owner의 노출을 잠식하는지는 최신 검색어/URL 자료가 없어 미확인이다.

## 기존 검증 도구와 실행 여부

| 도구 | 확인 용도 | Phase 1 실행 |
|---|---|---|
| `audit_naver_drop_core_urls.js`, `audit_naver_indexability.js` | 과거 라이브/색인 점검 흐름 | 소스·기존 결과 확인. 독립 GET으로 현재 점검 |
| `verify_naver_calculator_recovery_p0.js`, `verify_naver_calculator_seo.js` | 계산기 기존 기준 | 소스/기존 보고서 확인. 기존 산출물 덮어쓰는 실행은 안 함 |
| `verify_naver_dsr_homebuying_intent_separation.js` | 의도 분리 및 Mortgage 통제 | 구현/보고서와 현재 라이브 비교 |
| `verify_naver_ko_full_site_final_step7.js`, BatchA~G 도구 | 최종 판정·구조 확인 | 기존 출력 유지. 새 실행으로 역사 재작성하지 않음 |
| `audit_gsc_page_indexing.js` | 8월 xlsx 제외 URL 정책 분류 | raw 6개 xlsx 존재와 inventory884행 확인. 기존 출력 유지 |
| `verify_sitemap_clean.js`, `verify_seo_channel_split.js` | sitemap·언어 회귀 | 보고서 재기록 부작용 때문에 미실행. 새 읽기 전용 검사로 대체 |
| `validate-jsonld.js` | JSON 파싱/FAQ 기본 구조 | 코드가 읽기만 함을 확인 후 실행, PASS |
| `search-analytics/run.js` | API 수집·fixture·보고서 | 설정/인증 유무를 직접 읽음. CLI는 기존 보고서 기록 경로가 있어 미실행 |

`npm run build`와 postbuild는 `.next`·public sitemap을 재생성하므로 실행하지 않았다. 기존 빌드 HTML은 과거 산출물로 읽었고 라이브 결과와 구분했다.
