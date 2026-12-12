"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const http = require("node:http");
const path = require("node:path");
const { once } = require("node:events");
const { test } = require("node:test");
const { readiness, readLocal, sparePort, SITE, HTML, API } = require("./ready");
const { capture, verifyCompatibility } = require("./compatibility");
const { describe, verify } = require("./release");
const { nginxSource } = require("./preflight");
const { evaluate } = require("./resource-gate");

function temporary(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "finmap-blue-green-"));
  t.after(() => fs.rmSync(directory, { force: true, recursive: true }));
  return directory;
}

async function listen(t, handler) {
  const server = http.createServer(handler);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = sparePort(server.address().port);
  const stop = () => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  });
  t.after(stop);
  return { port, stop };
}

const jsPath = build => "/_next/static/" + build + "/app.js";
const cssPath = build => "/_next/static/" + build + "/app.css";
const dataPath = (build, english) => "/_next/data/" + build + (english ? "/en/index.json" : "/index.json");
const script = build => [
  "document.querySelector('#calc').onclick=()=>{document.querySelector('#result').textContent=Number(document.querySelector('#principal').value)*2;};",
  "document.querySelector('#locale').onclick=async()=>{",
  "  const en=document.documentElement.lang==='ko';",
  "  const r=await fetch(en?" + JSON.stringify(dataPath(build, true)) + ":" + JSON.stringify(dataPath(build, false)) + ");",
  "  const p=(await r.json()).pageProps;",
  "  document.documentElement.lang=p.locale; document.querySelector('h1').textContent=p.locale+' '+p.build;",
  "  history.pushState({},'',en?'/en':'/');",
  "};",
].join("\n");
const stylesheet = build => "main{color:" + (build === "blue-build" ? "blue" : "green") + "}";
function html(build, route) {
  const base = route.replace(/^\/en(?=\/|$)/, "") || "/";
  const en = base === "/" ? "/en" : "/en" + base;
  return '<html lang="' + (route.startsWith("/en") ? "en" : "ko") + '"><head>'
    + '<link rel="canonical" href="' + SITE + route + '"><link rel="alternate" hreflang="ko" href="' + SITE + base + '">'
    + '<link rel="alternate" hreflang="en" href="' + SITE + en + '">'
    + '<link rel="stylesheet" href="' + cssPath(build) + '"></head><body><main><h1>' + build + '</h1>'
    + '<input id="principal" value="7"><button id="calc">calculate</button><output id="result"></output>'
    + '<button id="locale">language</button></main><script id="__NEXT_DATA__" type="application/json">'
    + JSON.stringify({ buildId: build }) + '</script><script src="' + jsPath(build) + '"></script></body></html>';
}

function reply(response, body, type = "text/plain", status = 200) {
  response.writeHead(status, { "content-type": type, "cache-control": "no-store" });
  response.end(body);
}

async function origin(t, build) {
  const faults = new Set();
  let entered, release;
  const enteredSlow = new Promise(resolve => { entered = resolve; });
  const finishSlow = new Promise(resolve => { release = resolve; });
  const server = await listen(t, async (req, res) => {
    const route = req.url;
    if (faults.has(route)) return reply(res, "fixture failure", "text/plain", 503);
    if (route === "/slow") {
      entered();
      await finishSlow;
      return reply(res, build + " finished");
    }
    if (route === "/healthz") return reply(res, "ok");
    if (HTML.includes(route)) return reply(res, html(build, route), "text/html");
    if (route === jsPath(build)) return reply(res, script(build), "application/javascript");
    if (route === cssPath(build)) return reply(res, stylesheet(build), "text/css");
    if ([dataPath(build, false), dataPath(build, true)].includes(route)) {
      return reply(res, JSON.stringify({ pageProps: { locale: route.endsWith("/en/index.json") ? "en" : "ko", build } }), "application/json");
    }
    if (route === "/robots.txt") return reply(res, "User-agent: *\nDisallow: /api/\nSitemap: " + SITE + "/sitemap.xml\n");
    if (route === "/sitemap.xml") return reply(res, "<sitemapindex><sitemap><loc>" + SITE + "/sitemap-0.xml</loc></sitemap></sitemapindex>", "application/xml");
    if (route === "/sitemap-0.xml") return reply(res, "<urlset>" + HTML.map(p => "<url><loc>" + SITE + p + "</loc></url>").join("") + "</urlset>", "application/xml");
    if (route === API) return reply(res, '{"ok":true,"hasData":true,"indicators":[{}]}', "application/json");
    return reply(res, "missing", "text/plain", 404);
  });
  return { ...server, build, faults, enteredSlow, releaseSlow: release };
}

