#!/usr/bin/env node
"use strict";

const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { loadEnv, parseArgs } = require("./run");
const { OUTPUT, startBundle, listBundles, saveReport } = require("./monthly-store");
const { checkConfig, gscProperty, dateOnly, collectGsc, collectBing, importNaver } = require("./monthly-inputs");
const { authMode, oauthConfiguration, oauthGscService, login } = require("./gsc-oauth");
const { buildReport, renderReport } = require("./monthly-report");

const USAGE = [
  "monthly.js check",
  "monthly.js test",
  "monthly.js auth --engine=gsc --login",
  "monthly.js collect --engine=gsc --month=YYYY-MM --live [--page-query] [--country=KOR] [--device=mobile]",
  "monthly.js collect --engine=bing --month=YYYY-MM --live",
  "monthly.js live-test --engine=gsc|bing --start=YYYY-MM-DD --end=YYYY-MM-DD",
  "monthly.js import --engine=naver --dataset=daily|pages|queries --input=PATH --start=YYYY-MM-DD --end=YYYY-MM-DD --device=all|pc|mobile [--property=URL] [--downloaded-at=YYYY-MM-DD] [--updated-through=YYYY-MM-DD]",
  "monthly.js report --month=YYYY-MM",
  "monthly.js verify",
];

function options(args, allowed) {
  if (args._.length !== 1 || Object.keys(args).some(key => key !== "_" && !allowed.includes(key))) {
    throw new Error("INVALID_CLI_ARGUMENTS");
  }
}

function monthPeriod(month) {
  if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("INVALID_MONTH");
  const start = dateOnly(`${month}-01`);
  const end = new Date(start + "T00:00:00Z");
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  return { month, start, end: end.toISOString().slice(0, 10) };
}

function todayIn(timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const get = type => parts.find(part => part.type === type).value;
  return `${get("year").padStart(4, "0")}-${get("month").padStart(2, "0")}-${get("day").padStart(2, "0")}`;
}

function explicitPeriod(args, maxDays, timeZone) {
  const start = dateOnly(args.start);
  const end = dateOnly(args.end);
  const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
  if (days < 1 || days > maxDays || end >= todayIn(timeZone)) throw new Error("INVALID_OR_OPEN_PERIOD");
  return { start, end };
}

function gscFilters(args) {
  const filters = [];
  if (args.country !== undefined) {
    if (typeof args.country !== "string" || !/^[a-z]{3}$/i.test(args.country)) throw new Error("INVALID_COUNTRY");
    filters.push({ dimension: "country", operator: "equals", expression: args.country.toUpperCase() });
  }
  if (args.device !== undefined) {
    if (!["desktop", "mobile", "tablet"].includes(args.device)) throw new Error("INVALID_DEVICE");
    filters.push({ dimension: "device", operator: "equals", expression: args.device.toUpperCase() });
  }
  return filters.length ? { dimensionFilterGroups: [{ groupType: "and", filters }] } : {};
}

