"use strict";

const http = require("node:http");
const fs = require("node:fs");
const parse = (...args) => require("cheerio").load(...args);
const SITE = "https://www.finmaphub.com";
const HTML = ["/", "/en", "/tools/compound-interest", "/en/tools/compound-interest", "/market/indices", "/en/market/indices"];
const API = "/api/stock-index/dashboard";
const BUILD_ID = /^[A-Za-z0-9_-]{1,128}$/;

function sparePort(value) {
  if (!/^[0-9]+$/.test(String(value)) || +value < 1024 || +value > 65535 || +value === 8002) {
    throw new Error("INVALID_SPARE_PORT");
  }
  return +value;
}

function readLocal(port, route, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const request = http.get({ hostname: "127.0.0.1", port: sparePort(port), path: route, agent: false }, response => {
      let size = 0;
      const chunks = [];
      response.on("data", chunk => {
        size += chunk.length;
        if (size > 8 * 1024 * 1024) request.destroy(new Error("BODY_LIMIT"));
        else chunks.push(chunk);
      });
      response.on("error", reject);
      response.on("end", () => {
        const bytes = Buffer.concat(chunks);
        resolve({ status: response.statusCode, headers: response.headers, bytes, body: bytes.toString("utf8") });
      });
    });
    const timer = setTimeout(() => request.destroy(new Error("HTTP_TIMEOUT")), timeoutMs);
    request.on("error", reject);
    request.on("close", () => clearTimeout(timer));
  });
}

function pageAssets(body, route, buildId) {
  const $ = parse(body);
  const base = route.replace(/^\/en(?=\/|$)/, "") || "/";
  const alternate = base === "/" ? "/en" : "/en" + base;
  const exact = (selector, attr, expected) => $(selector).length === 1 && $(selector).attr(attr) === expected;
  const data = JSON.parse($("#__NEXT_DATA__").text());
  if (!$("h1").first().text().trim() || !$("main").first().text().trim()
      || data.buildId !== buildId || !exact("link[rel=canonical]", "href", SITE + route)
      || !exact("link[rel=alternate][hreflang=ko]", "href", SITE + base)
      || !exact("link[rel=alternate][hreflang=en]", "href", SITE + alternate)
      || $("meta[name=robots],meta[name=googlebot]").toArray().some(el => /\bnoindex\b/i.test($(el).attr("content") || ""))) {
    throw new Error("HTML_IDENTITY_OR_SEO_CHECK_FAILED");
  }
  if (route.includes("compound-interest") && !$("main input").length) throw new Error("CALCULATOR_INPUT_MISSING");
  const assets = new Set();
  $("script[src],link[rel=stylesheet][href]").each((_, el) => {
    const value = $(el).attr("src") || $(el).attr("href");
    if (!value?.includes("/_next/static/")) return;
    const url = new URL(value, SITE);
    if (url.origin !== SITE || url.username || url.password || url.hash
        || !/^\/_next\/static\/[A-Za-z0-9_./%()[\]-]+\.(?:js|css)$/.test(url.pathname)) {
      throw new Error("UNSUPPORTED_ASSET_URL");
    }
    assets.add(url.pathname + url.search);
  });
  return assets;
}

async function readiness({ port, buildId }) {
  sparePort(port);
  if (!BUILD_ID.test(buildId || "")) throw new Error("BUILD_ID_REQUIRED");
  const checks = [];
  const assets = new Set();
  async function check(name, route, predicate) {
    try {
      const reply = await readLocal(port, route);
      if (reply.status !== 200) throw new Error("HTTP_STATUS_" + reply.status);
      if (!predicate(reply)) throw new Error("INVALID_RESPONSE");
      checks.push({ name, status: "PASS" });
    } catch (error) {
      const code = /^(HTTP_STATUS_\d{3}|HTTP_TIMEOUT|BODY_LIMIT|HTML_IDENTITY_OR_SEO_CHECK_FAILED|CALCULATOR_INPUT_MISSING|UNSUPPORTED_ASSET_URL)$/.test(error.message)
        ? error.message : error.code === "ECONNREFUSED" ? "CONNECTION_REFUSED" : "INVALID_OR_UNAVAILABLE_RESPONSE";
      checks.push({ name, status: "FAIL", code });
    }
  }
  const type = (reply, pattern) => pattern.test(reply.headers["content-type"] || "");
  await check("health", "/healthz", r => r.body.trim() === "ok" && /\bno-store\b/.test(r.headers["cache-control"] || ""));
  for (const route of HTML) {
    await check(route, route, r => {
      if (!type(r, /text\/html/i) || /\bnoindex\b/i.test(r.headers["x-robots-tag"] || "")) return false;
      for (const asset of pageAssets(r.body, route, buildId)) assets.add(asset);
      return true;
    });
  }
  await check("robots", "/robots.txt", r => type(r, /text\/plain/i)
    && /^User-agent:[ \t]*\*[ \t]*$/im.test(r.body) && /^Disallow:[ \t]*\/api\/[ \t]*$/im.test(r.body)
    && !/^Disallow:[ \t]*\/[ \t]*$/im.test(r.body)
    && /^Sitemap:[ \t]*https:\/\/www\.finmaphub\.com\/sitemap\.xml[ \t]*$/im.test(r.body));
  await check("sitemap", "/sitemap.xml", r => {
    if (!type(r, /(?:text|application)\/xml/i)) return false;
    const $ = parse(r.body, { xml: true });
    return $("sitemapindex > sitemap > loc").toArray().some(el => $(el).text().trim() === SITE + "/sitemap-0.xml");
  });
  await check("sitemap-child", "/sitemap-0.xml", r => {
    if (!type(r, /(?:text|application)\/xml/i)) return false;
    const $ = parse(r.body, { xml: true });
    const urls = new Set($("urlset > url > loc").toArray().map(el => $(el).text().trim()));
    return HTML.every(route => urls.has(SITE + route));
  });
  await check("market-read-api", API, r => {
    if (!type(r, /application\/json/i)) return false;
    const value = JSON.parse(r.body);
    return value.ok === true && value.hasData === true && Array.isArray(value.indicators) && value.indicators.length > 0;
  });
  const names = [...assets].sort();
  const isCss = r => /\.css(?:\?|$)/.test(r);
  if (names.length > 96 || !names.some(isCss) || !names.some(name => !isCss(name))) {
    checks.push({ name: "asset-inventory", status: "FAIL", code: "ASSET_COVERAGE_INVALID" });
  } else {
    for (const [index, route] of names.entries()) {
      await check("asset-" + (index + 1), route, r => r.body.trim().length > 0
        && !/^\s*</.test(r.body) && type(r, isCss(route) ? /text\/css/i : /javascript|ecmascript/i));
    }
  }
  return { status: checks.every(row => row.status === "PASS") ? "READY" : "NOT_READY", checks, buildId };
}

if (require.main === module) {
  const [port, buildFile, ...extra] = process.argv.slice(2);
  Promise.resolve().then(() => {
    if (!buildFile || extra.length) throw new Error();
    return readiness({ port, buildId: fs.readFileSync(buildFile, "utf8").trim() });
  }).then(result => {
    console.log(JSON.stringify(result, null, 2));
    if (result.status !== "READY") process.exitCode = 1;
  }).catch(() => {
    console.log(JSON.stringify({ status: "NOT_READY", code: "INVALID_ARGUMENT_OR_BUILD_ID" }));
    process.exitCode = 1;
  });
}
module.exports = { readiness, readLocal, sparePort, pageAssets, SITE, HTML, API, BUILD_ID };