async function proxy(t, blue, green) {
  let active = blue, switching = false;
  const oldAssets = new Map();
  const retainedBuilds = new Map([[blue.build, blue], [green.build, green]]);
  for (const release of retainedBuilds.values()) {
    for (const route of [jsPath(release.build), cssPath(release.build)]) {
      const r = await readLocal(release.port, route);
      assert.equal(r.status, 200);
      const existing = oldAssets.get(route);
      if (existing && existing.body !== r.body) throw new Error("ASSET_COLLISION");
      oldAssets.set(route, { body: r.body, type: r.headers["content-type"] });
    }
  }
  const snapshot = await readLocal(blue.port, "/");
  const stats = [];
  const server = await listen(t, (req, res) => {
    if (req.method !== "GET") return reply(res, "fixture only", "text/plain", 405);
    const route = req.url.split("?")[0];
    res.once("finish", () => stats.push({ route, status: res.statusCode }));
    if (req.url === "/?cached-blue") return reply(res, snapshot.body, "text/html");
    if (oldAssets.has(route)) {
      const asset = oldAssets.get(route);
      return reply(res, asset.body, asset.type);
    }
    const build = /^\/_next\/data\/([^/]+)\//.exec(route)?.[1];
    const current = build ? retainedBuilds.get(build) : active;
    if (!current) return reply(res, "unknown fixture build", "text/plain", 404);
    const upstream = http.get({ hostname: "127.0.0.1", port: current.port, path: req.url, agent: false }, answer => {
      res.writeHead(answer.statusCode, answer.headers);
      answer.pipe(res);
      answer.once("error", () => res.destroy());
    });
    upstream.once("error", () => reply(res, "test upstream unavailable", "text/plain", 502));
  });
  return {
    ...server, stats, active: () => active.build, oldAssets,
    async switchTo(candidate) {
      if (switching) return "SWITCH_IN_PROGRESS";
      switching = true;
      try {
        const ready = await readiness({ port: candidate.port, buildId: candidate.build });
        if (ready.status !== "READY") return "NOT_READY";
        active = candidate;
        return "SWITCHED";
      } finally { switching = false; }
    },
  };
}

test("isolated switch blocks unready Green, drains Blue and rolls back after fault", async t => {
  const blue = await origin(t, "blue-build"), green = await origin(t, "green-build");
  const edge = await proxy(t, blue, green);
  const old = await capture(edge.port, blue.build, [dataPath(blue.build, false), dataPath(blue.build, true)]);
  green.faults.add(API);
  const attempt = edge.switchTo(green);
  assert.equal(await edge.switchTo(green), "SWITCH_IN_PROGRESS");
  assert.equal(await attempt, "NOT_READY");
  assert.equal(edge.active(), blue.build);
  green.faults.clear();

  const inFlight = readLocal(edge.port, "/slow");
  try {
    await blue.enteredSlow;
    assert.equal(await edge.switchTo(green), "SWITCHED");
    assert.equal((await verifyCompatibility(edge.port, green.build, old)).status, "HTTP_COMPATIBILITY_PASSED");
    assert.equal((await readLocal(edge.port, "/?cached-blue")).body, html(blue.build, "/"));
    const removed = edge.oldAssets.get(jsPath(blue.build));
    edge.oldAssets.delete(jsPath(blue.build));
    await assert.rejects(verifyCompatibility(edge.port, green.build, old), /OLD_ASSET_UNAVAILABLE/);
    edge.oldAssets.set(jsPath(blue.build), removed);
  } finally { blue.releaseSlow(); }
  assert.equal((await inFlight).body, "blue-build finished");
  assert.equal(edge.stats.some(row => row.status >= 500), false);
  await green.stop();
  assert.equal((await readLocal(edge.port, "/")).status, 502);
  assert.equal(await edge.switchTo(blue), "SWITCHED");
  assert.equal((await readiness({ port: edge.port, buildId: blue.build })).status, "READY");
  assert.equal((await verifyCompatibility(edge.port, blue.build, old)).status, "HTTP_COMPATIBILITY_PASSED");
});

test("readiness rejects mismatched build, missing CSS and production port", async t => {
  const green = await origin(t, "green-build");
  assert.throws(() => sparePort(8002), /INVALID_SPARE_PORT/);
  assert.equal((await readiness({ port: green.port, buildId: "unrelated" })).status, "NOT_READY");
  green.faults.add(cssPath(green.build));
  assert.ok((await readiness({ port: green.port, buildId: green.build })).checks.some(
    row => row.name.startsWith("asset-") && row.status === "FAIL"));
});

