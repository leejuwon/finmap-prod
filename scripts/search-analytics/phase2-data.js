#!/usr/bin/env node
"use strict";

// Export-only companion to run.js. It never calls a search engine or changes runtime SEO.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const matter = require("gray-matter");
const ROOT = path.resolve(__dirname, "../..");
const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config/search-analytics/phase2-collection.json"), "utf8"));
const OUT = path.resolve(ROOT, config.outputRoot);
const sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
const read = (p) => fs.readFileSync(path.resolve(ROOT, p));
const json = (p) => JSON.parse(read(p).toString("utf8"));
const fail = (code) => { throw new Error(code); };
const key = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[\s_()（）%]/g, "");
const aliases = {
  date: ["date", "날짜", "일자"], page: ["page", "pages", "top pages", "url", "인기 페이지", "페이지", "검색웹문서", "노출 페이지"],
  query: ["query", "queries", "top queries", "keyword", "검색어", "인기 검색어", "검색키워드", "검색 키워드"],
  device: ["device", "devices", "기기"], country: ["country", "countries", "국가"],
  clicks: ["clicks", "클릭", "클릭수", "클릭 수"], impressions: ["impressions", "노출", "노출수", "노출 수"],
  ctr: ["ctr", "ctr(%)", "클릭률", "평균 ctr"], position: ["position", "average position", "게재 순위", "평균 게재순위", "평균 순위"]
};
const HEADERS = ["import_id", "engine", "property", "dataset", "period_start", "period_end", "search_type", "filter_scope", "evidence_type", "finality", "coverage", "date", "page", "page_path", "query", "country", "device", "locale", "brand", "clicks", "impressions", "ctr", "reported_ctr", "position", "metric_status", "warnings"];

