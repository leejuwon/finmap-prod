"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createPrivateKey } = require("node:crypto");
const api = require("./run");
const data = require("./phase2-data");
const excel = require("./phase2-excel");
const { json, sha256 } = require("./monthly-store");
const { authMode, oauthConfiguration, readToken, needsRelogin } = require("./gsc-oauth");

const GSC_DIMENSIONS = {
  daily: ["date"], pages: ["page"], queries: ["query"], countries: ["country"],
  devices: ["device"], "page-query": ["page", "query"],
};
const BING_METHODS = {
  daily: "GetRankAndTrafficStats", queries: "GetQueryStats", pages: "GetPageStats", crawl: "GetCrawlStats",
};

function fail(code) {
  throw new Error(code);
}

function dateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail("INVALID_DATE");
  try { return data.isoDate(value); } catch { fail("INVALID_DATE"); }
}

function url(value) {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value)) fail("INVALID_URL");
  try {
    const parsed = new URL(value);
    if (parsed.username || parsed.password || parsed.hash) fail("INVALID_URL");
    return parsed;
  } catch { fail("INVALID_URL"); }
}

function gscProperty(env) {
  const property = env.GSC_PROPERTIES?.trim();
  if (property && !/^sc-domain:[a-z0-9.-]+$/i.test(property)) {
    const parsed = url(property);
    if (!property.endsWith("/") || parsed.search || property.includes(",")) fail("INVALID_PROPERTY");
  }
  return property;
}

function checkGscConfig(env) {
  const file = env.GOOGLE_APPLICATION_CREDENTIALS;
  let mode;
  try {
    mode = authMode(env);
    if (mode === "oauth") {
      const config = oauthConfiguration(env, gscProperty(env));
      readToken(config);
    } else {
      if (!file || !env.GSC_PROPERTIES?.trim()) return { status: "AUTH_CONFIGURATION_REQUIRED", authMode: mode };
      gscProperty(env);
      const credential = JSON.parse(fs.readFileSync(file, "utf8"));
      if (credential.type !== "service_account" || typeof credential.client_email !== "string"
          || !credential.client_email.includes("@") || typeof credential.private_key !== "string") {
        fail("INVALID_SERVICE_ACCOUNT_FILE");
      }
      createPrivateKey(credential.private_key);
    }
    require.resolve("googleapis");
    return { status: "CONFIGURED_NOT_LIVE_VERIFIED", authMode: mode };
  } catch (error) {
    const status = ["AUTH_CONFIGURATION_REQUIRED", "AUTH_RELOGIN_REQUIRED"].includes(error.message)
      ? error.message : "AUTH_CONFIGURATION_INVALID";
    const code = /^(OAUTH_[A-Z_]+|GSC_AUTH_MODE_INVALID)$/.test(error.message) ? error.message : undefined;
    return { status, authMode: mode, ...(code ? { code } : {}) };
  }
}

function checkConfig(env = process.env) {
  const states = { gsc: checkGscConfig(env) };
  states.bing = { status: "AUTH_CONFIGURATION_REQUIRED" };
  if (env.BING_WEBMASTER_API_KEY?.trim() && env.BING_SITE_URL?.trim()) {
    try {
      if (url(env.BING_SITE_URL.trim()).search) fail("INVALID_PROPERTY");
      states.bing.status = "CONFIGURED_NOT_LIVE_VERIFIED";
    } catch { states.bing.status = "AUTH_CONFIGURATION_INVALID"; }
  }
  return states;
}

function apiFailure(error) {
  const status = Number(error?.status || error?.response?.status || error?.code);
  if (status === 401 || status === 403) return "AUTHORIZATION_FAILED";
  if (status === 429) return "RATE_LIMITED";
  if (status >= 400 && status <= 599) return `HTTP_${status}`;
  if (error instanceof SyntaxError || error instanceof RangeError
      || /^(INVALID_|DUPLICATE_|AGGREGATION_|UNVERIFIED_)/.test(error?.message)) return "INVALID_RESPONSE";
  return "REQUEST_FAILED";
}

function number(value, { required = false, count = false, max = Infinity } = {}) {
  if (value == null && !required) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > max
      || (count && !Number.isSafeInteger(value))) fail("INVALID_API_METRIC");
  return value;
}

