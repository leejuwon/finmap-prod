"use strict";

const fs = require("node:fs");
const { createHash } = require("node:crypto");
const { HTML, BUILD_ID, readLocal, pageAssets } = require("./ready");

const assetPattern = /^\/_next\/static\/[A-Za-z0-9_./%()[\]-]+\.(?:js|css)(?:\?[A-Za-z0-9_=%&.-]+)?$/;

function validateDataPaths(buildId, routes) {
  if (!BUILD_ID.test(buildId) || !Array.isArray(routes) || new Set(routes).size < 2 || routes.length > 12) {
    throw new Error("OLD_DATA_PATH_EVIDENCE_REQUIRED");
  }
  const prefix = "/_next/data/" + buildId + "/";
  if (routes.some(route => typeof route !== "string" || !route.startsWith(prefix)
      || !/^[A-Za-z0-9_./-]+\.json$/.test(route.slice(prefix.length))
      || route.split("/").some(part => part === "." || part === ".."))) throw new Error("OLD_DATA_PATH_INVALID");
}

async function assetDigest(port, route) {
  if (!assetPattern.test(route) || route.split("/").some(part => [".", ".."].includes(part))) throw new Error("OLD_ASSET_PATH_INVALID");
  const result = await readLocal(port, route);
  const mime = /\.css(?:\?|$)/.test(route) ? /text\/css/i : /javascript|ecmascript/i;
  if (result.status !== 200 || !mime.test(result.headers["content-type"] || "")
      || !result.body.trim() || /^\s*</.test(result.body)) throw new Error("OLD_ASSET_UNAVAILABLE");
  return createHash("sha256").update(result.bytes).digest("hex");
}

async function checkData(port, routes) {
  for (const route of routes) {
    const result = await readLocal(port, route);
    if (result.status !== 200 || !/application\/json/i.test(result.headers["content-type"] || "")) {
      throw new Error("OLD_PAGE_DATA_UNAVAILABLE");
    }
    let parsed;
    try { parsed = JSON.parse(result.body); } catch { throw new Error("OLD_PAGE_DATA_INVALID"); }
    if (!parsed?.pageProps || typeof parsed.pageProps !== "object" || Array.isArray(parsed.pageProps)) {
      throw new Error("OLD_PAGE_DATA_INVALID");
    }
  }
}

async function htmlAt(port, buildId, routes) {
  if (!BUILD_ID.test(buildId)) throw new Error("ACTIVE_BUILD_ID_INVALID");
  const assets = new Set();
  for (const route of routes) {
    const result = await readLocal(port, route);
    if (result.status !== 200 || !/text\/html/i.test(result.headers["content-type"] || "")) {
      throw new Error("ACTIVE_HTML_UNAVAILABLE");
    }
    for (const asset of pageAssets(result.body, route, buildId)) assets.add(asset);
  }
  return [...assets].sort();
}

async function capture(port, buildId, dataPaths) {
  validateDataPaths(buildId, dataPaths);
  const names = await htmlAt(port, buildId, HTML);
  if (names.length > 96 || !names.some(r => /\.css(?:\?|$)/.test(r)) || !names.some(r => /\.js(?:\?|$)/.test(r))) {
    throw new Error("OLD_ASSET_COVERAGE_INVALID");
  }
  const assets = {};
  for (const name of names) assets[name] = await assetDigest(port, name);
  await checkData(port, dataPaths);
  return { buildId, assets, dataPaths };
}

async function verifyCompatibility(port, expectedActive, old) {
  validateDataPaths(old?.buildId, old?.dataPaths);
  const entries = Object.entries(old.assets || {});
  if (entries.length > 96 || !entries.some(([r]) => /\.css(?:\?|$)/.test(r)) || !entries.some(([r]) => /\.js(?:\?|$)/.test(r))) {
    throw new Error("OLD_ASSET_COVERAGE_INVALID");
  }
  await htmlAt(port, expectedActive, ["/", "/en"]);
  for (const [route, hash] of entries) {
    if (!/^[a-f0-9]{64}$/.test(hash) || await assetDigest(port, route) !== hash) throw new Error("OLD_ASSET_CONTENT_MISMATCH");
  }
  await checkData(port, old.dataPaths);
  return { status: "HTTP_COMPATIBILITY_PASSED", assets: entries.length, oldDataRoutes: old.dataPaths.length,
    realBrowserAndCdn: "NOT_TESTED" };
}

if (require.main === module) {
  const [operation, port, buildFile, evidenceFile, ...extra] = process.argv.slice(2);
  Promise.resolve().then(() => {
    if (!evidenceFile || extra.length) throw new Error("INVALID_ARGUMENTS");
    const buildId = fs.readFileSync(buildFile, "utf8").trim();
    const evidence = JSON.parse(fs.readFileSync(evidenceFile, "utf8"));
    if (operation === "capture") return capture(port, buildId, evidence);
    if (operation === "verify") return verifyCompatibility(port, buildId, evidence);
    throw new Error("INVALID_ARGUMENTS");
  }).then(value => console.log(JSON.stringify(value, null, 2))).catch(error => {
    console.log(JSON.stringify({ status: "COMPATIBILITY_NOT_VERIFIED", code: /^[A-Z_]{5,55}$/.test(error.message)
      ? error.message : "COMPATIBILITY_CHECK_FAILED" }));
    process.exitCode = 1;
  });
}
module.exports = { capture, verifyCompatibility };
