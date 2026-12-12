"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { aggregate } = require("./phase2-analysis");
const { dates, parseCsv, config } = require("./phase2-data");
const { ROOT, sha256, json } = require("./monthly-store");

const ENGINES = ["gsc", "bing", "naver"];
const DETAILS = ["pages", "queries", "countries", "devices", "page-query", "crawl"];
const RUN = `${config.sources.phase1}/phase2-analysis/runs/20261104T144807899Z-92a334`;
const BASELINES = {
  protectedUrls: `${RUN}/protected-url-registry-expanded.csv`,
  ownership: config.sources.ownership,
  naverDrop: `${config.sources.phase1}/phase3a-diagnosis/data/diagnosis-summary.json`,
  gscMonthly: `${RUN}/gsc-monthly.csv`,
};

function loadBaseline() {
  const inputs = Object.fromEntries(Object.entries(BASELINES).map(([key, file]) => [key, fs.readFileSync(path.join(ROOT, file))]));
  const protectedUrls = parseCsv(inputs.protectedUrls.toString("utf8")).records;
  const ownership = JSON.parse(inputs.ownership).rows;
  if (protectedUrls.length !== 42 || new Set(protectedUrls.map(row => row.page_path)).size !== 42 || ownership.length !== 80) {
    throw new Error("BASELINE_REGISTRY_COUNT_CHANGED");
  }
  const scan = JSON.parse(inputs.naverDrop).scans.find(row => row.metric === "impressions" && row.min_segment_days === 7 && !row.weekday_adjusted);
  if (scan?.best_one_break?.first_after_date !== "2026-09-05") throw new Error("NAVER_BASELINE_DATE_CHANGED");
  const gscMonthly = parseCsv(inputs.gscMonthly.toString("utf8")).records.map(row => ({
    month: row.month, start: row.start, end: row.end, clicks: Number(row.clicks), impressions: Number(row.impressions),
    ctr: Number(row.ctr), position: Number(row.position), propertyStatus: row.metadata_status,
  }));
  return {
    protectedUrls, ownership,
    historical: {
      sources: Object.fromEntries(Object.entries(BASELINES).map(([key, file]) => [key, { file, sha256: sha256(inputs[key]) }])),
      gscMonthly,
      naverDrop: { date: scan.best_one_break.first_after_date, metric: scan.metric, segments: scan.one_break_segments, method: scan.method },
    },
  };
}

function metrics(row) {
  return { clicks: row.clicks ?? null, impressions: row.impressions ?? null, position: row.position ?? null };
}

function reconcileDaily(snapshots, period) {
  const variants = new Map();
  for (const { rows, manifest } of snapshots) {
    for (const row of rows.daily || []) {
      if (!(row.date >= period.start && row.date <= period.end)) continue;
      if (!variants.has(row.date)) variants.set(row.date, new Map());
      const key = json(metrics(row));
      const choices = variants.get(row.date);
      if (!choices.has(key)) choices.set(key, { ...metrics(row), sourceIds: [] });
      const ids = choices.get(key).sourceIds;
      if (!ids.includes(manifest.id)) ids.push(manifest.id);
    }
  }
  const daily = [];
  const conflicts = [];
  const missingDates = [];
  for (const date of dates(period.start, period.end)) {
    const choices = [...(variants.get(date)?.values() || [])];
    if (choices.length > 1) conflicts.push({ date, choices });
    else if (choices.length === 1) daily.push({ date, ...choices[0] });
    else missingDates.push(date);
  }
  const knownClicks = daily.length && daily.every(row => row.clicks != null);
  const knownImpressions = daily.length && daily.every(row => row.impressions != null);
  const combined = aggregate(daily);
  const totals = {
    clicks: knownClicks ? combined.clicks : null,
    impressions: knownImpressions ? combined.impressions : null,
    ctr: knownClicks && knownImpressions ? combined.ctr : null,
    position: knownImpressions ? combined.position : null,
  };
  const complete = !missingDates.length && !conflicts.length && knownClicks && knownImpressions;
  const status = conflicts.length ? "CONFLICTING_DAILY_VALUES" : complete ? "FULL_MONTH_OBSERVED"
    : daily.length ? "PARTIAL_OBSERVED_DAYS" : "NO_DAILY_DATA";
  return { status, totals, daily, conflicts, missingDates, observedDays: daily.length, expectedDays: dates(period.start, period.end).length };
}

function detailFor(name, snapshots, period) {
  const candidates = snapshots.filter(snapshot => snapshot.manifest.datasets[name]);
  const details = candidates.map(({ manifest, rows }) => ({
    id: manifest.id, range: { start: manifest.scope.start, end: manifest.scope.end },
    ...manifest.datasets[name], rows: rows[name],
  }));
  const monthly = details.filter(item => !item.snapshotOnly && item.range.start === period.start && item.range.end === period.end);
  const unique = new Map();
  for (const item of monthly) {
    const keys = item.rows.map(row => json({
      ...metrics(row), ctr: row.ctr, reported_ctr: row.reported_ctr,
      date: row.date, page: row.page, query: row.query, country: row.country, device: row.device,
    })).sort();
    const key = json({ keys, aggregation: item.aggregation, coverage: item.coverage, finality: item.finality });
    if (!unique.has(key)) unique.set(key, item);
  }
  return {
    status: unique.size > 1 ? "CONFLICTING_MONTHLY_SNAPSHOTS" : unique.size === 1 ? monthly[0].status
      : details.length ? "SNAPSHOT_ONLY_OR_PERIOD_MISMATCH" : "NOT_AVAILABLE",
    monthlyRows: unique.size === 1 ? monthly[0].rows : [],
    evidence: details.map(item => ({ ...item, rows: monthly.includes(item) && unique.size === 1 ? undefined : item.rows })),
  };
}

