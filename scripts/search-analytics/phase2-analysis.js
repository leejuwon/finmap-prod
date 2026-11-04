#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const data = require("./phase2-data");
const excel = require("./phase2-excel");
const ROOT = path.resolve(__dirname, "../..");
const ANALYSIS = path.resolve(ROOT, "reports/seo-recovery-2026-11-04/phase2-analysis");
const INBOX = path.join(data.OUT, "inbox");
const hash = b => crypto.createHash("sha256").update(b).digest("hex");
const relative = f => path.relative(ROOT, f).replace(/\\/g, "/");
const fail = message => { throw new Error(message); };
function walk(dir) { return fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]) : []; }
function writeOnce(rel, content) {
  const file = path.resolve(ANALYSIS, rel);
  if (!file.startsWith(ANALYSIS + path.sep)) fail("ANALYSIS_OUTPUT_OUTSIDE_REPORT_DIRECTORY");
  const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8");
  if (fs.existsSync(file)) { if (!fs.readFileSync(file).equals(buffer)) fail("REFUSE_OVERWRITE_ANALYSIS_ARTIFACT"); return file; }
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, buffer, { flag: "wx" }); return file;
}
const put = (p, value) => writeOnce(p, JSON.stringify(value, null, 2) + "\n");
const saveCsv = (p, rows, headers) => writeOnce(p, data.csv(rows, headers || [...new Set(rows.flatMap(r => Object.keys(r)))]));
function classifyHeader(headers) {
  const h = String(headers[0] || "").replace(/\s/g, "").toLowerCase();
  return ({ "날짜": "daily", "date": "daily", "인기페이지": "pages", "toppages": "pages", "page": "pages", "인기검색어": "queries", "topqueries": "queries", "query": "queries", "국가": "countries", "country": "countries", "기기": "devices", "device": "devices", "필터": "filters", "filter": "filters", "검색노출": "search-appearance", "searchappearance": "search-appearance" })[h] || "unknown";
}
function filterMetadata(parsed) {
  const records = Object.fromEntries(parsed.cells.map(r => [r[0], r[1]]));
  const type = parsed.cells.find(r => /검색\s*유형|search\s*type/i.test(r[0]))?.[1];
  if (!/웹|web/i.test(type || "")) fail("GSC_WEB_FILTER_NOT_CONFIRMED");
  const range = parsed.cells.find(r => /날짜|date/i.test(r[0]))?.[1] || "";
  const parts = [...range.matchAll(/(\d{4})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})\.?/g)].map(m => `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`);
  if (parts.length !== 2) fail("GSC_EXPORT_PERIOD_UNVERIFIED");
  const property = parsed.cells.find(r => /^(?:속성|사이트|property|site)$/i.test(r[0]))?.[1] || null;
  const nonDateFilters = Object.fromEntries(Object.entries(records).filter(([name]) => !/날짜|date/i.test(name)));
  return { start: data.isoDate(parts[0]), end: data.isoDate(parts[1]), type: "web", property, filters: records, filterScope: JSON.stringify(nonDateFilters) };
}
function aggregate(rows) {
  if (!rows.length) return { rows: 0, clicks: null, impressions: null, ctr: null, position: null };
  const clicks = rows.reduce((s, r) => s + r.clicks, 0), impressions = rows.reduce((s, r) => s + r.impressions, 0);
  const known = rows.every(r => r.impressions === 0 || r.position != null);
  return { rows: rows.length, clicks, impressions, ctr: impressions ? clicks / impressions : null, position: impressions && known ? rows.reduce((s, r) => s + (r.position || 0) * r.impressions, 0) / impressions : null };
}
function group(rows, field) {
  return [...new Set(rows.map(r => r[field]))].map(value => ({ [field]: value, ...aggregate(rows.filter(r => r[field] === value)) }));
}
function windows(rows, specs) {
  return specs.map(w => {
    const selected = rows.filter(r => r.date >= w.start && r.date <= w.end), expectedDays = Math.round((Date.parse(w.end) - Date.parse(w.start)) / 86400000) + 1;
    const counts = aggregate(selected), observedDays = new Set(selected.map(r => r.date)).size;
    return { ...w, ...counts, observed_days: observedDays, expected_days: expectedDays, coverage: observedDays === expectedDays ? "VERIFIED_ACTUAL_DATA" : "PARTIAL_DATA", clicks_per_day: observedDays ? counts.clicks / observedDays : null, impressions_per_day: observedDays ? counts.impressions / observedDays : null };
  });
}
function dayOffset(date, n) { return new Date(Date.parse(date + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10); }
function change(a, b) { return { clicks_pct: a.clicks ? (b.clicks / a.clicks - 1) * 100 : null, impressions_pct: a.impressions ? (b.impressions / a.impressions - 1) * 100 : null, ctr_pp: a.ctr != null && b.ctr != null ? (b.ctr - a.ctr) * 100 : null }; }
function rolling(rows, width) {
  return rows.map((r, i) => {
    const section = rows.slice(Math.max(0, i - width + 1), i + 1), a = aggregate(section);
    return { date: r.date, width, complete_window: section.length === width, clicks_per_day: a.clicks / section.length, impressions_per_day: a.impressions / section.length, ctr: a.ctr };
  });
}
function queryFamily(query) {
  if (/fin\s?map|핀맵/i.test(query)) return "BRAND";
  if (/복리/.test(query)) return /적립식/.test(query) ? "COMPOUND_WITH_CONTRIBUTIONS" : "COMPOUND";
  if (/cagr|연평균/i.test(query)) return "CAGR";
  if (/대출|주담대|ltv|dsr|원리금|상환|아파트.*(?:구매|이자|부대비용)/i.test(query)) return "HOUSING_LOAN_CALCULATOR";
  if (/집값|실거래|아파트.*순위|강남|송파|마곡/.test(query)) return "REAL_ESTATE_INFORMATION";
  if (/물가|금리|인플레이션|환율|고용/.test(query)) return "ECONOMIC_INFORMATION";
  if (/etf|투자|수익|주식/i.test(query)) return "INVESTING_INFORMATION";
  return "PERSONAL_FINANCE_OR_OTHER";
}
function pagePath(url) { return new URL(url, data.config.siteOrigin).pathname; }
function pageType(url) {
  const p = pagePath(url).replace(/^\/en(?=\/|$)/, "") || "/";
  return p === "/" ? "BRAND_HOME" : p.startsWith("/tools/") ? "CALCULATOR" : p === "/tools" ? "TOOLS_HUB" : p.includes("/apt/") ? "APARTMENT_EXPECTED_NOINDEX" : p.startsWith("/market/real-estate") ? "REAL_ESTATE" : p.includes("/posts/personalFinance/") ? "PERSONAL_FINANCE_POST" : p.includes("/posts/economicInfo/") ? "ECONOMIC_POST" : p.includes("/posts/investingInfo/") ? "INVESTING_POST" : "OTHER";
}
function run() {
  const metadata = JSON.parse(fs.readFileSync(path.join(ANALYSIS, "input-metadata.json"), "utf8"));
  const runId = new Date().toISOString().replace(/[-:.]/g, "") + "-" + crypto.randomBytes(3).toString("hex"), runDir = "runs/" + runId;
  const inventory = [], gsc = {}, imports = [], excelTables = [];
  const sourceFiles = walk(INBOX);
  for (const file of sourceFiles) {
    if (path.basename(file).startsWith("~$")) { inventory.push({ source: relative(file), format: "EXCEL_OWNER_LOCK", status: "SKIPPED_NOT_DATA" }); continue; }
    const buffer = fs.readFileSync(file), sha256 = hash(buffer);
    const raw = `raw/${sha256}/${path.basename(file)}`; writeOnce(raw, buffer);
    inventory.push({ source: relative(file), format: path.extname(file).toLowerCase().slice(1), bytes: buffer.length, sha256, raw_copy: raw });
  }
  const gscFiles = sourceFiles.filter(f => f.includes(path.sep + "gsc" + path.sep) && f.endsWith(".csv"));
  const byMonth = new Map();
  for (const file of gscFiles) {
    const month = relative(file).match(/gsc\/(2026-\d{2})\//)?.[1];
    if (!month) fail("GSC_MONTH_GROUP_MISSING");
    const decoded = data.decode(fs.readFileSync(file)), parsed = data.parseCsv(decoded.text), dataset = classifyHeader(parsed.headers);
    if (!byMonth.has(month)) byMonth.set(month, []);
    byMonth.get(month).push({ file, decoded, parsed, dataset });
  }
  for (const [month, files] of byMonth) {
    const filters = files.filter(f => f.dataset === "filters");
    if (filters.length !== 1) fail("GSC_AMBIGUOUS_FILTER_FILES");
    const fm = filterMetadata(filters[0].parsed);
    if (fm.start.slice(0, 7) !== month || fm.end.slice(0, 7) !== month) fail("GSC_FOLDER_AND_FILTER_PERIOD_DIFFER");
    const pages = files.find(f => f.dataset === "pages");
    if (!pages || pages.parsed.cells.some(r => !data.config.allowedHosts.includes(new URL(r[0]).hostname))) fail("FINMAP_GSC_PAGE_GROUP_NOT_VERIFIED");
    gsc[month] = { metadata: { ...fm, property_status: fm.property ? "EXPORTED_PROPERTY" : "PROPERTY_UNVERIFIED", finality: "NOT_EXPORTED_NOT_API_VERIFIED" }, datasets: {} };
    for (const item of files) {
      const record = inventory.find(x => x.source === relative(item.file)); Object.assign(record, { engine: "gsc", month, dataset: item.dataset, encoding: item.decoded.encoding, rows: item.parsed.cells.length, period_start: fm.start, period_end: fm.end });
      if (item.dataset === "filters") { record.status = "VERIFIED_PERIOD_AND_WEB_FILTER"; continue; }
      if (item.dataset === "search-appearance") { record.status = item.parsed.cells.length ? "OPTIONAL_DATA_NOT_IMPORTED" : "EMPTY_EXPORT_NOT_ZERO_SITE_VISIBILITY"; continue; }
      if (item.dataset === "unknown") { record.status = "UNSUPPORTED_COLUMNS_REVIEW"; continue; }
      const meta = { engine: "gsc", dataset: item.dataset, start: fm.start, end: fm.end, property: fm.property || metadata.gsc.property, propertyVerification: metadata.gsc.propertyVerification, periodVerification: "FILTER_CSV_CONFIRMED", filterScope: fm.filterScope, filterVerification: "EXPORTED_WEB_AND_DATE_FILTERS", finality: metadata.gsc.finality, coverage: "EXPORTED_ROWS_WITH_QUERY_PRIVACY_LIMITS" };
      const normalized = data.normalize(fs.readFileSync(item.file), meta);
      const imported = data.importCsv(item.file, meta); imports.push(imported);
      record.status = "VERIFIED_ACTUAL_DATA_WITH_PROPERTY_ID_GAP"; record.import_id = imported.importId;
      gsc[month].datasets[item.dataset] = normalized.rows;
    }
  }
  const naverFiles = sourceFiles.filter(f => f.includes(path.sep + "naver" + path.sep) && !path.basename(f).startsWith("~$"));
  const naverCsvs = naverFiles.filter(f => f.endsWith(".csv"));
  if (naverCsvs.length !== 1) fail("NAVER_DAILY_FILE_REQUIRES_UNIQUE_SELECTION");
  const naverFile = naverCsvs[0], naverParsed = data.parseCsv(data.decode(fs.readFileSync(naverFile)).text);
  const endpoint = label => {
    const m = label.match(/^(\d{1,2})\.(\d{2})$/); if (!m || /0$/.test(m[2])) fail("NAVER_ENDPOINT_LABEL_REQUIRES_EXPLICIT_REVIEW");
    return data.isoDate(`2026-${m[1]}-${m[2]}`);
  };
  const naverStart = endpoint(naverParsed.headers[1]), naverEnd = endpoint(naverParsed.headers.at(-1));
  const naverMeta = { engine: "naver", dataset: "daily", start: naverStart, end: naverEnd, property: data.config.siteOrigin + "/", filterScope: "DEVICE_SELECTION_NOT_IN_CSV", filterVerification: "FILTER_UNVERIFIED", finality: "unknown", periodVerification: "CSV_ENDPOINTS_AND_FULL_SEQUENCE_VERIFIED_WITH_USER_YEAR", coverage: "ALL_OBSERVED_DAILY_ROWS" };
  const naverNormalized = data.normalize(fs.readFileSync(naverFile), naverMeta), naverDaily = naverNormalized.rows;
  imports.push(data.importCsv(naverFile, naverMeta));
  Object.assign(inventory.find(r => r.source === relative(naverFile)), { engine: "naver", dataset: "daily", encoding: naverNormalized.encoding, rows: naverDaily.length, period_start: naverStart, period_end: naverEnd, status: "VERIFIED_ACTUAL_DATA_WITH_DEVICE_FILTER_GAP" });
  for (const file of naverFiles.filter(f => /\.xlsx?$/i.test(f))) {
    let book;
    try { book = excel.readWorkbook(file); } catch (e) { Object.assign(inventory.find(r => r.source === relative(file)), { status: "UNSUPPORTED_EXCEL_FORMAT", reason: e.message }); continue; }
    const tables = excel.extractTables(book);
    for (const table of tables) {
      const sourceHash = hash(fs.readFileSync(file)), convertedRel = `derived/${sourceHash}/${table.dataset}-${table.sheet.replace(/[^a-z0-9_-]/gi, "_")}.csv`;
      const convertedFile = writeOnce(convertedRel, table.convertedCsv);
      const period = metadata.naverTop30;
      const topMeta = { engine: "naver", dataset: table.dataset, start: period.start, end: period.end, property: data.config.siteOrigin + "/", filterScope: period.filterVerification, filterVerification: period.filterVerification, periodVerification: period.periodVerification, finality: period.finality, coverage: "TOP_30_EXPORTED_ROWS", ctrUnit: "ratio", sourceWorkbookSha256: sourceHash, sourceSheet: table.sheet, originalWorkbook: relative(file) };
      const imported = data.importCsv(convertedFile, topMeta); imports.push(imported);
      excelTables.push({ source: relative(file), dataset: table.dataset, sheet: table.sheet, range: table.range, headerRows: table.headerRows, period: { start: period.start, end: period.end, status: period.periodVerification }, rows: table.rows, converted: convertedRel, importId: imported.importId });
    }
    Object.assign(inventory.find(r => r.source === relative(file)), { engine: "naver", dataset: tables.map(t => t.dataset).join(","), status: "VERIFIED_ACTUAL_DATA_PERIOD_USER_CONFIRMED_FILTER_UNVERIFIED", sheets: book.sheets.map(s => ({ name: s.name, range: s.range, rows: s.rows.length })), rows: tables.reduce((s, t) => s + t.rows.length, 0) });
  }
  const monthly = [
    { id: "2026-08-observed", start: "2026-08-06", end: "2026-08-31" }, { id: "2026-09", start: "2026-09-01", end: "2026-09-30" }, { id: "2026-10", start: "2026-10-01", end: "2026-10-31" }, { id: "2026-11-observed", start: "2026-11-01", end: "2026-11-03" }
  ];
  const naverMonthly = windows(naverDaily, monthly);
  const last7 = { id: "latest-7", start: dayOffset(naverEnd, -6), end: naverEnd }, prev7 = { id: "previous-7", start: dayOffset(naverEnd, -13), end: dayOffset(naverEnd, -7) };
  const last28 = { id: "latest-28", start: dayOffset(naverEnd, -27), end: naverEnd }, prev28 = { id: "previous-28", start: dayOffset(naverEnd, -55), end: dayOffset(naverEnd, -28) };
  const changes = windows(naverDaily, [prev7, last7, prev28, last28, ...data.config.comparisonWindows, { id: "after-sep03-28", start: "2026-09-03", end: "2026-09-30" }, { id: "pre-sep03-14", start: "2026-08-20", end: "2026-09-02" }, { id: "post-sep03-14", start: "2026-09-04", end: "2026-09-17" }, { id: "pre-sep15-14", start: "2026-09-01", end: "2026-09-14" }, { id: "post-sep17-14", start: "2026-09-18", end: "2026-10-01" }, { id: "aug-last-26", start: "2026-08-06", end: "2026-08-31" }, { id: "oct-last-26", start: "2026-10-06", end: "2026-10-31" }]);
  const windowById = Object.fromEntries(changes.map(w => [w.id, w]));
  const comparisons = [["previous-7", "latest-7"], ["previous-28", "latest-28"], ["before-sep03", "after-sep03-28"], ["before-sep03", "after-sep17"], ["pre-sep03-14", "post-sep03-14"], ["pre-sep15-14", "post-sep17-14"], ["aug-last-26", "oct-last-26"]].map(([a,b]) => ({ previous_window: a, current_window: b, ...change(windowById[a], windowById[b]) }));
  const naverPages = excelTables.find(t => t.dataset === "pages")?.rows || [], naverQueries = (excelTables.find(t => t.dataset === "queries")?.rows || []).map(r => ({ ...r, query: r.item, family: queryFamily(r.item), brand: /fin\s?map|핀맵/i.test(r.item) ? "BRAND" : "NON_BRAND" }));
  const originalProtected = data.protectedUrls(), originalPaths = new Set(originalProtected.map(p => p.page_path));
  const addedProtected = naverPages.filter(p => p.clicks > 0 && !originalPaths.has(pagePath(p.item))).map(p => ({ page_path: pagePath(p.item), protection: "ADDITIONAL_NAVER_OBSERVED_PROTECTION", evidence: "NAVER_USER_CONFIRMED_2026-08-06_2026-11-03", clicks: p.clicks, impressions: p.impressions }));
  const protectedUnion = [...originalProtected, ...addedProtected], protectedPaths = new Set(protectedUnion.map(p => p.page_path));
  const gscMonthly = [], pageObservations = [], queryObservations = [], deviceRows = [], countryRows = [];
  for (const [month, m] of Object.entries(gsc).sort(([a],[b]) => a.localeCompare(b))) {
    const byDataset = Object.fromEntries(Object.entries(m.datasets).map(([ds, rows]) => [ds, aggregate(rows)]));
    gscMonthly.push({ month, start: m.metadata.start, end: m.metadata.end, ...byDataset.daily, clicks_per_day: byDataset.daily.clicks / byDataset.daily.rows, impressions_per_day: byDataset.daily.impressions / byDataset.daily.rows, page_impressions: byDataset.pages.impressions, query_impressions: byDataset.queries.impressions, metadata_status: "PROPERTY_UNVERIFIED_WEB_DATE_VERIFIED", ...Object.fromEntries(Object.entries(byDataset).map(([ds,v]) => [ds + "_rows", v.rows])) });
    pageObservations.push(...m.datasets.pages.map(r => ({ month, ...r, page_type: pageType(r.page), protected: protectedPaths.has(r.page_path), original_protected: originalPaths.has(r.page_path) })));
    queryObservations.push(...m.datasets.queries.map(r => ({ month, ...r })));
    deviceRows.push(...m.datasets.devices.map(r => ({ month, ...r }))); countryRows.push(...m.datasets.countries.map(r => ({ month, ...r })));
  }
  const pagePaths = new Set([...protectedPaths, ...pageObservations.map(r => r.page_path)]);
  const recovery = [...pagePaths].map(p => {
    const n = naverPages.find(r => pagePath(r.item) === p), out = { page_path: p, page_type: pageType(p), original_protected: originalPaths.has(p), protected: protectedPaths.has(p), naver_clicks: n?.clicks ?? null, naver_impressions: n?.impressions ?? null, naver_ctr: n?.ctr ?? null, naver_status: n ? "OBSERVED_90_DAY_TOP30_ROW" : "NOT_IN_TOP_N", naver_start: metadata.naverTop30.start, naver_end: metadata.naverTop30.end };
    for (const mo of ["2026-08","2026-09","2026-10"]) { const r = pageObservations.find(x => x.month === mo && x.page_path === p); out[mo + "_clicks"] = r?.clicks ?? null; out[mo + "_impressions"] = r?.impressions ?? null; out[mo + "_position"] = r?.position ?? null; out[mo + "_status"] = r ? r.metric_status : "NOT_IN_EXPORTED_ROWS"; }
    return out;
  });
  const augMean = naverMonthly[0].impressions_per_day;
  const r7 = rolling(naverDaily,7), r28 = rolling(naverDaily,28);
  const sustained = naverDaily.find((r,i) => naverDaily.slice(i,i+7).length === 7 && naverDaily.slice(i,i+7).every(x => x.impressions < 0.7 * augMean));
  const clickLow = r7.find(r => r.complete_window && r.clicks_per_day < 0.7 * naverMonthly[0].clicks_per_day);
  const ownership = JSON.parse(fs.readFileSync(path.resolve(ROOT, data.config.sources.ownership),"utf8"));
  const ownerMap = new Map(ownership.rows.map(r => [r.primaryQuery.normalize("NFC"),r.url]));
  const mappedQueries = naverQueries.map(r => ({ ...r, intended_owner_if_exact_match: ownerMap.get(r.query.normalize("NFC")) || null, observed_url: null, joint_data_status: "QUERY_URL_JOINT_DATA_MISSING" }));
  const growth = recovery.map(r => {
    const imp = r["2026-10_impressions"], pos = r["2026-10_position"], clicks = r["2026-10_clicks"], prev = r["2026-08_impressions"];
    const labels = [r.protected ? "PROTECTED_NAVER" : "NON_PROTECTED_OBSERVED", "CURRENT_INDEX_STATE_UNKNOWN"];
    if (imp != null && clicks === 0) labels.push(imp < 100 ? "LOW_SAMPLE_ZERO_CLICKS" : "ZERO_CLICKS_REVIEW");
    if (imp != null && pos >= 20) labels.push("LOW_OBSERVED_POSITION");
    if (imp != null && prev != null && imp > prev) labels.push("PAGE_IMPRESSIONS_UP_AUG_TO_OCT_NOT_QUERY_CONTROLLED");
    if (r.page_type === "APARTMENT_EXPECTED_NOINDEX") labels.push("PRESERVE_NOINDEX_NO_GROWTH_TARGET");
    return { ...r, classifications: labels.join("|") };
  });
  const topData = naverPages.map(r => ({ ...r, protected: protectedPaths.has(pagePath(r.item)), original_protected: originalPaths.has(pagePath(r.item)), page_type: pageType(r.item), period_start: metadata.naverTop30.start, period_end: metadata.naverTop30.end }));
  saveCsv(`${runDir}/naver-daily.csv`, naverDaily);
  saveCsv(`${runDir}/naver-monthly-observed.csv`, naverMonthly);
  saveCsv(`${runDir}/naver-window-observations.csv`, changes);
  saveCsv(`${runDir}/naver-window-changes.csv`, comparisons);
  saveCsv(`${runDir}/naver-rolling-7.csv`, r7); saveCsv(`${runDir}/naver-rolling-28.csv`,r28);
  saveCsv(`${runDir}/naver-top30-pages.csv`, topData); saveCsv(`${runDir}/naver-top30-queries.csv`,mappedQueries);
  saveCsv(`${runDir}/naver-query-families.csv`,group(naverQueries,"family"));
  saveCsv(`${runDir}/protected-url-registry-expanded.csv`,protectedUnion);
  saveCsv(`${runDir}/protected-url-recovery.csv`, recovery.filter(r => r.protected));
  saveCsv(`${runDir}/gsc-monthly.csv`,gscMonthly); saveCsv(`${runDir}/gsc-pages.csv`,pageObservations);saveCsv(`${runDir}/gsc-queries.csv`,queryObservations);
  saveCsv(`${runDir}/gsc-devices.csv`,deviceRows);saveCsv(`${runDir}/gsc-countries.csv`,countryRows);
  const gscDaily = Object.entries(gsc).flatMap(([month,m]) => m.datasets.daily.map(r => ({month,...r}))); saveCsv(`${runDir}/gsc-daily.csv`,gscDaily);
  saveCsv(`${runDir}/gsc-languages.csv`,Object.keys(gsc).flatMap(month => group(pageObservations.filter(r=>r.month===month),"locale").map(r=>({month,...r}))));
  saveCsv(`${runDir}/gsc-query-brand.csv`,Object.keys(gsc).flatMap(month => group(queryObservations.filter(r=>r.month===month),"brand").map(r=>({month,...r}))));
  saveCsv(`${runDir}/google-growth-classification.csv`,growth);
  saveCsv(`${runDir}/source-inventory.csv`,inventory.map(r=>({...r,sheets:r.sheets?JSON.stringify(r.sheets):null})));
  const selected = imports.map(m=>m.importId), baseline = data.snapshot(selected);
  const summary = { asOfDate: "2026-11-04", verdict: "PARTIAL_ANALYSIS_WITH_DATA_GAPS", runDir, baseline: baseline.snapshot, gscMonthly, naverMonthly, naverComparisons: comparisons, naverTotal: aggregate(naverDaily), naverTop30Pages: aggregate(naverPages), naverTop30Queries: aggregate(naverQueries), gscTotal: aggregate(gscDaily), sourceFiles: inventory.length, ignoredLockFiles: inventory.filter(x=>x.status==="SKIPPED_NOT_DATA").length, gscPerformanceImports: imports.filter(x=>x.engine==="gsc").length, naverImports: imports.filter(x=>x.engine==="naver").length, originalProtected:33, additionalProtected:addedProtected.length, protectedUnion:protectedUnion.length, ownershipRows:80, exactOwnershipQueryMatches:mappedQueries.filter(r=>r.intended_owner_if_exact_match).length, sustainedDailyImpressionsBelow70PctAugMeanFrom:sustained?.date||null, first7DayClicksBelow70PctAugMeanFrom:clickLow?.date||null,
    sourceCoverage: { gscBaseDimensions: "15/15 actual monthly exports", gscPageQuery:"0/3 months",naverDailyDates:`${naverDaily.length}/90 observed dates`,naverTop30Tables:"2/2 imported; period user confirmed; device filter unknown",latestIndexing:"MISSING_DATA",gscProperty:"PROPERTY_UNVERIFIED",gscAndNaverFinality:"NOT_EXPORTED_OR_API_VERIFIED",noQueryUrlJoin:true }, imports: imports.map(m=>({id:m.importId,engine:m.engine,dataset:m.dataset,start:m.start,end:m.end,rows:m.rowCount})),inventory };
  put(`${runDir}/analysis-summary.json`,summary);
  console.log(JSON.stringify(summary,null,2)); return summary;
}
if(require.main===module){try{run();}catch(e){console.error(JSON.stringify({status:"FAIL",code:e.message}));process.exitCode=1;}}
module.exports={classifyHeader,filterMetadata,aggregate,windows,change,queryFamily,pageType,run};
