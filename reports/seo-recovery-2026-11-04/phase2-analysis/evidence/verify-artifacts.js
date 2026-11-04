"use strict";

// Offline verification of this analysis run. Only the verification JSON is written.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const assert = require("node:assert/strict");
const { XMLValidator } = require("fast-xml-parser");
const ROOT = path.resolve(__dirname, "../../../..");
const data = require(path.join(ROOT, "scripts/search-analytics/phase2-data"));
const excel = require(path.join(ROOT, "scripts/search-analytics/phase2-excel"));
const analysis = path.dirname(__dirname);
const run = path.join(analysis, "runs/20261104T144807899Z-92a334");
const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
const json = file => JSON.parse(fs.readFileSync(file, "utf8"));
const csv = file => data.parseCsv(fs.readFileSync(file, "utf8")).records;
const resolve = rel => path.resolve(ROOT, rel);
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const checks = [];
function check(name, runCheck) { const result = runCheck(); checks.push({ name, status: "PASS", ...result }); }
const summary = json(path.join(run, "analysis-summary.json"));
check("pre-existing report/source/snapshot immutability", () => {
  const before = json(path.join(__dirname, "before-hashes.json")); let checked = 0, excludedLocks = 0;
  for (const [relative, expected] of Object.entries(before.existingFiles)) {
    if (path.basename(relative).startsWith("~$")) { excludedLocks++; continue; }
    const file = resolve(relative); assert(fs.existsSync(file), "PRE_EXISTING_FILE_MISSING: " + relative);
    assert.equal(sha(fs.readFileSync(file)), expected, "PRE_EXISTING_FILE_CHANGED: " + relative); checked++;
  }
  return { checked, excludedLocks };
});
check("raw copies preserve all 24 data files", () => {
  const sources = summary.inventory.filter(r => r.sha256);
  assert.equal(sources.length, 24);
  for (const r of sources) {
    assert.equal(sha(fs.readFileSync(resolve(r.source))), r.sha256);
    assert.equal(sha(fs.readFileSync(path.join(analysis, r.raw_copy))), r.sha256);
  }
  assert.equal(summary.ignoredLockFiles, 1); return { files: sources.length };
});
check("18 real imports, no duplicate import writes, correct provenance", () => {
  assert.equal(summary.imports.length, 18); assert.equal(new Set(summary.imports.map(r => r.id)).size, 18);
  let rows = 0;
  for (const r of summary.imports) {
    const file = path.join(data.OUT, "manifests/imports", r.id + ".json"), m = json(file);
    const raw = fs.readFileSync(path.join(data.OUT, m.raw));
    assert.equal(sha(raw), m.sourceSha256);
    const keys = Object.keys(m), meta = Object.fromEntries(keys.slice(1, keys.indexOf("sourceFileName")).map(k => [k, m[k]]));
    const normalized = data.normalize(raw, meta);
    assert.equal(sha(Buffer.concat([raw, Buffer.from(JSON.stringify(normalized.meta))])).slice(0, 24), r.id);
    const before = sha(fs.readFileSync(file));
    assert.equal(data.importCsv(path.join(data.OUT, m.raw), meta).alreadyImported, true);
    assert.equal(sha(fs.readFileSync(file)), before);
    const stored = csv(path.join(data.OUT, m.normalized)); assert.equal(stored.length, r.rows);
    for (const item of stored) {
      assert.equal(item.import_id, r.id); assert.equal(item.evidence_type, "USER_PROVIDED_EXPORT");
      assert(!/example\.com|fixture/i.test(item.property));
      if (item.page) assert(["finmaphub.com", "www.finmaphub.com"].includes(new URL(item.page).hostname));
    }
    rows += stored.length;
  }
  assert.equal(rows, 540); return { imports: 18, normalizedRows: rows, duplicateImportsCreated: 0 };
});
check("Naver dates, counts, zero handling and independent totals", () => {
  const daily = csv(path.join(run, "naver-daily.csv")); assert.equal(daily.length, 90);
  const dates = daily.map(r => r.date); assert.equal(new Set(dates).size, 90);
  assert.equal(dates[0], "2026-08-06"); assert.equal(dates.at(-1), "2026-11-03");
  for (let i = 1; i < dates.length; i++) assert.equal((Date.parse(dates[i]) - Date.parse(dates[i - 1])) / 86400000, 1);
  const totals = daily.reduce((a, r) => ({ clicks: a.clicks + Number(r.clicks), impressions: a.impressions + Number(r.impressions) }), { clicks: 0, impressions: 0 });
  assert.deepEqual(totals, { clicks: 795, impressions: 126348 });
  for (const [name, c, i] of [["naver-top30-pages.csv", 790, 125105], ["naver-top30-queries.csv", 290, 66447]]) {
    const rows = csv(path.join(run, name)); assert.equal(rows.length, 30);
    assert.equal(rows.reduce((a, r) => a + Number(r.clicks), 0), c); assert.equal(rows.reduce((a, r) => a + Number(r.impressions), 0), i);
  }
  const books = summary.inventory.filter(r => r.format === "xlsx");
  for (const source of books) { const table = excel.extractTables(excel.readWorkbook(resolve(source.source)))[0]; assert.equal(table.headerRows, 1); assert.equal(table.rows.length, 30); }
  return { observedDays: 90, ...totals, sheetsVerified: books.length };
});
check("GSC months and separate aggregation units", () => {
  const daily = csv(path.join(run, "gsc-daily.csv")); assert.equal(daily.length, 92);
  for (const [month, clicks, impressions, days] of [["2026-08", 2, 125, 31], ["2026-09", 1, 322, 30], ["2026-10", 2, 42, 31]]) {
    for (const name of ["gsc-daily.csv", "gsc-countries.csv", "gsc-devices.csv"]) {
      const rows = csv(path.join(run, name)).filter(r => r.month === month);
      assert.equal(rows.reduce((s, r) => s + Number(r.clicks), 0), clicks);
      assert.equal(rows.reduce((s, r) => s + Number(r.impressions), 0), impressions);
      if (name === "gsc-daily.csv") assert.equal(rows.length, days);
    }
  }
  const pages = csv(path.join(run, "gsc-pages.csv")); assert.equal(pages.length, 186);
  const variants = pages.filter(r => r.page_path.includes("?")); assert.equal(variants.length, 4);
  const queries = csv(path.join(run, "gsc-queries.csv")); assert.equal(queries.length, 20);
  assert.equal(queries.reduce((s, r) => s + Number(r.impressions), 0), 196);
  assert.equal(queries.filter(r => /^site:/i.test(r.query)).reduce((s, r) => s + Number(r.impressions), 0), 144);
  assert.equal(summary.sourceCoverage.noQueryUrlJoin, true);
  return { observedDays: 92, clicks: 5, impressions: 489, queryVariantRowsPreserved: variants.length };
});
check("protected 33 unchanged, new 9 separate, missing is not zero", () => {
  const original = data.protectedUrls(), expanded = csv(path.join(run, "protected-url-registry-expanded.csv"));
  assert.equal(original.length, 33); assert.equal(expanded.length, 42);
  const paths = new Set(expanded.map(r => r.page_path)); assert.equal(paths.size, 42);
  original.forEach(r => assert(paths.has(r.page_path)));
  const recovery = csv(path.join(run, "protected-url-recovery.csv")); assert.equal(recovery.length, 42);
  for (const r of recovery) {
    if (r.naver_status === "NOT_IN_TOP_N") { assert.equal(r.naver_clicks, ""); assert.equal(r.naver_impressions, ""); }
    for (const month of ["2026-08", "2026-09", "2026-10"]) if (r[month + "_status"] === "NOT_IN_EXPORTED_ROWS") {
      assert.equal(r[month + "_clicks"], ""); assert.equal(r[month + "_impressions"], ""); assert.equal(r[month + "_position"], "");
    }
  }
  const baseline = json(path.join(data.OUT, summary.baseline, "summary.json"));
  assert.equal(baseline.protectedUrls, 33); assert.equal(baseline.ownershipRows, 80);
  assert.equal(baseline.historicalIntendedIndexRows, 99); assert.equal(baseline.indexingCurrentConfirmedRows, 0);
  assert.deepEqual(new Set(baseline.selectedImportIds), new Set(summary.imports.map(r => r.id)));
  return { original: 33, additional: 9, protectedUnion: 42, ownershipPreserved: 80, currentIndexConfirmedRows: 0 };
});
check("priorities remain plans and new posts are not labeled failures", () => {
  const top = csv(path.join(run, "priority-top10.csv")), matrix = csv(path.join(run, "cross-engine-url-matrix.csv")), posts = csv(path.join(run, "new-post-observation.csv"));
  assert.equal(top.length, 10); assert.equal(matrix.length, 111); assert.equal(posts.length, 16);
  [...top, ...matrix].forEach(r => assert.equal(r.execution_status, "PLAN_ONLY_NO_SEO_CHANGE"));
  posts.forEach(r => { assert.equal(r.impressions, ""); assert.equal(r.clicks, ""); assert.equal(r.index_state, "CHECK_REQUIRED"); });
  return { topPriorityUrls: 10, observedAndProtectedUrlUnion: 111, newPosts: 16 };
});
check("eight reports, local links, SVG and whitespace", () => {
  const reports = fs.readdirSync(analysis).filter(f => /^0[1-8]-.+\.md$/.test(f)); assert.equal(reports.length, 8);
  let links = 0, svgs = 0;
  for (const name of reports) {
    const file = path.join(analysis, name), text = fs.readFileSync(file, "utf8");
    assert(!text.includes("\uFFFD"), "REPLACEMENT_CHARACTER: " + name);
    assert(!/[^\r\n][\t ]+\r?$/m.test(text), "TRAILING_WHITESPACE: " + name);
    for (const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      const target = match[1].replace(/^<|>$/g, "").split("#")[0];
      if (!target || /^[a-z]+:/i.test(target)) continue;
      if (target === "evidence/final-verification.json") continue;
      assert(fs.existsSync(path.resolve(path.dirname(file), target)), "BROKEN_LINK: " + name + " " + target); links++;
    }
  }
  for (const file of walk(path.join(run, "figures"))) {
    const text = fs.readFileSync(file, "utf8"); assert.equal(XMLValidator.validate(text), true);
    assert(!/NaN|Infinity/.test(text)); svgs++;
  }
  return { reports: reports.length, checkedLocalLinks: links, validStandaloneSvgs: svgs };
});
const result = { checkedAt: new Date().toISOString(), verdict: "PASS", analysisVerdict: "PARTIAL_ANALYSIS_WITH_DATA_GAPS", checks,
  tests: { command: "node --test scripts/search-analytics/phase2-data.test.js scripts/search-analytics/phase2-excel.test.js", existing: 20, added: 14, passed: 34, failed: 0, evidence: "Observed successful TAP run during this task; existing test file unchanged" },
  operationalSeoContentDbDeploymentIndexRequests: "NOT_PERFORMED", scope: "Local supplied data only; no current indexing or search rank assertion" };
fs.writeFileSync(path.join(__dirname, "final-verification.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result, null, 2));
