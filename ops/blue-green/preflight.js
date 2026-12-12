"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { sparePort } = require("./ready");

const MANUAL = "MANUAL_VERIFICATION_REQUIRED";
const read = file => { try { return fs.readFileSync(file, "utf8"); } catch { return null; } };
const link = file => { try { return fs.realpathSync(file); } catch { return null; } };
const exists = file => { try { return fs.statSync(file); } catch { return null; } };
const approvedPath = value => typeof value === "string" && /^\/[A-Za-z0-9_./ -]+$/.test(value)
  && !/\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(value) ? value : null;

function procList(proc = "/proc") {
  const rows = [];
  for (const dir of fs.readdirSync(proc).filter(part => /^\d+$/.test(part))) {
    const status = read(path.join(proc, dir, "status"));
    if (!status) continue;
    const pid = +dir, ppid = Number(status.match(/^PPid:\s+(\d+)/m)?.[1]);
    const args = (read(path.join(proc, dir, "cmdline")) || "").split("\0");
    const name = read(path.join(proc, dir, "comm"))?.trim();
    rows.push({ pid, ppid, args, name, rssKiB: Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1]) || null });
  }
  return rows;
}

function processSummary(rows) {
  const daemon = rows.filter(p => /^PM2 v[\d.]+: God Daemon/.test(p.args[0]));
  const managed = rows.filter(p => daemon.some(parent => parent.pid === p.ppid));
  const web = managed.filter(p => p.name === "finmap" || p.args[0] === "finmap");
  const crawler = managed.filter(p => p.name === "finmap-crawler" || p.args[0] === "finmap-crawler");
  const result = (roots, requestedScript) => roots.map(p => {
    const cwd = approvedPath(link("/proc/" + p.pid + "/cwd"));
    // A process title can hide the original command. A file in cwd proves only a candidate.
    const explicit = p.args.find(a => a === requestedScript || a.endsWith("/" + requestedScript));
    const entry = (read("/proc/" + p.pid + "/environ") || "").split("\0").find(value => value.startsWith("pm_exec_path="));
    const pm2Path = entry?.slice("pm_exec_path=".length);
    const selected = explicit || (pm2Path?.endsWith("/" + requestedScript) ? pm2Path : null);
    const script = selected && cwd ? approvedPath(link(path.resolve(cwd, selected))) : null;
    const tree = [p];
    for (let index = 0; index < tree.length; index++) tree.push(...rows.filter(r => r.ppid === tree[index].pid && r.pid !== r.ppid));
    return {
      pid: p.pid, cwd: cwd || MANUAL, script: script || MANUAL,
      scriptEvidence: script ? explicit ? "PROCESS_COMMAND_LINE" : "PM2_EXEC_PATH_ONLY" : MANUAL,
      possibleScript: !script && cwd && exists(path.join(cwd, requestedScript)) ? requestedScript : undefined,
      rssTreeKiB: tree.some(r => r.rssKiB === null) ? null : tree.reduce((n, r) => n + r.rssKiB, 0),
      pssTreeKiB: (() => {
        const values = tree.map(r => Number(read("/proc/" + r.pid + "/smaps_rollup")?.match(/^Pss:\s+(\d+)/m)?.[1]));
        return values.every(Number.isFinite) ? values.reduce((n, v) => n + v, 0) : null;
      })(),
      descendants: tree.length - 1,
    };
  });
  return {
    pm2Versions: daemon.length ? [...new Set(daemon.map(p => p.args[0].match(/^PM2 v([\d.]+)/)[1]))] : MANUAL,
    web: web.length ? result(web, "web.js") : MANUAL,
    crawler: crawler.length ? result(crawler, "server/crawler/runner.js") : MANUAL,
    nginxProcessCount: rows.filter(p => p.name === "nginx").length,
  };
}

function listenPorts(files = ["/proc/net/tcp", "/proc/net/tcp6"]) {
  const inputs = files.map(read);
  if (inputs.some(value => value === null)) return null;
  return new Set(inputs.flatMap(input => input.split("\n").flatMap(line => {
    const fields = line.trim().split(/\s+/);
    return fields[3] === "0A" ? [parseInt(fields[1].split(":")[1], 16)] : [];
  })));
}

