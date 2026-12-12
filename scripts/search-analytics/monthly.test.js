"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");
const { test } = require("node:test");
const { config } = require("./phase2-data");
const { ROOT, json, sha256, startBundle, listBundles, saveReport } = require("./monthly-store");
const { collectGsc, collectBing, bingBucket, importNaver, checkConfig } = require("./monthly-inputs");
const { loadBaseline, buildReport, renderReport } = require("./monthly-report");
const { monthPeriod } = require("./monthly");
const { bingGet } = require("./run");

const SEPTEMBER = monthPeriod("2026-09");
const SITE = "https://www.finmaphub.com/";
const INPUT = path.join(ROOT, config.outputRoot, "inbox", "naver");
const WIDE_KOREAN = Buffer.from("b3afc2a52c392e30352c392e30360ac5acb8af2c302c0ab3ebc3e22c31302c0a", "hex");

function tmp(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "finmap-monthly-test-"));
  t.after(() => fs.rmSync(root, { recursive: true }));
  return root;
}

function scope(overrides = {}) {
  return {
    engine: "gsc", property: "sc-domain:finmaphub.com", start: SEPTEMBER.start, end: SEPTEMBER.end,
    searchType: "web", filters: {}, source: "FIXTURE", purpose: "monthly", ...overrides,
  };
}

function fixture(root, settings, rows) {
  const run = startBundle(root, settings);
  run.capture("daily", "json", json(rows), { method: "fixture" });
  run.dataset("daily", rows, { finality: "final" });
  return run.finish({ status: "FIXTURE_ONLY", propertyVerified: false });
}

function original(name) {
  const entry = fs.readdirSync(INPUT, { recursive: true, withFileTypes: true }).find(file => file.name === name);
  assert.ok(entry, name);
  return path.join(entry.parentPath, entry.name);
}

test("snapshots deduplicate and isolate property, period, filter and changed originals", t => {
  const root = tmp(t);
  const settings = scope();
  const rows = [{ date: "2026-09-05", clicks: 0, impressions: 3 }];
  const first = fixture(root, settings, rows);
  const second = fixture(root, settings, rows);
  assert.equal(second.id, first.id);
  assert.equal(second.duplicate, true);
  const otherProperty = fixture(root, scope({ property: SITE }), rows);
  const otherMonth = fixture(root, scope({ start: "2026-08-01", end: "2026-08-31" }), [{ ...rows[0], date: "2026-08-05" }]);
  const otherFilter = fixture(root, scope({ filters: { device: "mobile" } }), rows);
  const revision = fixture(root, settings, [{ ...rows[0], impressions: 5 }]);
  assert.equal(new Set([first.path, otherProperty.path, otherMonth.path, otherFilter.path, revision.path]).size, 5);
  assert.equal(listBundles(root).find(item => item.manifest.id === first.id).rows.daily[0].impressions, 3);
});

test("staged responses survive an interruption and are excluded from verification and reports", t => {
  const root = tmp(t);
  const completed = fixture(root, scope(), [{ date: "2026-09-05", clicks: 0, impressions: 3 }]);
  const pending = startBundle(root, scope());
  pending.capture("daily", "json", "fixture bytes", {});
  pending.dataset("daily", [{ date: "2026-09-05", clicks: 9 }]);
  const staged = fs.readdirSync(path.join(root, ".staging"));
  assert.equal(staged.length, 1);
  assert.equal(fs.readFileSync(path.join(root, ".staging", staged[0], "raw/daily/0.json"), "utf8"), "fixture bytes");
  const bundles = listBundles(root);
  assert.deepEqual(bundles.map(bundle => bundle.manifest.id), [completed.id]);
  assert.equal(buildReport(SEPTEMBER, bundles).engines.gsc.status, "NO_MONTHLY_INPUT");
  const report = buildReport(SEPTEMBER, bundles, { includeFixtures: true });
  assert.equal(report.mode, "FIXTURE_ALLOWED_PREVIEW");
  assert.equal(report.engines.gsc.scopes[0].totals.clicks, 0);
  const saved = saveReport(root, SEPTEMBER.month, report, renderReport(report));
  assert.equal(saveReport(root, SEPTEMBER.month, report, renderReport(report)).id, saved.id);
});

test("concurrent publishers converge on one verified snapshot", async t => {
  const root = tmp(t);
  const worker = `
    const { startBundle } = require("./scripts/search-analytics/monthly-store");
    const run = startBundle(process.argv[1], JSON.parse(process.argv[2]));
    run.capture("daily", "json", "[]", {});
    run.dataset("daily", []);
    console.log(JSON.stringify(run.finish({ status: "FIXTURE_ONLY" })));
  `;
  const run = () => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["-e", worker, root, JSON.stringify(scope())], { cwd: ROOT });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", chunk => { stdout += chunk; });
    child.stderr.on("data", chunk => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", code => {
      if (code) reject(new Error(stderr));
      else resolve(JSON.parse(stdout));
    });
  });
  const results = await Promise.all([run(), run()]);
  assert.equal(results[0].id, results[1].id);
  assert.deepEqual(results.map(result => result.duplicate).sort(), [false, true]);
  assert.equal(listBundles(root).length, 1);
});