function gscRows(rows, property, dataset, period) {
  const dimensions = GSC_DIMENSIONS[dataset];
  const seen = new Set();
  for (const row of rows) {
    if (!Array.isArray(row?.keys) || row.keys.length !== dimensions.length
        || row.keys.some(key => typeof key !== "string" || !key.trim())) fail("INVALID_GSC_DIMENSIONS");
    const identity = JSON.stringify(row.keys);
    if (seen.has(identity)) fail("DUPLICATE_GSC_ROW");
    seen.add(identity);
    dimensions.forEach((dimension, index) => {
      const value = row.keys[index];
      if (dimension === "date" && (dateOnly(value) < period.start || value > period.end)) fail("INVALID_GSC_DATE");
      if (dimension === "page") url(value);
    });
    number(row.clicks, { count: true });
    number(row.impressions, { count: true });
    number(row.ctr, { max: 1 });
    number(row.position);
  }
  return api.normalizeGscRows({ property, dataset, rows, dimensions, preserveMissing: true }).map(row => ({
    date: row.date, page: row.page, query: row.query?.normalize("NFC") ?? null, country: row.country, device: row.device,
    clicks: row.clicks, impressions: row.impressions, reported_ctr: row.ctr,
    ctr: row.clicks != null && row.impressions > 0 ? row.clicks / row.impressions : null,
    position: row.position > 0 ? row.position : null,
  }));
}

async function collectGsc(bundle, scope, { serviceFactory = api.createGscService, pages = false, probe = false, oauth = false } = {}) {
  const endpoints = {};
  let service;
  try {
    service = await serviceFactory();
    const response = await api.withRetry(() => service.sites.list(), "gsc sites.list");
    bundle.capture("sites", "json", json(response.data), { method: "sites.list" });
    if (!api.verifyGscProperty(response.data, scope.property)) {
      return { status: "PROPERTY_ACCESS_NOT_VERIFIED", propertyVerified: false, endpoints };
    }
    endpoints.sites = "VERIFIED";
  } catch (error) {
    if (oauth && needsRelogin(error)) return { status: "AUTH_RELOGIN_REQUIRED", propertyVerified: false, endpoints };
    endpoints.sites = apiFailure(error);
    return { status: "CONNECTION_FAILED", propertyVerified: false, endpoints };
  }
  const names = probe ? ["daily"] : Object.keys(GSC_DIMENSIONS).filter(name => name !== "page-query" || pages);
  for (const name of names) {
    try {
      const dimensions = GSC_DIMENSIONS[name];
      const grouping = dimensions.includes("page") ? "byPage" : "byProperty";
      const returned = new Set();
      let pageCount = 0;
      let lastPageSize = 0;
      const rows = await api.gscQueryAll(service, {
        siteUrl: scope.property, startDate: scope.start, endDate: scope.end, dimensions,
        requestOptions: {
          type: "web", dataState: "final", scope: "overall",
          aggregationType: grouping === "byPage" ? "auto" : grouping,
          ...(scope.filters.dimensionFilterGroups ? { dimensionFilterGroups: scope.filters.dimensionFilterGroups } : {}),
        },
        onPage(request, body) {
          bundle.capture(name, "json", json(body ?? null), { method: "searchanalytics.query", siteUrl: scope.property, ...request });
          if (!body || typeof body !== "object" || Array.isArray(body)
              || (body.rows !== undefined && !Array.isArray(body.rows))) fail("INVALID_GSC_RESPONSE");
          if (body.rows?.length && body.responseAggregationType !== grouping) fail("AGGREGATION_MISMATCH");
          pageCount++;
          lastPageSize = body.rows?.length || 0;
          if (body.responseAggregationType) returned.add(body.responseAggregationType);
        },
      });
      const normalized = gscRows(rows, scope.property, name, scope);
      endpoints[name] = normalized.length ? "OBSERVED" : "NO_DATA";
      bundle.dataset(name, normalized, {
        dimensions, finality: "final", sourceTimezone: data.config.apiReview.timezone,
        aggregation: grouping, responseAggregation: [...returned], pageCount,
        coverage: lastPageSize === data.config.apiReview.rowLimit ? "PAGINATION_CAP_POSSIBLE"
          : dimensions.some(d => d === "query" || d === "page") ? "TOP_ROWS_AND_PRIVACY_LIMITS" : "RETURNED_ROWS",
        coveredPeriod: name !== "daily" && normalized.length ? { start: scope.start, end: scope.end } : null,
      });
    } catch (error) {
      if (oauth && needsRelogin(error)) {
        endpoints[name] = "AUTH_RELOGIN_REQUIRED";
        return { status: "AUTH_RELOGIN_REQUIRED", propertyVerified: true, endpoints };
      }
      endpoints[name] = apiFailure(error);
    }
  }
  return validation(endpoints, names, probe);
}

