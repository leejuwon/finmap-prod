# 배포 전후 색인·성과 기록 양식

작성일: 2026-11-05 KST · 현재 상태: NOT_DEPLOYED

## 실험 식별

| 항목 | 현재 기록 |
|---|---|
| 출발 URL | https://www.finmaphub.com/posts/personalFinance/four-account-salary-automation |
| 목적지 URL | https://www.finmaphub.com/posts/personalFinance/home-price-by-monthly-mortgage-payment |
| 기준 HEAD | 253d3f127c143af70f33821e501adeaef090bab1 |
| 패치 commit | 미생성 — 이번 단계에서 commit하지 않음 |
| 실제 배포 시각 KST | 미배포·null |
| 출발/목적지 현재 색인 | 둘 다 CHECK_REQUIRED |
| 실제 배포 직전 노출·클릭 | MISSING_DATA |
| 이후 재수집일 | 양 엔진·URL별 미확인 |

[실험·배포 JSON](data/deployment-record.json)은 patch 해시, 실제 배포일, 두 URL의 재수집일 및 D+7/14/28/42 기록을 위한 필드를 포함한다. Git 기준 HEAD나 패치 작성일을 실제 배포일로 대신 넣지 않았다.

## 기존 자료와 새 양식

- [Phase 3A 네이버 SERP 양식](../phase3a-diagnosis/data/manual-serp-observations.csv)은 그대로 유지한다. ltv계산기, ltv dsr 계산기, 복리 계산기, 적립식 복리계산기, 주담대 원리금 계산기, cagr 계산기의 현재 순위·대표 URL은 여전히 MISSING_DATA다.
- [기존 Google Inspection 양식](../phase3a-diagnosis/data/manual-url-inspection.csv)도 수정하지 않았다. 출발·목적지용으로 [같은 열 구조의 2행 양식](data/source-target-inspection.csv)을 별도 생성했다. 실제 계정 결과가 아니며 CHECK_REQUIRED다.
- [성과 관찰 CSV](data/performance-observation-form.csv)는 2개 URL×2개 엔진×배포 전/7/14/28/42일의 20행이다. 클릭·노출·CTR·기간·기기·국가·집계 단위·출처·재수집일을 기록한다. 빈 지표를 0으로 채우지 않았다. 네이버 평균순위는 NOT_PROVIDED_BY_SOURCE다.
- [과거 GSC 참고](data/historical-reference.csv)의 두 URL은 8~10월 Pages export에 행이 없다. 이는 NOT_IN_EXPORTED_ROWS이며 0노출이나 미색인 확정이 아니다. 과거 자료를 실제 배포 직전 성과로 간주하지 않는다.

현재 확인한 HTTP 200은 색인 결과가 아니다. 로컬 HTML에 링크가 생겼다는 사실도 Google 색인 성공이나 네이버 유입 개선의 증거가 아니다.

## 실제 배포 전 기록 순서

1. GSC의 정확한 속성·검색유형·필터와 네이버 기기 조건을 기록한다. 인증정보는 양식에 넣지 않는다.
2. 두 URL의 저장된 URL Inspection 판정·Google canonical·마지막 수집일을 확인한다. 색인 요청이나 사이트맵 제출은 하지 않는다.
3. 제공되는 범위의 최근 확정 28일 URL별 노출·클릭·CTR을 확보한다. 직전 28일과 비교할 수 있게 같은 조건을 유지한다. 네이버가 제공하지 않는 query×URL×date 값은 만들지 않는다.
4. 검토·별도 배포가 실제로 이루어졌을 때만 해당 commit과 운영 반영 시각 KST를 기록한다. 지금은 둘 다 미실행이다.
5. 이후 각 검색엔진의 출발 URL 재수집일을 우선 기록한다. 목적지도 별도로 추적한다. 배포일과 재수집일을 동일하게 가정하지 않는다.

외부 증거가 확보되지 않은 항목은 그대로 미확인으로 남기며, 이번 패치를 색인 개선 성공으로 판정하지 않는다.