async function main(argv) {
  const args = parseArgs(argv);
  const command = args._[0];
  if (!command || command === "help" || args.help === true) return { usage: USAGE };
  if (command === "test") {
    options(args, []);
    const test = spawnSync(process.execPath, ["--test", path.join(__dirname, "monthly.test.js"), path.join(__dirname, "gsc-oauth.test.js")], { stdio: "inherit" });
    process.exitCode = test.status ?? 1;
    return;
  }
  if (command === "check") {
    options(args, []);
    loadEnv();
    return { mode: "LOCAL_CONFIGURATION_ONLY", networkAttempted: false, ...checkConfig() };
  }
  if (command === "auth") {
    options(args, ["engine", "login"]);
    if (args.engine !== "gsc" || args.login !== true) throw new Error("EXPLICIT_GSC_LOGIN_REQUIRED");
    loadEnv();
    if (authMode(process.env) !== "oauth") throw new Error("GSC_OAUTH_MODE_REQUIRED");
    const config = oauthConfiguration(process.env, gscProperty(process.env));
    const cancellation = new AbortController();
    const cancel = () => cancellation.abort();
    process.once("SIGINT", cancel);
    try {
      console.error("Complete Google approval in the default browser. To cancel, press Ctrl+C.");
      return { engine: "gsc", authMode: "oauth", ...await login(config, { signal: cancellation.signal }) };
    } finally {
      process.removeListener("SIGINT", cancel);
    }
  }
  if (command === "verify") {
    options(args, []);
    const bundles = listBundles(OUTPUT);
    return { status: "SNAPSHOTS_VERIFIED", count: bundles.length, unique: new Set(bundles.map(bundle => bundle.manifest.id)).size };
  }
  if (command === "report") {
    options(args, ["month"]);
    const period = monthPeriod(args.month);
    const report = buildReport(period, listBundles(OUTPUT));
    return { status: "REPORT_SAVED", tracking: report.tracking, ...saveReport(OUTPUT, period.month, report, renderReport(report)) };
  }
  if (command === "import") {
    options(args, ["engine", "dataset", "input", "start", "end", "device", "property", "downloaded-at", "updated-through"]);
    if (args.engine !== "naver" || !["daily", "pages", "queries"].includes(args.dataset) || typeof args.input !== "string"
        || !["all", "pc", "mobile"].includes(args.device) || (args.property != null && typeof args.property !== "string")) {
      throw new Error("INVALID_NAVER_IMPORT_ARGUMENTS");
    }
    const period = explicitPeriod(args, 90, "Asia/Seoul");
    const downloadedAt = args["downloaded-at"] == null ? null : dateOnly(args["downloaded-at"]);
    const updatedThrough = args["updated-through"] == null ? null : dateOnly(args["updated-through"]);
    if ((downloadedAt && downloadedAt < period.end) || (updatedThrough && updatedThrough < period.end)
        || (downloadedAt && updatedThrough && updatedThrough > downloadedAt)) throw new Error("INVALID_NAVER_METADATA_DATE");
    const scope = { engine: "naver", property: args.property || "https://www.finmaphub.com/", ...period,
      searchType: "naver-web-associated", filters: { device: args.device }, source: "USER_EXPORT", purpose: "monthly" };
    const bundle = startBundle(OUTPUT, scope);
    const result = importNaver(bundle, scope, { input: args.input, dataset: args.dataset, asOfDate: todayIn("Asia/Seoul"), downloadedAt, updatedThrough });
    return { status: result.status, ...bundle.finish(result) };
  }
  if (command !== "collect" && command !== "live-test") throw new Error("UNKNOWN_COMMAND");
  if (!["gsc", "bing"].includes(args.engine)) throw new Error("INVALID_ENGINE");
  const probe = command === "live-test";
  const isGsc = args.engine === "gsc";
  options(args, probe ? ["engine", "start", "end"] : ["engine", "month", "live", ...(isGsc ? ["page-query", "country", "device"] : [])]);
  if (args["page-query"] != null && args["page-query"] !== true) throw new Error("INVALID_PAGE_QUERY_FLAG");
  if (args.live != null && args.live !== true) throw new Error("INVALID_LIVE_FLAG");
  loadEnv();
  const auth = checkConfig()[args.engine];
  if (auth.status !== "CONFIGURED_NOT_LIVE_VERIFIED" || (!probe && args.live !== true)) {
    process.exitCode = 1;
    return {
      engine: args.engine, status: auth.status === "CONFIGURED_NOT_LIVE_VERIFIED" ? "EXPLICIT_LIVE_FLAG_REQUIRED" : auth.status,
      networkAttempted: false, ...(auth.authMode === "oauth" ? { authMode: "oauth" } : {}),
      ...(auth.code ? { code: auth.code } : {}),
    };
  }
  const timeZone = isGsc ? "America/Los_Angeles" : "Asia/Seoul";
  const period = probe ? explicitPeriod(args, 7, timeZone) : monthPeriod(args.month);
  if (period.end >= todayIn(timeZone)) throw new Error("INVALID_OR_OPEN_PERIOD");
  const scope = {
    engine: args.engine, property: (isGsc ? process.env.GSC_PROPERTIES : process.env.BING_SITE_URL).trim(),
    start: period.start, end: period.end, searchType: isGsc ? "web" : "bing-provider-scopes",
    filters: isGsc ? gscFilters(args) : {}, source: "LIVE_API", purpose: probe ? "live-test" : "monthly",
  };
  const bundle = startBundle(OUTPUT, scope);
  const oauth = isGsc && auth.authMode === "oauth";
  const result = await (isGsc ? collectGsc : collectBing)(bundle, scope, {
    pages: args["page-query"], probe, oauth,
    ...(oauth ? { serviceFactory: () => oauthGscService(oauthConfiguration(process.env, scope.property)) } : {}),
  });
  if (!["COLLECTED", "LIVE_RESPONSE_VERIFIED_UI_COMPARISON_PENDING"].includes(result.status)) process.exitCode = 1;
  return { engine: args.engine, status: result.status, mode: "LIVE_API", ...bundle.finish(result) };
}

if (require.main === module) {
  main(process.argv.slice(2)).then(result => {
    if (result) console.log(JSON.stringify(result, null, 2));
  }).catch(error => {
    const code = /^[A-Z][A-Z0-9_]{2,80}$/.test(error?.message) ? error.message : "LOCAL_INPUT_OR_FILESYSTEM_ERROR";
    console.error(JSON.stringify({ status: "FAIL", code }));
    process.exitCode = 1;
  });
}

module.exports = { monthPeriod };