test("verification detects a modified committed artifact without rewriting it", t => {
  const root = tmp(t);
  const saved = fixture(root, scope(), []);
  const file = path.resolve(ROOT, saved.path, "raw/daily/0.json");
  fs.writeFileSync(file, "corrupted");
  assert.throws(() => listBundles(root), /ARTIFACT_HASH_MISMATCH/);
  assert.equal(fs.readFileSync(file, "utf8"), "corrupted");
});

test("GSC reuses read-only client pagination and preserves dimensions, null and zero", async t => {
  const root = tmp(t);
  const settings = scope();
  const run = startBundle(root, settings);
  const calls = [];
  const keys = { date: "2026-09-01", page: SITE + "tools/dsr-ltv-calculator/", query: "복리", country: "kor", device: "MOBILE" };
  const service = {
    sites: { list: async () => ({ data: { siteEntry: [{ siteUrl: settings.property, permissionLevel: "siteRestrictedUser" }] } }) },
    searchanalytics: { query: async ({ siteUrl, requestBody: request }) => {
      assert.equal(siteUrl, settings.property);
      calls.push(request);
      const byDate = request.dimensions[0] === "date";
      const website = request.dimensions.includes("page") ? "byPage" : "byProperty";
      return { data: { responseAggregationType: website, rows: [
        { keys: request.dimensions.map(dimension => keys[dimension]), clicks: 0, impressions: 3, ctr: 0 },
        ...(byDate ? [{ keys: ["2026-09-03"], impressions: 2 }] : []),
      ] } };
    } },
  };
  const result = await collectGsc(run, settings, { serviceFactory: async () => service, pages: true });
  assert.equal(result.status, "COLLECTED");
  assert.equal(calls.length, 6);
  assert.ok(calls.every(call => call.type === "web" && call.dataState === "final" && call.startRow === 0 && call.endDate === settings.end));
  assert.equal(calls.find(call => call.dimensions[0] === "date").aggregationType, "byProperty");
  assert.equal(calls.find(call => call.dimensions[0] === "page").aggregationType, "auto");
  run.finish(result);
  const [{ rows, manifest }] = listBundles(root);
  assert.equal(manifest.scope.source, "FIXTURE");
  assert.deepEqual(rows.daily.map(row => [row.date, row.clicks]), [["2026-09-01", 0], ["2026-09-03", null]]);
  assert.ok(manifest.datasets.daily.missingDates.includes("2026-09-02"));
  assert.equal(manifest.datasets.daily.missingMetrics.clicks, 1);
  assert.equal(rows["page-query"][0].page, keys.page);
  assert.equal(rows["page-query"][0].query, keys.query);
  assert.equal(rows.countries[0].country, "kor");
  assert.equal(rows.devices[0].device, "MOBILE");
  const report = buildReport(SEPTEMBER, listBundles(root), { includeFixtures: true });
  assert.equal(report.engines.gsc.scopes[0].totals.clicks, null);
});

test("GSC exact property access is required before any analytics request", async t => {
  const settings = scope();
  const run = startBundle(tmp(t), settings);
  const service = { sites: { list: async () => ({ data: { siteEntry: [
    { siteUrl: settings.property, permissionLevel: "siteUnverifiedUser" },
    { siteUrl: settings.property + ".extra", permissionLevel: "siteOwner" },
  ] } }) } };
  const result = await collectGsc(run, settings, { serviceFactory: async () => service, probe: true });
  assert.equal(result.status, "PROPERTY_ACCESS_NOT_VERIFIED");
  assert.equal(result.propertyVerified, false);
});

test("Bing date offsets preserve local month boundaries and exclude ambiguous buckets", () => {
  const instant = Date.parse("2026-08-31T15:00:00Z");
  assert.deepEqual(bingBucket(`/Date(${instant}+0900)/`), {
    date: "2026-09-01", offset: "+0900", dateBasis: "PROVIDER_OFFSET_LOCAL_MIDNIGHT",
  });
  assert.equal(bingBucket(`/Date(${instant})/`).date, null);
  assert.equal(bingBucket("2026-10-01T23:00:00-07:00").date, null);
  assert.equal(bingBucket("2026-09-30T00:00:00-07:00").date, "2026-09-30");
  assert.throws(() => bingBucket("2026-02-30"), /INVALID_DATE/);
});