function nginxSource(root) {
  const visited = new Set();
  const includeGaps = [];
  const directPorts = new Set();
  const upstreamPorts = new Set();
  let access = 0, errors = 0, correlationFields = false, includeDirectives = 0;
  const rootDir = path.dirname(root);
  function visit(file) {
    const resolved = link(file);
    if (!resolved) { includeGaps.push("UNREADABLE_INCLUDE"); return; }
    if (visited.has(resolved)) return;
    if (visited.size >= 256) { includeGaps.push("INCLUDE_LIMIT"); return; }
    visited.add(resolved);
    const source = read(resolved);
    if (source == null) { includeGaps.push("UNREADABLE_INCLUDE"); return; }
    const body = source.replace(/#[^\r\n]*/g, "");
    for (const m of body.matchAll(/\binclude\s+([^;]+);/g)) {
      includeDirectives++;
      const value = m[1].trim().replace(/^(['"])(.*)\1$/, "$2");
      if (!/^[A-Za-z0-9_./?*-]+$/.test(value)) { includeGaps.push("DYNAMIC_INCLUDE"); continue; }
      const target = path.resolve(rootDir, value);
      const files = /[*?]/.test(target) ? fs.globSync(target) : [target];
      for (const name of files) visit(name);
    }
    for (const m of body.matchAll(/\bproxy_pass\s+https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):(\d+)/g)) directPorts.add(+m[1]);
    for (const m of body.matchAll(/\bserver\s+(?:127\.0\.0\.1|localhost|\[::1\]):(\d+)/g)) upstreamPorts.add(+m[1]);
    access += [...body.matchAll(/\baccess_log\s+(?!off\b)[^;]+;/g)].length;
    errors += [...body.matchAll(/\berror_log\s+(?!off\b)[^;]+;/g)].length;
    correlationFields ||= /\$upstream_status\b/.test(body) && /\$status\b/.test(body)
      && /\$(?:http_cf_ray|request_id)\b/.test(body);
  }
  visit(root);
  return {
    readableFiles: visited.size, includeDirectives, includeGaps: [...new Set(includeGaps)],
    directLoopbackPortCandidates: [...directPorts], upstreamLoopbackPortCandidates: [...upstreamPorts],
    activeVhostUpstream: MANUAL, accessLogDirectiveCount: access, errorLogDirectiveCount: errors,
    candidateCorrelationFields: correlationFields, actualLogCoverage: MANUAL,
  };
}

function memSnapshot() {
  const info = read("/proc/meminfo") || "";
  const get = key => Number(info.match(new RegExp("^" + key + ":\\s+(\\d+)", "m"))?.[1]) || (info.includes(key + ":") ? 0 : null);
  const psi = kind => (read("/proc/pressure/" + kind) || "").split("\n").filter(line => /^(some|full) avg10=[0-9.]+ avg60=[0-9.]+ avg300=[0-9.]+ total=\d+$/.test(line));
  return {
    totalKiB: get("MemTotal"), availableKiB: get("MemAvailable"), swapTotalKiB: get("SwapTotal"),
    memoryPressure: psi("memory"), cpuPressure: psi("cpu"), ioPressure: psi("io"),
    memoryCgroupLimitBytes: read("/sys/fs/cgroup/memory.max")?.trim() || null,
    logicalCpuCount: require("node:os").availableParallelism(), resourceGate: "RESOURCE_GATE_NOT_PASSED",
  };
}

function disk(dir) {
  try {
    const s = fs.statfsSync(dir);
    return { availableBytes: s.bavail * s.bsize, availableInodes: s.ffree, totalBytes: s.blocks * s.bsize };
  } catch { return MANUAL; }
}

function logEvidence(dir, pattern) {
  try {
    const names = fs.readdirSync(dir).filter(name => pattern.test(name));
    return { matchingFiles: names.length, readableFiles: names.filter(name => {
      try { fs.accessSync(path.join(dir, name), fs.constants.R_OK); return true; } catch { return false; }
    }).length, coverage: MANUAL };
  } catch { return MANUAL; }
}

function inspect({ port, nginx, releases, pm2 }) {
  const base = {
    nodeVersion: process.version, platform: process.platform, architecture: process.arch, sparePort: sparePort(port),
    buildPath: MANUAL, deployPath: MANUAL, resourceGate: "RESOURCE_GATE_NOT_PASSED",
  };
  if (process.platform !== "linux") return { ...base, status: MANUAL, reason: "LINUX_RUNTIME_REQUIRED" };
  const processes = processSummary(procList());
  const ports = listenPorts();
  const releaseCandidates = (() => {
    try {
      return fs.readdirSync(releases, { withFileTypes: true }).filter(item => item.isDirectory()
        && /^[A-Za-z0-9_.-]{1,80}$/.test(item.name) && !/\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(item.name))
        .map(({ name }) => ({
          name, buildIdPresent: Boolean(exists(path.join(releases, name, ".next", "BUILD_ID"))),
          webEntryPresent: Boolean(exists(path.join(releases, name, "web.js"))),
          manifestPresent: Boolean(exists(path.join(releases, name, "release.json"))),
        }));
    } catch { return MANUAL; }
  })();
  return {
    ...base, status: "READ_ONLY_OBSERVATIONS", processes, nginx: nginxSource(nginx),
    port8002Listening: ports ? ports.has(8002) : MANUAL,
    sparePortObservation: ports ? ports.has(+port) ? "LISTENER_PRESENT" : "NO_TCP_LISTENER_IN_CURRENT_NAMESPACE" : MANUAL,
    resources: memSnapshot(), disk: { releaseRoot: disk(releases), currentDirectory: disk(process.cwd()) },
    releases: releaseCandidates,
    logs: { nginx: logEvidence("/var/log/nginx", /^(?:access|error)\.log/), pm2: logEvidence(path.join(pm2, "logs"), /^finmap[-.].*\.log/) },
  };
}

if (require.main === module) {
  const [port, releases, nginx = "/etc/nginx/nginx.conf", pm2 = process.env.PM2_HOME || path.join(require("node:os").homedir(), ".pm2"), ...extra] = process.argv.slice(2);
  try {
    if (!releases || extra.length) throw new Error();
    console.log(JSON.stringify(inspect({ port, releases, nginx, pm2 }), null, 2));
  } catch {
    console.log(JSON.stringify({ status: MANUAL, reason: "INVALID_ARGUMENT_OR_UNREADABLE_SYSTEM" }));
    process.exitCode = 1;
  }
}
module.exports = { inspect, nginxSource, listenPorts };