function bingBucket(value) {
  if (typeof value !== "string") fail("INVALID_BING_DATE");
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return { date: dateOnly(value), offset: null, dateBasis: "PROVIDER_CALENDAR_DATE" };
  const microsoft = /^\/Date\((-?\d+)([+-]\d{4})?\)\/$/.exec(value);
  const iso = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!microsoft && !iso) fail("INVALID_BING_DATE");
  if (iso) dateOnly(iso[1]);
  const offset = microsoft ? microsoft[2] || null : iso[2];
  const instant = microsoft ? Number(microsoft[1]) : Date.parse(value);
  if (!Number.isFinite(new Date(instant).getTime())) fail("INVALID_BING_DATE");
  if (offset === null) return { date: null, offset, dateBasis: "MISSING_SOURCE_OFFSET" };
  const digits = offset === "Z" ? "+0000" : offset.replace(":", "");
  const hours = Number(digits.slice(1, 3));
  const minutes = Number(digits.slice(3));
  if (hours > 14 || minutes > 59 || (hours === 14 && minutes)) fail("INVALID_BING_OFFSET");
  const shift = (digits[0] === "-" ? -1 : 1) * (hours * 60 + minutes) * 60000;
  const local = new Date(instant + shift).toISOString();
  if (local.slice(11) !== "00:00:00.000Z") return { date: null, offset, dateBasis: "NON_MIDNIGHT_BUCKET_UNVERIFIED" };
  return { date: dateOnly(local.slice(0, 10)), offset, dateBasis: "PROVIDER_OFFSET_LOCAL_MIDNIGHT" };
}

function bingRowsList(raw) {
  const body = JSON.parse(raw.toString("utf8").replace(/^\uFEFF/, ""));
  const list = Array.isArray(body) ? body : body?.d;
  if (!Array.isArray(list)) fail("INVALID_BING_ENVELOPE");
  return list;
}

function safeBingBody(raw) {
  const key = process.env.BING_WEBMASTER_API_KEY;
  if (key && (raw.includes(key) || raw.includes(encodeURIComponent(key)))) fail("INVALID_BING_SECRET_IN_RESPONSE");
  return raw;
}

function bingRows(list, dataset) {
  const seen = new Set();
  return list.map(item => {
    const temporal = bingBucket(item?.Date);
    const row = { ...temporal, sourceDate: item.Date };
    if (dataset === "pages") row.page = url(item.Page ?? item.Url ?? item.Query).href;
    if (dataset === "queries") {
      if (typeof item.Query !== "string" || !item.Query.trim()) fail("INVALID_BING_QUERY");
      row.query = item.Query.normalize("NFC");
    }
    const identity = JSON.stringify([row.date ?? row.sourceDate, row.page ?? row.query]);
    if (seen.has(identity)) fail("DUPLICATE_BING_ROW");
    seen.add(identity);
    if (dataset === "crawl") {
      return { ...row, crawledPages: number(item.CrawledPages, { required: true, count: true }),
        crawlErrors: number(item.CrawlErrors, { count: true }), indexedPages: number(item.InIndex, { count: true }) };
    }
    const clicks = number(item.Clicks, { required: true, count: true });
    const impressions = number(item.Impressions, { required: true, count: true });
    const position = number(item.AvgImpressionPosition ?? item.AveragePosition);
    return { ...row, clicks, impressions, ctr: impressions ? clicks / impressions : null, position: position || null };
  });
}