function protectedObservations(registry, detail) {
  const byUrl = new Map(detail.monthlyRows.map(row => [row.page, row]));
  return registry.map(entry => {
    const row = byUrl.get(config.siteOrigin + entry.page_path);
    return {
      path: entry.page_path, protection: entry.protection, evidence: entry.evidence,
      status: row ? "OBSERVED" : detail.status === "OBSERVED" ? "NOT_IN_EXPORTED_ROWS" : detail.status,
      ...metrics(row || {}), ctr: row?.ctr ?? null,
    };
  });
}

function ownershipObservations(ownership, detail) {
  const observed = new Map();
  for (const row of detail.monthlyRows) {
    if (!observed.has(row.query)) observed.set(row.query, new Set());
    observed.get(row.query).add(row.page);
  }
  return ownership.map(row => {
    const pages = [...(observed.get(row.primaryQuery.normalize("NFC")) || [])].sort();
    const expected = config.siteOrigin + row.url;
    return {
      query: row.primaryQuery, expectedUrl: expected, baselineStatus: row.queryOwnershipStatus, observedUrls: pages,
      status: detail.status !== "OBSERVED" ? "QUERY_URL_JOINT_DATA_MISSING" : !pages.length ? "NOT_IN_EXPORTED_ROWS"
        : pages.length === 1 && pages[0] === expected ? "EXPECTED_OWNER_OBSERVED" : "OWNER_DIFFERENCE_REQUIRES_REVIEW",
    };
  });
}

function buildReport(period, bundles, { includeFixtures = false } = {}) {
  const baseline = loadBaseline();
  const sources = bundles.filter(({ manifest: { scope } }) => scope.start <= period.end && scope.end >= period.start
    && scope.purpose === "monthly" && (["LIVE_API", "USER_EXPORT"].includes(scope.source) || (includeFixtures && scope.source === "FIXTURE")));
  const engines = {};
  for (const engine of ENGINES) {
    const groups = new Map();
    const input = sources.filter(({ manifest }) => manifest.scope.engine === engine);
    for (const snapshot of input) {
      const { property, searchType, filters, source } = snapshot.manifest.scope;
      const key = json({ property, searchType, filters, source });
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(snapshot);
    }
    const scopes = [...groups.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([key, snapshots]) => {
      const details = Object.fromEntries(DETAILS.map(name => [name, detailFor(name, snapshots, period)]));
      return {
        ...JSON.parse(key), ...reconcileDaily(snapshots, period), details,
        sources: snapshots.map(({ manifest }) => ({
          id: manifest.id, collectedAt: manifest.collectedAt, start: manifest.scope.start, end: manifest.scope.end,
          validation: manifest.validation, daily: manifest.datasets.daily || null,
        })),
        protectedUrls: protectedObservations(baseline.protectedUrls, details.pages),
        queryOwnership: ownershipObservations(baseline.ownership, details["page-query"]),
      };
    });
    const empty = { status: "NOT_AVAILABLE", monthlyRows: [] };
    engines[engine] = {
      status: scopes.length ? "SEE_SCOPES" : "NO_MONTHLY_INPUT",
      scopes,
      ...(scopes.length ? {} : {
        protectedUrls: protectedObservations(baseline.protectedUrls, empty),
        queryOwnership: ownershipObservations(baseline.ownership, empty),
      }),
    };
  }
  return {
    mode: includeFixtures ? "FIXTURE_ALLOWED_PREVIEW" : "LOCAL_MONTHLY_REPORT",
    period, engines, historical: baseline.historical,
    tracking: { protectedUrls: baseline.protectedUrls.length, queryOwnership: baseline.ownership.length },
  };
}

function renderReport(report) {
  const lines = [
    `# FinMap 검색 성과 ${report.period.month}`, "",
    `${report.period.start} ~ ${report.period.end} · ${report.mode}`, "",
    "수치는 각 property와 필터의 관측일 기준입니다. 부분 범위와 충돌은 실측 월 전체와 구별됩니다. 세부 표와 출처는 report.json에 있습니다.", "",
    "| 엔진 | Property | 클릭 | 노출 | CTR | 평균 위치 | 관측일 | 상태 |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |",
  ];
  for (const [engine, result] of Object.entries(report.engines)) {
    if (!result.scopes.length) lines.push(`| ${engine} | — | — | — | — | — | — | ${result.status} |`);
    for (const scope of result.scopes) {
      const value = scope.totals;
      const property = scope.property.replace(/\|/g, "&#124;");
      lines.push(`| ${engine} | ${property} | ${value.clicks ?? "—"} | ${value.impressions ?? "—"} | ${value.ctr == null ? "—" : (100 * value.ctr).toFixed(2) + "%"} | ${value.position?.toFixed(2) ?? "—"} | ${scope.observedDays}/${scope.expectedDays} | ${scope.status} |`);
    }
  }
  lines.push("", `보호 URL ${report.tracking.protectedUrls}개와 Query Ownership ${report.tracking.queryOwnership}개를 기존 기준선에 연결했습니다.`,
    "별도 참조 기준선은 Naver 2026-09-05 노출 변화점과 GSC 2026년 8~10월 UI 관측입니다.", "");
  return lines.join("\n");
}

module.exports = { BASELINES, loadBaseline, reconcileDaily, buildReport, renderReport };