test("retained assets survive Blue shutdown while expired build data fails the gate", async t => {
  const blue = await origin(t, "blue-build"), green = await origin(t, "green-build"), edge = await proxy(t, blue, green);
  const old = await capture(edge.port, blue.build, [dataPath(blue.build, false), dataPath(blue.build, true)]);
  assert.equal(await edge.switchTo(green), "SWITCHED");
  await blue.stop();
  assert.equal((await readLocal(edge.port, jsPath(blue.build))).status, 200);
  assert.equal((await readLocal(edge.port, cssPath(blue.build))).status, 200);
  await assert.rejects(verifyCompatibility(edge.port, green.build, old), /OLD_PAGE_DATA_UNAVAILABLE/);
});

test("browser fixture keeps Blue tab, loads Blue data and styles after switch, and recovers after rollback",
  { skip: process.env.FINMAP_TEST_CHROME ? false : "NOT_TESTED: FINMAP_TEST_CHROME is required" }, async t => {
    const blue = await origin(t, "blue-build"), green = await origin(t, "green-build"), edge = await proxy(t, blue, green);
    const browser = await require("puppeteer-core").launch({
      executablePath: process.env.FINMAP_TEST_CHROME, headless: true, pipe: true,
      args: ["--disable-background-networking", "--no-first-run"],
    });
    t.after(() => browser.close());
    const base = "http://127.0.0.1:" + edge.port;
    async function tab() {
      const page = await browser.newPage();
      await page.setRequestInterception(true);
      page.on("request", req => new URL(req.url()).origin === base ? req.continue() : req.abort());
      return page;
    }
    const existing = await tab();
    await existing.goto(base);
    assert.equal(await edge.switchTo(green), "SWITCHED");
    const requests = [];
    existing.on("response", res => requests.push([new URL(res.url()).pathname, res.status()]));
    await existing.evaluate(async asset => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = asset;
      const loaded = new Promise((resolve, reject) => { link.onload = resolve; link.onerror = reject; });
      document.head.append(link);
      await loaded;
    }, cssPath(blue.build) + "?retained=1");
    await existing.click("#locale");
    await existing.waitForFunction(() => document.documentElement.lang === "en" && location.pathname === "/en");
    assert.ok(requests.some(([p, status]) => p === dataPath(blue.build, true) && status === 200));
    assert.ok(requests.some(([p, status]) => p === cssPath(blue.build) && status === 200));
    await existing.click("#calc");
    assert.equal(await existing.$eval("#result", el => el.textContent), "14");

    const stale = await tab();
    const staleResponses = [];
    stale.on("response", res => staleResponses.push([new URL(res.url()).pathname, res.status()]));
    await stale.goto(base + "/?cached-blue");
    assert.ok(staleResponses.some(([p, status]) => p === jsPath(blue.build) && status === 200));
    await stale.click("#calc");
    assert.equal(await stale.$eval("#result", el => el.textContent), "14");
    const fresh = await tab();
    await fresh.goto(base + "/en");
    assert.equal(await fresh.$eval("h1", el => el.textContent), "green-build");
    await green.stop();
    assert.equal((await readLocal(edge.port, "/")).status, 502);
    assert.equal(await edge.switchTo(blue), "SWITCHED");
    await fresh.goto(base + "/en");
    await fresh.click("#calc");
    assert.equal(await fresh.$eval("#result", el => el.textContent), "14");
    assert.equal(await fresh.$eval("h1", el => el.textContent), "blue-build");
  });

