"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { dates } = require("./phase2-data");

const ROOT = path.resolve(__dirname, "../..");
const OUTPUT = path.join(ROOT, "reports/search-performance/private/monthly");
const sha256 = value => createHash("sha256").update(value).digest("hex");
const json = value => JSON.stringify(value, null, 2) + "\n";
const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

function publish(stage, destination, verifyExisting) {
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  try {
    // A completed directory is nonempty. Rename publishes its manifest and all
    // artifacts at once, and cannot replace another completed directory.
    fs.renameSync(stage, destination);
    return false;
  } catch (error) {
    if (!fs.existsSync(destination)) throw error;
    verifyExisting();
    fs.rmSync(stage, { recursive: true });
    return true;
  }
}

function stageAt(root) {
  const dir = path.join(root, ".staging");
  fs.mkdirSync(dir, { recursive: true });
  return fs.mkdtempSync(path.join(dir, "run-"));
}

function write(stage, file, content) {
  const output = path.join(stage, file);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, content, { flag: "wx" });
}

function bundlePath(root, identity, id) {
  const { scope, datasets } = identity;
  const dimensionKey = sha256(json(Object.keys(datasets).sort())).slice(0, 12);
  return path.join(root, "snapshots", scope.engine, sha256(scope.property).slice(0, 16),
    `${scope.start}_${scope.end}`, scope.searchType, sha256(json(scope.filters)).slice(0, 12), dimensionKey, id);
}

function startBundle(root, scope) {
  const stage = stageAt(root);
  const raw = [];
  const datasets = {};
  const collectedAt = new Date().toISOString();
  return {
    capture(dataset, extension, content, request) {
      const file = `raw/${dataset}/${raw.length}.${extension}`;
      write(stage, file, content);
      raw.push({ dataset, file, request, sha256: sha256(content) });
    },
    dataset(name, rows, info = {}) {
      if (name !== "crawl") rows = rows.map(row => ({
        date: null, page: null, query: null, country: null, device: null,
        clicks: null, impressions: null, ctr: null, reported_ctr: null, position: null, ...row,
      }));
      const observedDates = [...new Set(rows.map(row => row.date).filter(Boolean))].sort();
      const missingMetrics = {};
      for (const metric of info.metrics || ["clicks", "impressions", "ctr", "position"]) {
        const missing = rows.filter(row => row[metric] == null).length;
        if (missing) missingMetrics[metric] = missing;
      }
      const file = `normalized/${name}.json`;
      const content = json(rows);
      write(stage, file, content);
      const observed = new Set(observedDates);
      datasets[name] = {
        status: rows.length ? "OBSERVED" : "NO_DATA",
        ...info, file, sha256: sha256(content), rowCount: rows.length, missingMetrics,
        actualProvidedRange: observedDates.length ? { start: observedDates[0], end: observedDates.at(-1), basis: "RETURNED_DATE_KEYS" }
          : info.coveredPeriod ? { ...info.coveredPeriod, basis: "REQUESTED_OR_DECLARED_AGGREGATE" } : null,
        missingDates: name === "daily" ? dates(scope.start, scope.end).filter(date => !observed.has(date)) : [],
      };
    },
    finish(validation) {
      const identity = { version: 1, scope, raw, datasets, validation };
      const id = sha256(json(identity));
      const manifest = { ...identity, id, collectedAt, state: "COMPLETE" };
      const destination = bundlePath(root, identity, id);
      write(stage, "manifest.json", json(manifest));
      const duplicate = publish(stage, destination, () => {
        const existing = readBundle(root, destination);
        if (existing.manifest.id !== id) throw new Error("SNAPSHOT_ID_MISMATCH");
      });
      return { id, duplicate, path: path.relative(ROOT, destination), validation };
    },
  };
}

function readBundle(root, dir) {
  const manifest = readJson(path.join(dir, "manifest.json"));
  const { id, collectedAt, state, ...identity } = manifest;
  if (state !== "COMPLETE" || !collectedAt || sha256(json(identity)) !== id || bundlePath(root, identity, id) !== dir) {
    throw new Error("INCOMPLETE_OR_INVALID_MANIFEST");
  }
  const contents = {};
  for (const entry of [...identity.raw, ...Object.values(identity.datasets)]) {
    const file = path.resolve(dir, entry.file);
    if (!file.startsWith(dir + path.sep)) throw new Error("INVALID_ARTIFACT_PATH");
    const body = fs.readFileSync(file);
    if (sha256(body) !== entry.sha256) throw new Error("ARTIFACT_HASH_MISMATCH");
    contents[entry.file] = body;
  }
  const rows = Object.fromEntries(Object.entries(identity.datasets).map(([name, dataset]) => [name, JSON.parse(contents[dataset.file])]));
  return { manifest, rows };
}

function listBundles(root) {
  function walk(dir, depth) {
    if (!fs.existsSync(dir)) return [];
    if (depth === 0) return [readBundle(root, dir)];
    return fs.readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory())
      .flatMap(entry => walk(path.join(dir, entry.name), depth - 1));
  }
  return walk(path.join(root, "snapshots"), 7);
}

function saveReport(root, month, report, markdown) {
  const content = json(report);
  const id = sha256(content + markdown);
  const destination = path.join(root, "reports", month, id);
  const stage = stageAt(root);
  write(stage, "report.json", content);
  write(stage, "report.md", markdown);
  const duplicate = publish(stage, destination, () => {
    if (fs.readFileSync(path.join(destination, "report.json"), "utf8") !== content
        || fs.readFileSync(path.join(destination, "report.md"), "utf8") !== markdown) {
      throw new Error("REPORT_CONTENT_MISMATCH");
    }
  });
  return { id, duplicate, path: path.relative(ROOT, destination) };
}

module.exports = { ROOT, OUTPUT, sha256, json, readJson, startBundle, listBundles, saveReport };