test("Bing records exact HTTP JSON bytes, URL-in-Query, snapshots and schema failure", async t => {
  const root = tmp(t);
  const settings = scope({ engine: "bing", property: SITE, searchType: "bing-provider-scopes" });
  const run = startBundle(root, settings);
  const date = "2026-09-01";
  const rawPage = Buffer.from(' { "d" : [ { "Date":"2026-09-01","Query":"https://www.finmaphub.com/tools/dsr-ltv-calculator","Clicks":0,"Impressions":3 } ] } ');
  const responses = {
    GetUserSites: json({ d: [{ Url: SITE, IsVerified: true, AuthenticationCode: "never-store-verification-code" }] }),
    GetRankAndTrafficStats: json({ d: [{ Date: date, Clicks: 0, Impressions: 2 }, { Date: "2026-10-01", Clicks: 8, Impressions: 9 }] }),
    GetQueryStats: json({ d: [{ Date: date, Query: "복리", Clicks: "1", Impressions: 3 }] }),
    GetPageStats: rawPage,
    GetCrawlStats: json({ d: [{ Date: date, CrawledPages: 3, InIndex: 10 }] }),
  };
  const result = await collectBing(run, settings, { get: async (method, params, options) => {
    assert.equal(options.raw, true);
    assert.deepEqual(params, method === "GetUserSites" ? {} : { siteUrl: SITE });
    return Buffer.from(responses[method]);
  } });
  assert.equal(result.status, "PARTIAL_COLLECTION");
  assert.equal(result.endpoints.queries, "INVALID_RESPONSE");
  const saved = run.finish(result);
  const [{ rows, manifest }] = listBundles(root);
  const raw = manifest.raw.find(entry => entry.dataset === "pages");
  assert.deepEqual(fs.readFileSync(path.resolve(ROOT, saved.path, raw.file)), rawPage);
  const discovery = manifest.raw.find(entry => entry.dataset === "sites");
  assert.equal(discovery.request.originalBodySha256, sha256(responses.GetUserSites));
  assert.doesNotMatch(fs.readFileSync(path.resolve(ROOT, saved.path, discovery.file), "utf8"), /never-store-verification-code/);
  assert.equal(rows.pages[0].page, SITE + "tools/dsr-ltv-calculator");
  assert.equal(rows.pages[0].query, null);
  assert.equal(rows.daily[0].clicks, 0);
  assert.equal(rows.daily.length, 1);
  assert.equal(manifest.datasets.daily.sourceReturnedDateRange.end, "2026-10-01");
  assert.equal(manifest.datasets.pages.snapshotOnly, true);
  const report = buildReport(SEPTEMBER, listBundles(root), { includeFixtures: true });
  assert.equal(report.engines.bing.scopes[0].details.pages.monthlyRows.length, 0);
  assert.equal(report.engines.bing.scopes[0].details.pages.evidence[0].rows.length, 1);
});

test("Naver CP949 and overlapping daily exports preserve absence and report conflicts", t => {
  const root = tmp(t);
  const settings = scope({ engine: "naver", property: SITE, searchType: "naver-web-associated",
    filters: { device: "all" }, source: "USER_EXPORT" });
  function add(filename, content, start, end) {
    const input = path.join(root, filename);
    fs.writeFileSync(input, content);
    const adjusted = { ...settings, start, end };
    const run = startBundle(root, adjusted);
    return run.finish(importNaver(run, adjusted, { input, dataset: "daily", asOfDate: "2026-11-05" }));
  }
  const first = add("cp949.csv", WIDE_KOREAN, "2026-09-05", "2026-09-06");
  const same = add("overlap.csv", "Date,Clicks,Impressions\n2026-09-05,0,10\n2026-09-07,1,20\n", "2026-09-05", "2026-09-07");
  let naver = buildReport(SEPTEMBER, listBundles(root)).engines.naver.scopes[0];
  assert.equal(naver.daily.find(row => row.date === "2026-09-05").sourceIds.length, 2);
  assert.equal(naver.daily.find(row => row.date === "2026-09-06").clicks, null);
  assert.equal(naver.totals.clicks, null);
  assert.equal(listBundles(root).find(x => x.manifest.id === first.id).manifest.datasets.daily.encoding, "CP949/EUC-KR");
  assert.ok(listBundles(root).find(x => x.manifest.id === same.id).manifest.datasets.daily.missingDates.includes("2026-09-06"));
  add("conflict.csv", "Date,Clicks,Impressions\n2026-09-05,2,10\n", "2026-09-05", "2026-09-05");
  naver = buildReport(SEPTEMBER, listBundles(root)).engines.naver.scopes[0];
  assert.equal(naver.status, "CONFLICTING_DAILY_VALUES");
  assert.deepEqual(naver.conflicts.map(row => row.date), ["2026-09-05"]);
  assert.ok(naver.daily.every(row => row.date !== "2026-09-05"));
});