test("release validator rejects changed bytes, Windows provenance and active path overlap", t => {
  const root = temporary(t);
  const green = path.join(root, "green"), blue = path.join(root, "blue");
  function write(base, relative, body) {
    const output = path.join(base, relative);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, body);
  }
  const profile = { platform: "linux", arch: "x64", node: "v22.22.0", modules: "127", glibc: "2.39" };
  for (const file of ["web.js", "next.config.js", "proxy.js", ".next/build-manifest.json",
    ".next/routes-manifest.json", ".next/required-server-files.json", ".next/server/pages-manifest.json",
    "public/robots.txt", "public/sitemap.xml", "public/sitemap-0.xml", "public/sitemap-ko.xml",
    "public/sitemap-en.xml", "public/en/sitemap.xml", "content/posts/post.md",
    ".next/static/app.js", ".next/static/app.css"]) write(green, file, "sample");
  write(green, ".next/BUILD_ID", "green-build");
  write(blue, ".next/BUILD_ID", "blue-build");
  write(blue, ".next/static/app.js", "sample");
  write(green, "package.json", '{"dependencies":{"next":"1.0.0"}}');
  write(green, "package-lock.json", '{"packages":{"node_modules/next":{"version":"1.0.0"}}}');
  write(green, "node_modules/next/package.json", '{"version":"1.0.0"}');
  const stamp = "2026-12-12T00:00:00.000Z", commit = "a".repeat(40);
  const manifest = describe(green, commit, stamp, profile);
  write(green, "release.json", JSON.stringify(manifest));
  assert.equal(verify(green, blue, profile).status, "RELEASE_ARTIFACT_VERIFIED");
  assert.throws(() => describe(green, commit, stamp, { ...profile, platform: "win32" }), /LINUX_GLIBC_BUILD_REQUIRED/);
  assert.throws(() => verify(green, blue, { ...profile, glibc: "2.35" }), /BUILD_AND_RUNTIME_PROFILE_MISMATCH/);
  assert.throws(() => verify(green, green, profile), /ACTIVE_AND_CANDIDATE_OVERLAP/);
  write(blue, ".next/static/app.js", "collision");
  assert.throws(() => verify(green, blue, profile), /STATIC_ASSET_PATH_COLLISION/);
  write(blue, ".next/static/app.js", "sample");
  write(green, ".next/static/app.js", "changed");
  assert.throws(() => verify(green, blue, profile), /RELEASE_DIGEST_OR_DEPENDENCY_MISMATCH/);
});

test("preflight prints only loopback candidates and incomplete resource evidence blocks", t => {
  const root = temporary(t);
  fs.writeFileSync(path.join(root, "nginx.conf"), "include *.site;\n# secret token\n");
  fs.writeFileSync(path.join(root, "host.site"), "proxy_pass http://127.0.0.1:8002; access_log /private/foo;\nproxy_pass http://192.0.2.11:9001;");
  const summary = nginxSource(path.join(root, "nginx.conf"));
  assert.deepEqual(summary.directLoopbackPortCandidates, [8002]);
  assert.equal(summary.activeVhostUpstream, "MANUAL_VERIFICATION_REQUIRED");
  assert.doesNotMatch(JSON.stringify(summary), /192\.0\.2\.11|127\.0\.0\.1|\/private\/foo|secret token/);
  assert.equal(evaluate({ memory: { minimumAvailableBytes: 4000000000 } }).status, "RESOURCE_GATE_NOT_PASSED");
});

test("resource policy distinguishes complete synthetic evidence from memory and inode pressure", () => {
  const MiB = 1024 ** 2;
  const evidence = {
    source: "ISOLATED_LINUX_MEASUREMENT", matchesTargetCapacity: true, crawlerCycleCovered: true,
    chromiumIncluded: true, twoWebsMeasured: true, buildOutsideOrigin: true,
    overlapStartedAtUtc: "2026-12-12T00:00:00Z", overlapEndedAtUtc: "2026-12-12T00:15:00Z",
    memory: { totalBytes: 4096 * MiB, minimumAvailableBytes: 1000 * MiB, minimumEffectiveCgroupHeadroomBytes: 950 * MiB,
      webBluePeakPssBytes: 430 * MiB, webGreenPeakPssBytes: 490 * MiB, crawlerTreePeakPssBytes: 900 * MiB,
      oomEvents: 0, fullPsiPeakAvg10Percent: .05, swapTotalBytes: 0 },
    db: { maxConnections: 50, peakConnections: 31, poolTimeouts: 0 },
    disk: { availableBytesBeforeStaging: 4000 * MiB, candidateBytes: 700 * MiB, transferScratchBytes: 700 * MiB,
      freeReserveBytes: 700 * MiB, availableInodesBeforeStaging: 50000, candidateInodes: 10000,
      transferScratchInodes: 50, activeAndRollbackAlreadyAccountedFor: true },
    cpu: { peakOneMinutePercentOfCapacity: 60, latencyWithinAgreedBaseline: true },
    realNginxReloadMeasured: true, reloadAndRollbackPassed: true, upstreamRefusals: 0, http5xx: 0, logCoverageVerified: true,
  };
  assert.equal(evaluate(evidence).status, "MEASURED_RESOURCE_GATE_PASSED");
  evidence.memory.minimumEffectiveCgroupHeadroomBytes = 100 * MiB;
  evidence.disk.availableInodesBeforeStaging = 10100;
  const result = evaluate(evidence);
  assert.equal(result.status, "RESOURCE_GATE_NOT_PASSED");
  assert.equal(result.checks.memory, false);
  assert.equal(result.checks.disk, false);
});