async function collectBing(bundle, scope, { get = api.bingGet, probe = false } = {}) {
  const endpoints = {};
  try {
    const raw = safeBingBody(await get("GetUserSites", {}, { raw: true }));
    const sites = bingRowsList(raw);
    for (const site of sites) {
      url(site?.Url);
      if (typeof site.IsVerified !== "boolean") fail("INVALID_BING_SITE");
    }
    const matching = sites.filter(site => site.Url === scope.property).map(site => ({ Url: site.Url, IsVerified: site.IsVerified }));
    // The discovery endpoint can expose ownership verification codes.
    bundle.capture("sites", "json", json({ matching }), { method: "GetUserSites", originalBodySha256: sha256(raw), redacted: true });
    if (!matching.some(site => site.IsVerified)) {
      return { status: "PROPERTY_ACCESS_NOT_VERIFIED", propertyVerified: false, endpoints };
    }
    endpoints.sites = "VERIFIED";
  } catch (error) {
    endpoints.sites = apiFailure(error);
    return { status: "CONNECTION_FAILED", propertyVerified: false, endpoints };
  }
  const names = probe ? ["daily"] : Object.keys(BING_METHODS);
  for (const name of names) {
    const method = BING_METHODS[name];
    try {
      const raw = safeBingBody(await get(method, { siteUrl: scope.property }, { raw: true }));
      bundle.capture(name, "json", raw, { method, siteUrl: scope.property });
      const rows = bingRows(bingRowsList(raw), name);
      const isSnapshot = name !== "daily";
      const offsets = [...new Set(rows.map(row => row.offset).filter(Boolean))].sort();
      const sourceRange = rows.map(row => row.date).filter(Boolean).sort();
      const selected = isSnapshot ? rows : rows.filter(row => row.date >= scope.start && row.date <= scope.end);
      endpoints[name] = selected.length ? "OBSERVED" : rows.some(row => row.date == null) ? "DATE_BUCKET_UNVERIFIED" : "NO_DATA";
      bundle.dataset(name, selected, {
        status: endpoints[name], dimensions: name === "pages" ? ["date", "page"] : name === "queries" ? ["date", "query"] : ["date"],
        finality: "unknown", coverage: isSnapshot ? "PROVIDER_SNAPSHOT_PERIOD_UNVERIFIED" : "VALIDATED_RETURNED_DATE_BUCKETS",
        snapshotOnly: isSnapshot, sourceOffsets: offsets, unverifiedDateRows: rows.filter(row => row.date == null).length,
        sourceReturnedDateRange: sourceRange.length ? { start: sourceRange[0], end: sourceRange.at(-1) } : null,
        searchScope: name === "daily" ? "ALL_VERTICALS" : name === "crawl" ? "CRAWL" : "TOP_ROWS_PROVIDER_SCOPE_UNVERIFIED",
        ...(name === "crawl" ? { metrics: ["crawledPages", "crawlErrors", "indexedPages"] } : {}),
      });
    } catch (error) { endpoints[name] = apiFailure(error); }
  }
  return validation(endpoints, names, probe);
}

function validation(endpoints, names, probe) {
  const successful = ["OBSERVED", "NO_DATA", "DATE_BUCKET_UNVERIFIED"];
  let status = endpoints.daily === "OBSERVED" ? (probe ? "LIVE_RESPONSE_VERIFIED_UI_COMPARISON_PENDING" : "COLLECTED")
    : successful.includes(endpoints.daily) ? endpoints.daily : "DAILY_REQUEST_FAILED";
  if (status === "COLLECTED" && names.some(name => !successful.includes(endpoints[name]))) status = "PARTIAL_COLLECTION";
  return { status, propertyVerified: true, endpoints };
}

function importNaver(bundle, scope, { input, dataset, asOfDate, downloadedAt, updatedThrough }) {
  const extension = path.extname(input).toLowerCase().slice(1);
  if (path.basename(input).startsWith("~$") || !["csv", "xlsx"].includes(extension)) fail("UNSUPPORTED_NAVER_FILE");
  const source = fs.readFileSync(input);
  bundle.capture(dataset, extension, source, { kind: "USER_EXPORT", downloadedAt, updatedThrough });
  let tables = [{ dataset: "daily", convertedCsv: source }];
  if (extension === "xlsx") {
    tables = excel.extractTables(excel.readWorkbook(source)).filter(table => table.dataset === dataset);
    if (tables.length !== 1) fail("NAVER_AMBIGUOUS_OR_MISSING_TABLE");
  }
  if (tables[0].dataset !== dataset) fail("NAVER_FILE_DATASET_MISMATCH");
  const table = tables[0];
  const coverage = dataset === "daily" ? "OBSERVED_DAILY_EXPORT" : "TOP_30_EXPORTED_ROWS";
  const { rows, encoding, dateReconstructed } = data.normalize(Buffer.from(table.convertedCsv), {
    engine: "naver", property: scope.property, dataset, start: scope.start, end: scope.end,
    finality: "unknown", filterScope: scope.filters.device, coverage, ctrUnit: extension === "xlsx" ? "ratio" : "auto",
  }, { asOfDate });
  if (dataset !== "daily" && rows.length > 30) fail("NAVER_TOP30_ROW_LIMIT_EXCEEDED");
  bundle.dataset(dataset, rows, {
    dimensions: [dataset === "daily" ? "date" : dataset === "pages" ? "page" : "query"],
    finality: "unknown", coverage, sourceTimezone: "Asia/Seoul", encoding: extension === "xlsx" ? "XLSX (XML UTF-8)" : encoding,
    dateReconstructed, sourceSheet: table.sheet || null, sourceSheetRange: table.range || null,
    coveredPeriod: dataset !== "daily" ? { start: scope.start, end: scope.end } : null,
    ...(dataset === "daily" ? {} : { metrics: ["clicks", "impressions", "ctr", "reported_ctr"] }),
  });
  return { status: "IMPORTED_USER_DECLARED_SCOPE", propertyVerified: false };
}

module.exports = { checkConfig, gscProperty, dateOnly, url, bingBucket, bingRows, gscRows, collectGsc, collectBing, importNaver };