test("Naver real 90-day exports and XLSX use existing parsers and preserve baseline hashes", t => {
  const root = tmp(t);
  const before = loadBaseline();
  const cases = [["daily", "daily-original.csv"], ["pages", "pages-top30-original.xlsx"], ["queries", "queries-top30-original.xlsx"]];
  for (const [dataset, filename] of cases) {
    const input = original(filename);
    const hash = sha256(fs.readFileSync(input));
    const settings = scope({ engine: "naver", property: SITE, start: "2026-08-06", end: "2026-11-03",
      searchType: "naver-web-associated", filters: { device: "all" } });
    const run = startBundle(root, settings);
    const saved = run.finish(importNaver(run, settings, { input, dataset, asOfDate: "2026-11-05" }));
    assert.equal(sha256(fs.readFileSync(input)), hash);
    assert.equal(listBundles(root).find(x => x.manifest.id === saved.id).manifest.datasets[dataset].rowCount, dataset === "daily" ? 90 : 30);
  }
  const report = buildReport(SEPTEMBER, listBundles(root), { includeFixtures: true });
  const naver = report.engines.naver.scopes[0];
  assert.equal(naver.status, "FULL_MONTH_OBSERVED");
  assert.equal(naver.totals.clicks, 220);
  assert.equal(naver.totals.impressions, 26779);
  assert.equal(report.engines.naver.scopes[0].details.pages.status, "SNAPSHOT_ONLY_OR_PERIOD_MISMATCH");
  assert.equal(report.engines.naver.scopes[0].details.queries.evidence[0].rows[0].position, null);
  assert.ok(report.engines.naver.scopes[0].details.queries.evidence[0].rows.some(row => row.reported_ctr === 0 && row.ctr > 0));
  assert.ok(report.engines.naver.scopes[0].queryOwnership.every(row => !row.observedUrls.length));
  assert.equal(report.historical.naverDrop.date, "2026-09-05");
  assert.equal(report.historical.gscMonthly.length, 3);
  assert.deepEqual(report.tracking, { protectedUrls: 42, queryOwnership: 80 });
  assert.deepEqual(loadBaseline().historical.sources, before.historical.sources);
});

test("missing auth and explicit live gating are local-only CLI states", t => {
  const root = tmp(t);
  assert.equal(checkConfig({}).gsc.status, "AUTH_CONFIGURATION_REQUIRED");
  assert.equal(checkConfig({}).bing.status, "AUTH_CONFIGURATION_REQUIRED");
  const env = { ...process.env, GOOGLE_APPLICATION_CREDENTIALS: "", GSC_PROPERTIES: "", BING_SITE_URL: "", BING_WEBMASTER_API_KEY: "" };
  const entry = path.join(__dirname, "monthly.js");
  const unauthenticated = spawnSync(process.execPath, [entry, "live-test", "--engine=gsc", "--start=2026-09-01", "--end=2026-09-07"], { cwd: root, env, encoding: "utf8" });
  assert.deepEqual(JSON.parse(unauthenticated.stdout), { engine: "gsc", status: "AUTH_CONFIGURATION_REQUIRED", networkAttempted: false });
  const fake = "mock-key-never-displayed";
  const disabled = spawnSync(process.execPath, [entry, "collect", "--engine=bing", "--month=2026-09"], {
    cwd: root, env: { ...env, BING_WEBMASTER_API_KEY: fake, BING_SITE_URL: SITE }, encoding: "utf8",
  });
  assert.equal(JSON.parse(disabled.stdout).status, "EXPLICIT_LIVE_FLAG_REQUIRED");
  assert.ok(!disabled.stdout.includes(fake) && !disabled.stderr.includes(fake));
});

test("Bing transport omits the provider error body and never returns a key in its error", async t => {
  const previous = process.env.BING_WEBMASTER_API_KEY;
  t.after(() => { if (previous === undefined) delete process.env.BING_WEBMASTER_API_KEY; else process.env.BING_WEBMASTER_API_KEY = previous; });
  process.env.BING_WEBMASTER_API_KEY = "fake-sensitive-key";
  t.mock.method(globalThis, "fetch", async url => new Response("reflected " + url.href, { status: 403 }));
  await assert.rejects(bingGet("GetUserSites", {}, { raw: true }), error => {
    assert.equal(error.status, 403);
    assert.doesNotMatch(error.message, /fake-sensitive-key|apikey=|https:\/\//);
    return true;
  });
  await assert.rejects(bingGet("SubmitUrl", {}, { raw: true }), /not allowed/);
});