function writeOnce(relative, data) {
  const full = path.resolve(OUT, relative);
  if (!full.startsWith(OUT + path.sep)) fail("OUTPUT_OUTSIDE_PHASE2_DIRECTORY");
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data, "utf8");
  if (fs.existsSync(full)) {
    if (!fs.readFileSync(full).equals(buffer)) fail("REFUSE_OVERWRITE_EXISTING_ARTIFACT");
    return full;
  }
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, buffer, { flag: "wx" });
  return full;
}
const putJson = (p, value) => writeOnce(p, JSON.stringify(value, null, 2) + "\n");
const escapeCsv = (v) => v == null ? "" : /[",\r\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
function csv(rows, headers = HEADERS) {
  return [headers.join(","), ...rows.map(r => headers.map(h => escapeCsv(r[h])).join(","))].join("\n") + "\n";
}
function parseCsv(text) {
  const rows = []; let row = [], cell = "", quoted = false;
  const s = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') { if (quoted && s[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; }
    else if (c === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); if (row.some(x => x !== "")) rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (quoted) fail("UNTERMINATED_CSV_QUOTE");
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  if (!rows.length) fail("EMPTY_CSV");
  const headers = rows.shift().map(x => x.trim());
  if (new Set(headers).size !== headers.length) fail("DUPLICATE_CSV_HEADERS");
  if (rows.some(r => r.length !== headers.length)) fail("CSV_COLUMN_COUNT_MISMATCH");
  return { headers, cells: rows, records: rows.map(r => Object.fromEntries(headers.map((h, i) => [h, r[i]]))) };
}
function decode(buffer) {
  if (buffer[0] === 0xff && buffer[1] === 0xfe) return { text: new TextDecoder("utf-16le", { fatal: true }).decode(buffer), encoding: "UTF-16LE" };
  try { return { text: new TextDecoder("utf-8", { fatal: true }).decode(buffer), encoding: "UTF-8" }; }
  catch (_) { return { text: new TextDecoder("euc-kr", { fatal: true }).decode(buffer), encoding: "CP949/EUC-KR" }; }
}
function isoDate(value) {
  const s = String(value || "").trim();
  const m = s.match(/^(\d{4})[-./]\s*(\d{1,2})[-./]\s*(\d{1,2})\.?$/);
  if (!m) fail("DATE_MUST_INCLUDE_YEAR");
  const out = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  if (new Date(out + "T00:00:00Z").toISOString().slice(0, 10) !== out) fail("INVALID_CALENDAR_DATE");
  return out;
}
function dates(start, end) {
  const result = [];
  for (let t = Date.parse(start + "T00:00:00Z"); t <= Date.parse(end + "T00:00:00Z"); t += 86400000) result.push(new Date(t).toISOString().slice(0, 10));
  return result;
}
function number(value) {
  const s = String(value == null ? "" : value).trim();
  if (s === "" || s === "-") return null;
  const n = Number(s.replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0) fail("INVALID_NONNEGATIVE_METRIC");
  return n;
}
function column(headers, name) { return headers.find(h => aliases[name].some(a => key(a) === key(h))); }
function pageInfo(value) {
  const u = new URL(value, config.siteOrigin);
  if (!config.allowedHosts.includes(u.hostname) || !["http:", "https:"].includes(u.protocol) || u.username || u.password) fail("NON_FINMAP_PAGE_OR_FIXTURE");
  return { page: u.href, page_path: u.pathname + u.search, locale: /^\/en(?:\/|$)/.test(u.pathname) ? "en" : "ko" };
}
function brand(query) {
  if (!query) return "UNKNOWN";
  if (/\bsite:/i.test(query)) return "OPERATOR_QUERY";
  const f = json(config.sources.queryFamilies).families.find(x => x.id === "brand");
  const q = query.normalize("NFKC").toLowerCase();
  return [...f.koTerms, ...f.enTerms].some(t => q.includes(t.toLowerCase())) ? "BRAND" : "NON_BRAND";
}
function validateMeta(meta, asOfDate) {
  if (!["gsc", "naver"].includes(meta.engine) || !config.datasets.includes(meta.dataset)) fail("UNSUPPORTED_ENGINE_OR_DATASET");
  if (meta.engine === "gsc" && meta.searchType !== "web") fail("WEB_SEARCH_ONLY_IN_PHASE2_BASELINE");
  const undatedReference = meta.engine === "naver" && ["pages", "queries"].includes(meta.dataset) && meta.periodVerification === "PERIOD_UNVERIFIED" && meta.start == null && meta.end == null;
  if (!undatedReference) {
    meta.start = isoDate(meta.start); meta.end = isoDate(meta.end);
    if (meta.start > meta.end || meta.end > asOfDate) fail("INVALID_OR_FUTURE_PERIOD");
  }
  if (!["final", "unknown", "provisional"].includes(meta.finality)) fail("FINALITY_REQUIRED");
  if (!meta.filterScope) fail("DECLARE_FILTER_SCOPE");
  const unverifiedProperty = meta.property === "FINMAP_PROPERTY_UNVERIFIED" && meta.propertyVerification === "FINMAP_URLS_VERIFIED_PROPERTY_ID_NOT_EXPORTED";
  if (meta.property !== "sc-domain:finmaphub.com" && !(meta.historical && meta.property === "HISTORICAL_PROPERTY_UNVERIFIED") && !unverifiedProperty) {
    if (typeof meta.property !== "string" || !/^https?:\/\//.test(meta.property) || !meta.property.endsWith("/")) fail("EXACT_EXPORTED_PROPERTY_REQUIRED");
    const p = pageInfo(meta.property);
    if (new URL(p.page).search || new URL(p.page).hash) fail("INVALID_PROPERTY");
  }
  if (meta.engine === "naver" && !["daily", "pages", "queries"].includes(meta.dataset)) fail("NAVER_DIMENSION_NOT_PROVIDED");
  return meta;
}
function normalize(buffer, metadata, { asOfDate = config.asOfDate } = {}) {
  const meta = validateMeta({ searchType: "web", coverage: "EXPORTED_ROWS_LIMIT_UNKNOWN", historical: false, ...metadata }, asOfDate);
  const decoded = decode(buffer), parsed = parseCsv(decoded.text), cols = {};
  for (const n of Object.keys(aliases)) cols[n] = column(parsed.headers, n);
  for (const r of parsed.records) if (r.property && r.property !== meta.property) fail("PROPERTY_MISMATCH_OR_FIXTURE");
  let inputs = parsed.records, dateReconstructed = false;
  if (meta.engine === "gsc" && meta.pageFilter && !cols.page) {
    pageInfo(meta.pageFilter);
    if (!meta.filterScope.includes(meta.pageFilter)) fail("PAGE_FILTER_MUST_MATCH_DECLARED_FILTER_SCOPE");
    cols.page = "__declared_page_filter";
    inputs = inputs.map(r => ({ ...r, __declared_page_filter: meta.pageFilter }));
  }
  const wideDateHeader = cols.date === parsed.headers[0]
    && /^(?:\d{4}[-./])?\s*\d{1,2}[-./]\s*\d{1,2}\.?$/.test(parsed.headers[1] || "");
  if (meta.engine === "naver" && meta.dataset === "daily" && (!cols.date || wideDateHeader)) {
    const days = dates(meta.start, meta.end), labels = parsed.headers.slice(1);
    if (days.length !== labels.length) fail("WIDE_DATE_RANGE_LENGTH_MISMATCH");
    for (let i = 0; i < days.length; i++) {
      const [year, month, day] = days[i].split("-").map(Number);
      const label = labels[i].trim();
      if (/^\d{4}/.test(label)) { if (isoDate(label) !== days[i]) fail("WIDE_DATE_LABEL_MISMATCH"); }
      else if (![`${month}.${day}`, `${month}.${String(day).padStart(2, "0")}`].some(x => Number(x) === Number(label))) fail("WIDE_DATE_LABEL_MISMATCH");
      void year;
    }
    const clickRow = parsed.cells.find(r => aliases.clicks.some(a => key(a) === key(r[0])));
    const imprRow = parsed.cells.find(r => aliases.impressions.some(a => key(a) === key(r[0])));
    if (!clickRow || !imprRow) fail("WIDE_MISSING_METRIC_ROW");
    inputs = days.map((date, i) => ({ date, clicks: clickRow[i + 1], impressions: imprRow[i + 1] }));
    Object.assign(cols, { date: "date", clicks: "clicks", impressions: "impressions" }); dateReconstructed = true;
  }
  const required = ({ daily: ["date"], pages: ["page"], queries: ["query"], devices: ["device"], countries: ["country"], "page-query": ["page", "query"], "daily-pages": ["date", "page"], "daily-page-query": ["date", "page", "query"] })[meta.dataset];
  if ([...required, "clicks", "impressions"].some(n => !cols[n])) fail("MISSING_REQUIRED_COLUMNS");
  const seen = new Set();
  const rows = inputs.map(input => {
    const get = n => cols[n] ? input[cols[n]] : null;
    const date = cols.date ? isoDate(get("date")) : null;
    if (date && (date < meta.start || date > meta.end)) fail("ROW_DATE_OUTSIDE_DECLARED_PERIOD");
    if (required.some(n => String(get(n) || "").trim() === "")) fail("EMPTY_DIMENSION_KEY");
    const info = cols.page ? pageInfo(get("page")) : { page: null, page_path: null, locale: "UNKNOWN" };
    const query = cols.query ? String(get("query")).normalize("NFC") : null;
    const clicks = number(get("clicks")), impressions = number(get("impressions"));
    let reportedCtr = get("ctr"), ctr = null;
    if (reportedCtr != null && String(reportedCtr).trim() !== "") {
      const percent = meta.ctrUnit === "percent" || (meta.ctrUnit !== "ratio" && (String(reportedCtr).includes("%") || String(cols.ctr).includes("%")));
      reportedCtr = number(String(reportedCtr).replace(/%/g, ""));
      if (reportedCtr != null && percent) reportedCtr /= 100;
      if (reportedCtr > 1) fail("AMBIGUOUS_CTR_UNIT_USE_PERCENT_OPTION");
    } else reportedCtr = null;
    if (clicks != null && impressions != null && impressions > 0) ctr = clicks / impressions;
    const warnings = [];
    if (clicks != null && impressions != null && clicks > impressions) warnings.push("CLICKS_EXCEED_IMPRESSIONS_REVIEW");
    if (ctr != null && reportedCtr != null && Math.abs(ctr - reportedCtr) > 0.00051) warnings.push("CTR_SOURCE_DIFFERENCE");
    if (info.page && info.page !== config.siteOrigin + info.page_path) warnings.push("HOST_OR_PROTOCOL_VARIANT_REVIEW");
    if (info.page_path && /[?#]/.test(info.page_path)) warnings.push("QUERY_VARIANT_PRESERVED");
    const position = meta.engine === "naver" ? null : number(get("position"));
    if (meta.engine === "naver" && cols.position) warnings.push("NAVER_AVERAGE_POSITION_NOT_SUPPORTED");
    // GSC export can encode unavailable values as zero. Preserve the raw file,
    // but never treat position=0 as an actual rank or impressions=0 as confirmed visibility.
    if (position === 0) warnings.push("EXPORTED_POSITION_ZERO_UNAVAILABLE");
    if (meta.engine === "gsc" && impressions === 0) warnings.push("GSC_ZERO_IMPRESSIONS_REQUIRE_UI_CONFIRMATION");
    const identity = JSON.stringify(required.map(n => n === "page" ? info.page : n === "query" ? query : n === "date" ? date : get(n)));
    if (seen.has(identity)) fail("DUPLICATE_DIMENSION_ROW"); seen.add(identity);
    return { import_id: null, engine: meta.engine, property: meta.property, dataset: meta.dataset, period_start: meta.start, period_end: meta.end, search_type: meta.searchType, filter_scope: meta.filterScope,
      evidence_type: meta.historical ? "HISTORICAL_REAL_EXPORT" : "USER_PROVIDED_EXPORT", finality: meta.finality, coverage: meta.coverage, date, ...info, query, country: get("country"), device: get("device"), brand: brand(query), clicks, impressions, ctr, reported_ctr: reportedCtr, position: position === 0 ? null : position,
      metric_status: clicks == null || impressions == null ? "MISSING_METRIC" : impressions === 0 ? (meta.engine === "gsc" ? "EXPORTED_ZERO_IMPRESSIONS_UNVERIFIED" : "OBSERVED_ZERO_IMPRESSIONS") : clicks === 0 ? "OBSERVED_ZERO_CLICKS" : "OBSERVED", warnings: warnings.join("|") };
  });
  return { meta, rows, encoding: decoded.encoding, dateReconstructed, headers: parsed.headers, missingCalendarDates: meta.dataset === "daily" ? dates(meta.start, meta.end).filter(d => !rows.some(r => r.date === d)) : [] };
}
function importCsv(input, metadata) {
  if (path.extname(input).toLowerCase() !== ".csv" || /(?:fixture|template)/i.test(path.basename(input))) fail("ONLY_REAL_CSV_EXPORTS_ALLOWED");
  const buffer = fs.readFileSync(path.resolve(ROOT, input)), result = normalize(buffer, metadata);
  const importId = sha(Buffer.concat([buffer, Buffer.from(JSON.stringify(result.meta))])).slice(0, 24);
  const periodDirectory = result.meta.start && result.meta.end ? `${result.meta.start}_${result.meta.end}` : "PERIOD_UNVERIFIED";
  const rel = `${result.meta.engine}/${periodDirectory}/${result.meta.dataset}/${importId}`;
  const manifestPath = `manifests/imports/${importId}.json`;
  if (fs.existsSync(path.join(OUT, manifestPath))) return { ...json(path.join(OUT, manifestPath)), alreadyImported: true };
  result.rows.forEach(r => { r.import_id = importId; });
  const raw = `raw/imports/${rel}/export.csv`, normalized = `normalized/imports/${rel}/rows.csv`;
  const manifest = { importId, ...result.meta, sourceFileName: path.basename(input), sourceSha256: sha(buffer), raw, normalized, rowCount: result.rows.length, encoding: result.encoding, dateReconstructed: result.dateReconstructed, missingCalendarDates: result.missingCalendarDates,
    status: "IMPORTED_WITH_DECLARED_METADATA", importedAt: new Date().toISOString(), apiVerified: false, finalityVerifiedByApi: false, warnings: ["EXPORTED_ROWS_MAY_OMIT_ANONYMOUS_OR_LOW_VOLUME_QUERIES", "NO_ZERO_FILL", "SOURCE_PERIOD_AND_FILTERS_ARE_USER_DECLARED"] };
  writeOnce(raw, buffer); writeOnce(normalized, csv(result.rows)); putJson(manifestPath, manifest);
  return manifest;
}
function allFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? allFiles(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
function imports() { return allFiles(path.join(OUT, "manifests/imports")).filter(f => f.endsWith(".json")).map(f => json(f)); }
function normalizedRows(m) {
  return parseCsv(read(path.join(OUT, m.normalized)).toString("utf8")).records.map(r => ({ ...r, clicks: number(r.clicks), impressions: number(r.impressions), ctr: number(r.ctr), position: number(r.position) }));
}
function protectedUrls() {
  const md = read(config.sources.phase1 + "/06-cross-engine-risk-matrix.md").toString("utf8");
  const top = [...md.matchAll(/^\| (\/[^ ]*) \| (\d+) \| ([\d,]+) \| PROTECTED_URL/gm)].map(m => ({ page_path: m[1], protection: "PROTECTED_URL", evidence: "NAVER_HISTORICAL_TOP30", historical_clicks: Number(m[2]), historical_impressions: Number(m[3].replace(/,/g, "")) }));
  if (top.length !== 30) fail("PHASE1_TOP30_CHANGED_REVIEW_REQUIRED");
  const extra = ["/tools/mortgage-loan-calculator", "/tools/home-buying-budget-calculator", "/"];
  extra.forEach(p => { if (!md.includes(`| ${p} |`)) fail("PHASE1_ADDITIONAL_PROTECTION_MISSING"); });
  const rows = [...top, ...extra.map(p => ({ page_path: p, protection: "PROTECTED_URL", evidence: p === "/" ? "GSC_JULY_OBSERVED_CLICK" : "NAVER_SEPTEMBER_ROLLING_OBSERVATION", historical_clicks: null, historical_impressions: null }))];
  if (new Set(rows.map(r => r.page_path)).size !== 33) fail("PROTECTED_URL_COUNT_CHANGED");
  return rows;
}
function indexingState(coverage) {
  return ({ INDEXED: "INDEXED", CRAWLED_NOT_INDEXED: "CRAWLED_NOT_INDEXED", DISCOVERED_NOT_INDEXED: "DISCOVERED_NOT_INDEXED", CANONICAL_ALTERNATE: "CANONICAL_ALTERNATE", INTENTIONAL_NOINDEX: "INTENTIONAL_NOINDEX", CHECK_REQUIRED: "CHECK_REQUIRED" })[coverage] || "CHECK_REQUIRED";
}
function importInspection(input) {
  if (path.extname(input).toLowerCase() !== ".csv") fail("INSPECTION_CSV_REQUIRED");
  const buffer = read(input), parsed = parseCsv(decode(buffer).text);
  const required = ["url", "checked_at", "current_state", "evidence_source"];
  if (required.some(h => !parsed.headers.includes(h))) fail("INSPECTION_COLUMNS_MISSING");
  const seen = new Set();
  const rows = parsed.records.map(r => {
    const p = pageInfo(r.url);
    if (seen.has(p.page)) fail("DUPLICATE_INSPECTION_URL"); seen.add(p.page);
    if (indexingState(r.current_state) !== r.current_state || r.current_state === "CHECK_REQUIRED") fail("INSPECTION_STATE_REQUIRES_EXPLICIT_EVIDENCE");
    if (!["GSC_URL_INSPECTION", "GSC_PAGE_INDEXING_EXPORT"].includes(r.evidence_source)) fail("UNSUPPORTED_INDEXING_EVIDENCE_SOURCE");
    if (Number.isNaN(Date.parse(r.checked_at)) || Date.parse(r.checked_at) > Date.now() + 300000) fail("INSPECTION_CHECKED_AT_REQUIRED_OR_FUTURE");
    if (r.google_canonical) {
      const canonical = new URL(r.google_canonical);
      if (!["https:", "http:"].includes(canonical.protocol) || canonical.username || canonical.password) fail("INVALID_GOOGLE_CANONICAL_EVIDENCE");
    }
    return { ...r, url: p.page, checked_at: new Date(r.checked_at).toISOString() };
  });
  if (!rows.length) fail("NO_CONFIRMED_INSPECTION_ROWS");
  const id = sha(buffer).slice(0, 24), raw = `raw/inspection/${id}/export.csv`, normalized = `normalized/inspection/${id}/rows.csv`;
  writeOnce(raw, buffer); writeOnce(normalized, csv(rows, parsed.headers));
  putJson(`manifests/inspection/${id}.json`, { id, raw, normalized, rowCount: rows.length, sourceSha256: sha(buffer), evidence: "USER_PROVIDED_NOT_API_VERIFIED" });
  return { id, rowCount: rows.length };
}
function observations() {
  const map = new Map();
  for (const file of allFiles(path.join(OUT, "manifests/inspection"))) {
    const m = json(file);
    for (const r of parseCsv(read(path.join(OUT, m.normalized)).toString("utf8")).records) {
      const prev = map.get(r.url);
      if (!prev || Date.parse(r.checked_at) > Date.parse(prev.checked_at)) map.set(r.url, r);
      else if (r.checked_at === prev.checked_at && JSON.stringify(r) !== JSON.stringify(prev)) map.set(r.url, { ...r, current_state: "CHECK_REQUIRED", evidence_source: "CONFLICTING_OBSERVATIONS" });
    }
  }
  return map;
}
function classifyGoogle({ current, previous, indexed, protectedNaver, newPost, days, comparable }) {
  const tags = [];
  if (protectedNaver) tags.push("PROTECTED_NAVER"); if (newPost) tags.push("NEW_POST_CANDIDATE");
  const threshold = json(config.sources.thresholds).lowSample.impressions;
  if (!current || current.impressions == null || current.clicks == null) return [...tags, "MISSING_DATA"];
  if (indexed && days >= config.classification.indexedLowImpressionsMinDays && current.impressions < threshold) tags.push("INDEXED_LOW_IMPRESSIONS");
  if (current.impressions > 0 && current.clicks === 0) tags.push(current.impressions < threshold ? "LOW_SAMPLE_ZERO_CLICKS" : "ZERO_CLICKS_REVIEW_QUERY_AND_POSITION");
  if (comparable && previous && current.impressions >= threshold && previous.impressions >= threshold && current.impressions > previous.impressions && current.position != null && previous.position != null && current.position < previous.position) tags.push("IMPROVING_OBSERVED_NOT_CAUSAL");
  return tags.length ? tags : ["OBSERVED_REQUIRES_CONTEXT"];
}
function pageMetric(engine, period, url, catalog) {
  const candidates = catalog.filter(m => !m.historical && m.engine === engine && m.dataset === "pages" && m.start === period.start && (period.end == null || m.end === period.end));
  if (!candidates.length) {
    const daily = catalog.filter(m => !m.historical && m.engine === engine && m.dataset === "daily-pages" && m.start <= period.start && period.end && m.end >= period.end && normalizedRows(m).some(r => r.page === config.siteOrigin + url));
    if (daily.length === 1) return dailyMetric(daily[0], period, url);
    return { status: daily.length > 1 ? "AMBIGUOUS_MULTIPLE_EXPORTS" : "MISSING_DATA", clicks: null, impressions: null, ctr: null, position: null };
  }
  if (candidates.length !== 1) return { status: "AMBIGUOUS_MULTIPLE_EXPORTS", clicks: null, impressions: null, ctr: null, position: null };
  const m = candidates[0], row = normalizedRows(m).find(r => r.page === config.siteOrigin + url);
  if (!row) return { status: "NOT_IN_EXPORTED_ROWS", import_id: m.importId, clicks: null, impressions: null, ctr: null, position: null };
  return { status: m.finality === "final" ? row.metric_status : "FINALITY_NOT_CONFIRMED", import_id: m.importId, actual_end: m.end, clicks: row.clicks, impressions: row.impressions, ctr: row.ctr, position: row.position, property: m.property, filter_scope: m.filterScope, finality: m.finality, search_type: m.searchType };
}
function dailyMetric(manifest, period, pagePath) {
  const rows = normalizedRows(manifest).filter(r => r.date >= period.start && r.date <= period.end && (!pagePath || r.page === config.siteOrigin + pagePath));
  const complete = dates(period.start, period.end).every(d => rows.some(r => r.date === d)) && rows.every(r => r.clicks != null && r.impressions != null);
  const impressions = rows.reduce((s, r) => s + (r.impressions || 0), 0), clicks = rows.reduce((s, r) => s + (r.clicks || 0), 0);
  const positionKnown = rows.every(r => r.impressions === 0 || r.position != null);
  return { status: !complete ? "PARTIAL_DAILY_ROWS" : manifest.finality !== "final" ? "FINALITY_NOT_CONFIRMED" : rows.some(r => r.metric_status === "EXPORTED_ZERO_IMPRESSIONS_UNVERIFIED") ? "EXPORTED_ZERO_IMPRESSIONS_UNVERIFIED" : "OBSERVED_AGGREGATE", clicks: rows.length ? clicks : null, impressions: rows.length ? impressions : null, ctr: impressions ? clicks / impressions : null,
    position: impressions && positionKnown ? rows.reduce((s, r) => s + (r.position || 0) * r.impressions, 0) / impressions : null, observed_days: new Set(rows.map(r => r.date)).size, expected_days: dates(period.start, period.end).length,
    import_id: manifest.importId, actual_end: period.end, property: manifest.property, filter_scope: manifest.filterScope, finality: manifest.finality, search_type: manifest.searchType };
}
function snapshot(selectedIds = []) {
  const stamp = new Date().toISOString().replace(/[-:.]/g, "") + "-" + crypto.randomBytes(3).toString("hex"), rel = "baselines/" + stamp;
  const available = imports();
  if (selectedIds.some(id => !available.some(m => m.importId === id && !m.historical))) fail("UNKNOWN_OR_HISTORICAL_IMPORT_SELECTION");
  const catalog = available.filter(m => m.historical || !selectedIds.length || selectedIds.includes(m.importId)), protectedList = protectedUrls(), ownership = json(config.sources.ownership);
  if (ownership.rows.length !== 80) fail("MONITORING_MAP_COUNT_CHANGED");
  const preserved = parseCsv(read(config.sources.indexing).toString("utf8")).records, latest = observations();
  const indexing = preserved.map(r => {
    const now = latest.get(new URL(r.url, config.siteOrigin).href);
    return { url: r.url, locale: r.locale, historical_date: "2026-08-14", historical_reason: r.gsc_reason, historical_desired_index: r.desired_index, policy_expected: /\/apt\//.test(r.url) ? "EXPECTED_NOINDEX" : r.desired_index, current_state: now?.current_state || "CHECK_REQUIRED", checked_at: now?.checked_at || null, evidence_source: now?.evidence_source || "MISSING_DATA", google_canonical: now?.google_canonical || null, last_crawl_time: now?.last_crawl_time || null, policy_conflict: /\/apt\//.test(r.url) && now?.current_state === "INDEXED" ? "REVIEW_POLICY_STATE_DIFFERENCE" : null };
  });
  const performance = [];
  for (const period of [...config.periods.map(p => ({ ...p, kind: "monthly" })), ...config.comparisonWindows.map(p => ({ ...p, kind: "change-window" }))]) for (const engine of ["gsc", "naver"]) for (const p of protectedList) performance.push({ period_id: period.id, period_kind: period.kind, requested_start: period.start, requested_end: period.end || "LATEST_PROVIDER_FINAL_DATE_REQUIRED", engine, page_path: p.page_path, protection: p.protection, deployment_date: null, ...pageMetric(engine, period, p.page_path, catalog) });
  const historical = catalog.filter(m => m.historical && m.dataset === "pages").flatMap(m => normalizedRows(m).filter(r => protectedList.some(p => config.siteOrigin + p.page_path === r.page)).map(r => ({ ...r, coverage_note: "HISTORICAL_EXPORTED_ROW_NOT_CURRENT_BASELINE" })));
  const sitePerformance = config.periods.flatMap(period => ["gsc", "naver"].map(engine => {
    const c = catalog.filter(m => !m.historical && m.engine === engine && m.dataset === "daily" && m.start <= period.start && m.end >= (period.end || period.start));
    return { period_id: period.id, engine, ...(!c.length ? { status: "MISSING_DATA" } : c.length > 1 ? { status: "AMBIGUOUS_MULTIPLE_EXPORTS" } : dailyMetric(c[0], { ...period, end: period.end || c[0].end })) };
  }));
  const ownerMap = new Map(ownership.rows.map(r => [r.primaryQuery.normalize("NFC"), r.url]));
  const queryMapping = catalog.filter(m => !m.historical && ["queries", "page-query", "daily-page-query"].includes(m.dataset)).flatMap(m => normalizedRows(m).map(r => ({ ...r, expected_owner: ownerMap.get(r.query) || "NOT_IN_EXACT_MONITORING_QUERY_MAP", observed_owner_status: r.page ? (ownerMap.has(r.query) ? (config.siteOrigin + ownerMap.get(r.query) === r.page ? "EXPECTED_OWNER_OBSERVED" : "OWNER_DIFFERENCE_REQUIRES_REVIEW") : "QUERY_NOT_MAPPED") : "QUERY_URL_JOINT_DATA_MISSING" })));
  const posts = allFiles(path.join(ROOT, "content/posts")).filter(f => /\.mdx?$/.test(f)).map(f => {
    const m = f.replace(/\\/g, "/").match(/\/posts\/([^/]+)\/(ko|en)\/([^/]+)\.mdx?$/); if (!m) return null;
    const fm = matter(fs.readFileSync(f, "utf8")).data;
    return { page_path: `${m[2] === "en" ? "/en" : ""}/posts/${m[1]}/${m[3]}`, locale: m[2], date_published: String(fm.datePublished), new_post: String(fm.datePublished).startsWith("2026-10-") };
  }).filter(Boolean);
  const growth = [...new Map([...posts, ...protectedList.map(p => ({ page_path: p.page_path, locale: /^\/en\//.test(p.page_path) ? "en" : "ko", new_post: false }))].map(p => [p.page_path, p])).values()].map(p => {
    const current = pageMetric("gsc", config.periods[2], p.page_path, catalog), now = latest.get(config.siteOrigin + p.page_path);
    return { page_path: p.page_path, locale: p.locale, new_post: p.new_post, current_index_state: now?.current_state || "CHECK_REQUIRED", baseline_period: "2026-10", ...current, classifications: classifyGoogle({ current: current.import_id && current.impressions != null ? current : null, indexed: now?.current_state === "INDEXED", protectedNaver: protectedList.some(x => x.page_path === p.page_path && x.evidence !== "GSC_JULY_OBSERVED_CLICK"), newPost: p.new_post, days: 31, comparable: false }).join("|") };
  });
  const targets = new Map();
  preserved.filter(r => r.desired_index === "INTENDED_INDEX").forEach(r => targets.set(r.url, { url: r.url, reason: "HISTORICAL_INTENDED_INDEX_RECHECK", priority: r.priority }));
  for (const p of [...protectedList, ...posts.filter(r => r.new_post)]) if (!/\/apt\//.test(p.page_path)) {
    const url = config.siteOrigin + p.page_path; if (!targets.has(url)) targets.set(url, { url, reason: p.new_post ? "NEW_POST_CURRENT_STATE_REQUIRED" : "PROTECTED_URL_CURRENT_STATE_REQUIRED", priority: "P1" });
  }
  const headers = rows => rows.length ? [...new Set(rows.flatMap(r => Object.keys(r)))] : [];
  writeOnce(`${rel}/protected-url-registry.csv`, csv(protectedList, headers(protectedList)));
  writeOnce(`${rel}/protected-url-performance.csv`, csv(performance, headers(performance)));
  writeOnce(`${rel}/protected-url-historical-observations.csv`, csv(historical, headers(historical)));
  putJson(`${rel}/query-ownership-preserved.json`, ownership);
  writeOnce(`${rel}/query-ownership-observations.csv`, csv(queryMapping, [...HEADERS, "expected_owner", "observed_owner_status"]));
  writeOnce(`${rel}/google-indexing-baseline.csv`, csv(indexing, headers(indexing)));
  writeOnce(`${rel}/google-inspection-targets.csv`, csv([...targets.values()], ["url", "reason", "priority"]));
  writeOnce(`${rel}/google-growth-classification.csv`, csv(growth, headers(growth)));
  const comparisons = growth.map(p => {
    const before = config.comparisonWindows.find(w => w.id === "before-sep03"), after = config.comparisonWindows.find(w => w.id === "after-sep17");
    const a = pageMetric("gsc", after, p.page_path, catalog), b = pageMetric("gsc", before, p.page_path, catalog);
    const observed = r => r.status === "OBSERVED" || r.status === "OBSERVED_AGGREGATE" || r.status === "OBSERVED_ZERO_CLICKS";
    const comparable = observed(a) && observed(b) && a.property === b.property && a.filter_scope === b.filter_scope && a.search_type === b.search_type && dates(before.start, before.end).length === dates(after.start, after.end).length;
    return { page_path: p.page_path, previous_window: before.id, current_window: after.id, previous_status: b.status, current_status: a.status, previous_clicks: b.clicks, current_clicks: a.clicks, previous_impressions: b.impressions, current_impressions: a.impressions, previous_position: b.position, current_position: a.position, comparable, classifications: classifyGoogle({ current: observed(a) ? a : null, previous: observed(b) ? b : null, comparable }).join("|") };
  });
  writeOnce(`${rel}/google-comparison-observations.csv`, csv(comparisons, headers(comparisons)));
  writeOnce(`${rel}/site-daily-period-baseline.csv`, csv(sitePerformance, ["period_id", "engine", "status", "clicks", "impressions", "ctr", "position", "observed_days", "expected_days", "import_id", "property", "filter_scope", "finality"]));
  putJson(`${rel}/change-window-plan.json`, { windows: config.comparisonWindows, changes: config.changes, warning: "COMMIT_DATES_ARE_NOT_DEPLOYMENT_OR_RECRAWL_DATES; DO_NOT_ADD_OVERLAPPING_WINDOWS" });
  const summary = { asOfDate: config.asOfDate, overallVerdict: catalog.some(m => !m.historical) ? "PARTIAL_ANALYSIS_WITH_DATA_GAPS" : "EXTERNAL_DATA_REQUIRED", setupStatus: "DATA_COLLECTION_SETUP_READY", inputPreference: config.inputPreference, snapshot: rel,
    historicalImports: catalog.filter(m => m.historical).length, currentImports: catalog.filter(m => !m.historical).length, selectedImportIds: selectedIds, protectedUrls: protectedList.length, ownershipRows: ownership.rows.length, indexingHistoricalRows: indexing.length, historicalIntendedIndexRows: preserved.filter(r => r.desired_index === "INTENDED_INDEX").length, indexingCurrentConfirmedRows: indexing.filter(r => r.current_state !== "CHECK_REQUIRED").length, newPostUrls: posts.filter(p => p.new_post).length,
    latestFinalDate: Object.fromEntries(["gsc", "naver"].map(engine => [engine, catalog.filter(m => !m.historical && m.engine === engine && m.finality === "final").map(m => m.end).sort().at(-1) || null])), protectedPerformanceMissingRows: performance.filter(r => r.status === "MISSING_DATA").length, protectedPerformanceRows: performance.length, imports: catalog.map(m => ({ importId: m.importId, engine: m.engine, dataset: m.dataset, start: m.start, end: m.end, historical: m.historical, rowCount: m.rowCount })), phase2bReady: false,
    phase2bStatus: catalog.some(m => !m.historical) ? "PARTIAL_ANALYSIS_WITH_DATA_GAPS" : "EXTERNAL_DATA_REQUIRED" };
  putJson(`${rel}/summary.json`, summary);
  return summary;
}
function readiness() {
  const env = { ...process.env }, envFiles = [];
  for (const f of [".env.search.local", ".env.search"]) {
    const exists = fs.existsSync(path.join(ROOT, f)); envFiles.push({ file: f, exists });
    if (exists) for (const [k, v] of Object.entries(require("dotenv").parse(read(f)))) if (!(k in env)) env[k] = v;
  }
  const configured = Boolean(env.GOOGLE_APPLICATION_CREDENTIALS), credentialFileExists = configured && fs.existsSync(env.GOOGLE_APPLICATION_CREDENTIALS);
  const properties = String(env.GSC_PROPERTIES || "").split(",").map(x => x.trim()).filter(Boolean);
  return { inputPreference: config.inputPreference, credentialConfigured: configured, credentialFileExists, propertiesConfigured: properties.length > 0, propertyCount: properties.length, permissionCheck: "NOT_VERIFIED_NO_API_CALL", availableSitesVerified: false, apiFetchStatus: !configured || !properties.length ? "EXTERNAL_CREDENTIAL_SETUP_REQUIRED" : "CONFIGURED_NOT_PERMISSION_VERIFIED", packageAvailable: Boolean(require.resolve("googleapis")), envFiles };
}
function prepare() {
  const history = [
    ["naver", "daily", "2026-04-23", "2026-07-19", "reports/search-performance-input/naver-daily-2026-04-23_2026-07-19.csv"],
    ["naver", "pages", "2026-04-23", "2026-07-19", "reports/search-performance-input/naver-pages-top30-2026-04-23_2026-07-19.csv"],
    ["naver", "queries", "2026-04-23", "2026-07-19", "reports/search-performance-input/naver-queries-top30-2026-04-23_2026-07-19.csv"],
    ["gsc", "daily", "2026-06-17", "2026-07-19", "reports/search-performance-input/gsc-daily-2026-04-23_2026-07-19.csv"],
    ["gsc", "pages", "2026-04-23", "2026-07-19", "reports/search-performance-input/gsc-pages-2026-04-23_2026-07-19.csv"],
    ["gsc", "queries", "2026-04-23", "2026-07-19", "reports/search-performance-input/gsc-queries-2026-04-23_2026-07-19.csv"]
  ];
  for (const kind of ["pages", "queries"]) for (const period of [{ name: "previous", start: "2026-07-15", end: "2026-07-21" }, { name: "recent", start: "2026-07-22", end: "2026-07-28" }]) history.push(["gsc", kind, period.start, period.end, `reports/search-weekly-input/2026-07-22_2026-07-28/gsc-${period.name}-${kind}.csv`]);
  for (const [engine, dataset, start, end, file] of history) importCsv(file, { engine, dataset, start, end, property: "HISTORICAL_PROPERTY_UNVERIFIED", filterScope: "UNKNOWN_LEGACY_FILTERS", finality: "unknown", historical: true, coverage: engine === "naver" && dataset !== "daily" ? "TOP_30_EXPORTED_ROWS" : "EXPORTED_ROWS_LIMIT_UNKNOWN" });
  const plans = config.periods.flatMap(p => ["gsc", "naver"].flatMap(engine => (engine === "gsc" ? config.datasets.slice(0, 6) : ["daily", "pages", "queries"]).map(dataset => ({ engine, dataset, ...p, status: "MISSING_DATA", finality: "NOT_COLLECTED" }))));
  putJson("collection-plan.json", { asOfDate: config.asOfDate, inputPreference: config.inputPreference, datasets: plans, comparisonWindows: config.comparisonWindows, optionalDatasets: ["daily-pages", "daily-page-query"], indexing: "LATEST_URL_INSPECTION_OR_PAGE_INDEXING_EXPORT_REQUIRED" });
  putJson("readiness.json", readiness());
  putJson("source-integrity.json", Object.fromEntries(["01-executive-diagnosis.md", "02-historical-change-timeline.md", "03-technical-seo-audit.md", "04-naver-ranking-recovery.md", "05-google-indexing-growth.md", "06-cross-engine-risk-matrix.md", "07-prioritized-action-plan.md", "08-required-external-data.md"].map(f => [config.sources.phase1 + "/" + f, sha(read(config.sources.phase1 + "/" + f))])));
  writeOnce("templates/inspection-observations.csv", "url,checked_at,current_state,evidence_source,google_canonical,last_crawl_time,coverage_state\n");
  writeOnce("templates/export-register.csv", "engine,property,dataset,start,end,finality,filter_scope,search_type,provided_through,coverage,source_filename\n");
  return snapshot();
}
function args(argv) { return Object.fromEntries(argv.map(v => { const i = v.indexOf("="); return i < 0 ? [v.replace(/^--/, ""), true] : [v.slice(0, i).replace(/^--/, ""), v.slice(i + 1)]; })); }
function main() {
  const command = process.argv[2], a = args(process.argv.slice(3));
  if (a.fixture) fail("FIXTURES_FORBIDDEN_IN_PHASE2_IMPORTS");
  let result;
  if (command === "prepare") result = prepare();
  else if (command === "readiness") result = readiness();
  else if (command === "baseline") result = snapshot(String(a["select-import-ids"] || "").split(",").filter(Boolean));
  else if (command === "import") result = importCsv(a.input, { engine: a.engine, dataset: a.dataset, start: a.start, end: a.end, property: a.property, filterScope: a.filters, finality: a.finality || "unknown", searchType: a["search-type"] || "web", coverage: a.coverage || "EXPORTED_ROWS_LIMIT_UNKNOWN", ctrUnit: a["ctr-unit"] || "auto", ...(a["page-url"] ? { pageFilter: a["page-url"] } : {}) });
  else if (command === "import-inspection") result = importInspection(a.input);
  else result = { usage: ["node scripts/search-analytics/phase2-data.js prepare", "node scripts/search-analytics/phase2-data.js readiness", "node scripts/search-analytics/phase2-data.js import --engine=gsc --dataset=pages --start=YYYY-MM-DD --end=YYYY-MM-DD --property=EXACT_EXPORTED_PROPERTY --filters=none --finality=final --input=PATH.csv", "node scripts/search-analytics/phase2-data.js import-inspection --input=PATH.csv", "node scripts/search-analytics/phase2-data.js baseline"] };
  console.log(JSON.stringify(result, null, 2));
}
if (require.main === module) {
  try { main(); } catch (e) { console.error(JSON.stringify({ status: "FAIL", code: /^[A-Z0-9_]+$/.test(e.message) ? e.message : "INPUT_OR_FILESYSTEM_ERROR_REVIEW_LOCALLY" })); process.exitCode = 1; }
}
module.exports = { config, OUT, parseCsv, decode, isoDate, dates, pageInfo, normalize, importCsv, writeOnce, protectedUrls, classifyGoogle, indexingState, snapshot, readiness, csv, pageMetric, importInspection };
