"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
const path = require("node:path");
const data = require("./phase2-data");
const meta = { engine: "gsc", dataset: "pages", start: "2026-08-01", end: "2026-08-31", property: "sc-domain:finmaphub.com", filterScope: "none", finality: "final" };
const buf = s => Buffer.from(s, "utf8");
const metrics = rows => ({ clicks: rows.reduce((s, r) => s + r.clicks, 0), impressions: rows.reduce((s, r) => s + r.impressions, 0) });

test("CSV preserves commas, doubled quotes, quoted newlines, BOM and CRLF", () => {
  const p = data.parseCsv('\uFEFFQuery,Clicks\r\n"a,b\n""c""",0\r\n');
  assert.equal(p.records[0].Query, 'a,b\n"c"');
  assert.equal(p.records[0].Clicks, "0");
  assert.throws(() => data.parseCsv('a,b\n"broken'), /UNTERMINATED/);
});
test("missing metrics remain null while measured zero clicks is preserved", () => {
  const r = data.normalize(buf('Page,Clicks,Impressions,CTR,Position\nhttps://www.finmaphub.com/tools/compound-interest,0,12,0%,9\nhttps://www.finmaphub.com/tools/cagr-calculator,,12,,10\n'), meta).rows;
  assert.equal(r[0].metric_status, "OBSERVED_ZERO_CLICKS"); assert.equal(r[0].ctr, 0);
  assert.equal(r[1].clicks, null); assert.equal(r[1].ctr, null); assert.equal(r[1].metric_status, "MISSING_METRIC");
});
test("empty exported rows do not imply zero for all pages", () => {
  const r = data.normalize(buf("Page,Clicks,Impressions\n"), meta);
  assert.deepEqual(r.rows, []);
});
test("English Search Console Top pages and Top queries exports are accepted", () => {
  assert.equal(data.normalize(buf("Top pages,Clicks,Impressions\nhttps://www.finmaphub.com/,1,2\n"), meta).rows.length, 1);
  assert.equal(data.normalize(buf("Top queries,Clicks,Impressions\nfinmap,1,2\n"), { ...meta, dataset: "queries" }).rows[0].brand, "BRAND");
});
test("daily gaps remain missing instead of zero padding", () => {
  const r = data.normalize(buf("Date,Clicks,Impressions\n2026-08-01,0,2\n2026-08-03,0,3\n"), { ...meta, dataset: "daily", end: "2026-08-03" });
  assert.equal(r.rows.length, 2); assert.deepEqual(r.missingCalendarDates, ["2026-08-02"]);
});
test("GSC unavailable zero position and zero impressions do not create a fake rank or confirmed zero", () => {
  const r = data.normalize(buf("Page,Clicks,Impressions,Position\nhttps://www.finmaphub.com/,0,0,0\n"), meta).rows[0];
  assert.equal(r.position, null); assert.equal(r.metric_status, "EXPORTED_ZERO_IMPRESSIONS_UNVERIFIED");
});
test("a declared exact page filter can attach a page only when filter metadata agrees", () => {
  const p = "https://www.finmaphub.com/tools/compound-interest";
  const options = { ...meta, dataset: "daily-pages", pageFilter: p, filterScope: "page=" + p };
  const r = data.normalize(buf("Date,Clicks,Impressions\n2026-08-01,0,12\n"), options).rows[0];
  assert.equal(r.page, p);
  assert.throws(() => data.normalize(buf("Date,Clicks,Impressions\n2026-08-01,0,12\n"), { ...options, filterScope: "none" }), /PAGE_FILTER_MUST_MATCH/);
});
test("real historical CP949 Naver Top30 correctly normalizes and has no invented position", () => {
  const buffer = fs.readFileSync(path.resolve(__dirname, "../../reports/search-performance-input/naver-pages-top30-2026-04-23_2026-07-19.csv"));
  const result = data.normalize(buffer, { ...meta, engine: "naver", start: "2026-04-23", end: "2026-07-19" });
  assert.equal(result.rows.length, 30); assert.deepEqual(metrics(result.rows), { clicks: 630, impressions: 84267 });
  assert(result.rows.every(r => r.position === null)); assert.match(result.encoding, /KR|UTF/);
  assert(Math.abs(result.rows[0].reported_ctr - 0.003) < 1e-10);
});
test("wide Naver dates use validated explicit period and preserve trailing-zero day labels", () => {
  const buffer = fs.readFileSync(path.resolve(__dirname, "../../reports/search-performance-input/naver-daily-2026-04-23_2026-07-19.csv"));
  const result = data.normalize(buffer, { ...meta, engine: "naver", dataset: "daily", start: "2026-04-23", end: "2026-07-19" });
  assert.equal(result.rows.length, 88); assert.equal(result.rows[7].date, "2026-04-30");
  assert.deepEqual(metrics(result.rows), { clicks: 623, impressions: 83117 }); assert.equal(result.dateReconstructed, true);
  assert.throws(() => data.normalize(buffer, { ...meta, engine: "naver", dataset: "daily", start: "2026-04-24", end: "2026-07-20" }), /WIDE_DATE_LABEL/);
});
test("fixture and foreign properties cannot enter real FinMap baseline", () => {
  assert.throws(() => data.normalize(buf("Page,Clicks,Impressions\nhttps://example.com/,1,2\n"), meta), /NON_FINMAP/);
  assert.throws(() => data.normalize(buf("property,Page,Clicks,Impressions\nsc-domain:example.com,https://www.finmaphub.com/,1,2\n"), meta), /PROPERTY_MISMATCH/);
  assert.throws(() => data.normalize(buf("Page,Clicks,Impressions\n"), { ...meta, property: undefined }), /EXACT_EXPORTED_PROPERTY/);
  assert.throws(() => data.normalize(buf("Page,Clicks,Impressions\n"), { ...meta, searchType: "image" }), /WEB_SEARCH_ONLY/);
});
test("same filename or period cannot combine duplicate dimension keys", () => {
  assert.throws(() => data.normalize(buf("Page,Clicks,Impressions\nhttps://www.finmaphub.com/,1,2\nhttps://www.finmaphub.com/,3,4\n"), meta), /DUPLICATE_DIMENSION/);
});
test("query parameters are preserved and are not silently merged into clean URL", () => {
  const r = data.normalize(buf("Page,Clicks,Impressions\nhttps://www.finmaphub.com/market/real-estate?sido=41,0,2\n"), meta).rows[0];
  assert.equal(r.page_path, "/market/real-estate?sido=41"); assert.match(r.warnings, /QUERY_VARIANT/);
});
test("unsupported Naver query x page and invalid calendar dates are rejected", () => {
  assert.throws(() => data.normalize(buf("Page,Query,Clicks,Impressions\n"), { ...meta, engine: "naver", dataset: "page-query" }), /NAVER_DIMENSION/);
  assert.throws(() => data.isoDate("2026-02-30"), /INVALID_CALENDAR_DATE/);
  assert.throws(() => data.isoDate("8.1"), /INCLUDE_YEAR/);
});
test("zero CTR at low sample is not labeled a CTR defect", () => {
  const tags = data.classifyGoogle({ current: { clicks: 0, impressions: 12 }, indexed: true, days: 31, protectedNaver: true });
  assert(tags.includes("LOW_SAMPLE_ZERO_CLICKS")); assert(tags.includes("PROTECTED_NAVER"));
  assert(!tags.some(t => /DEFECT|BAD_CTR/.test(t)));
  assert(!data.classifyGoogle({ current: null, indexed: true, days: 31 }).includes("INDEXED_LOW_IMPRESSIONS"));
});
test("growth requires comparable scope plus sufficient observed samples", () => {
  const current = { clicks: 1, impressions: 200, position: 8 }, previous = { clicks: 1, impressions: 150, position: 10 };
  assert(!data.classifyGoogle({ current, previous, comparable: false }).includes("IMPROVING_OBSERVED_NOT_CAUSAL"));
  assert(data.classifyGoogle({ current, previous, comparable: true }).includes("IMPROVING_OBSERVED_NOT_CAUSAL"));
});
test("protected registry keeps all 33 exact Phase1 paths", () => {
  const rows = data.protectedUrls(); assert.equal(rows.length, 33); assert.equal(new Set(rows.map(r => r.page_path)).size, 33);
});
test("missing and Top-N-absent protected URLs are not converted to zero", () => {
  const m = { historical: false, engine: "naver", dataset: "pages", start: meta.start, end: meta.end, normalized: "does-not-exist.csv" };
  assert.equal(data.pageMetric("gsc", { start: meta.start, end: meta.end }, "/", []).status, "MISSING_DATA");
  // Multiple independent exports require an explicit review instead of double counting.
  assert.equal(data.pageMetric("naver", { start: meta.start, end: meta.end }, "/", [m, m]).status, "AMBIGUOUS_MULTIPLE_EXPORTS");
});
test("explicit import selection rejects nonexistent records without changing a baseline", () => {
  assert.throws(() => data.snapshot(["unknown-id"]), /UNKNOWN_OR_HISTORICAL_IMPORT_SELECTION/);
});
test("empty inspection templates cannot become current indexing evidence", () => {
  const file = data.writeOnce(`test-evidence/${crypto.randomBytes(12).toString("hex")}.csv`, "url,checked_at,current_state,evidence_source\n");
  try { assert.throws(() => data.importInspection(file), /NO_CONFIRMED_INSPECTION_ROWS/); }
  finally { assert(file.startsWith(data.OUT + path.sep)); fs.unlinkSync(file); }
});
test("write guard refuses overwrite and path traversal", () => {
  const name = `test-evidence/${crypto.randomBytes(12).toString("hex")}.txt`;
  const file = data.writeOnce(name, "first\n");
  try {
    data.writeOnce(name, "first\n");
    assert.throws(() => data.writeOnce(name, "second\n"), /REFUSE_OVERWRITE/);
    assert.equal(fs.readFileSync(file, "utf8"), "first\n");
    assert.throws(() => data.writeOnce("../outside.txt", "blocked"), /OUTPUT_OUTSIDE/);
  } finally { assert(file.startsWith(data.OUT + path.sep)); fs.unlinkSync(file); }
});
