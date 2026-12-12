"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");

const FILES = ["web.js", "next.config.js", "proxy.js", "package.json", "package-lock.json", ".next/BUILD_ID",
  ".next/build-manifest.json", ".next/routes-manifest.json", ".next/required-server-files.json",
  ".next/server/pages-manifest.json", "public/robots.txt", "public/sitemap.xml", "public/sitemap-0.xml",
  "public/sitemap-ko.xml", "public/sitemap-en.xml", "public/en/sitemap.xml"];
const TREES = [".next", "public", "content", "pages", "_components", "lib", "config", "styles"];
const OPTIONAL_FILES = ["jsconfig.json", "tsconfig.json"];

function fail(code) { throw new Error(code); }

function digest(file) {
  const hash = createHash("sha256");
  const fd = fs.openSync(file, "r");
  try {
    const chunk = Buffer.alloc(65536);
    for (let n; (n = fs.readSync(fd, chunk, 0, chunk.length, null));) hash.update(chunk.subarray(0, n));
    return hash.digest("hex");
  } finally { fs.closeSync(fd); }
}

function physical(file) {
  const resolved = path.resolve(file);
  const real = fs.realpathSync(resolved);
  if (path.relative(resolved, real)) fail("PHYSICAL_RELEASE_DIRECTORY_REQUIRED");
  if (!fs.statSync(real).isDirectory()) fail("PHYSICAL_RELEASE_DIRECTORY_REQUIRED");
  return real;
}

function within(root, candidate) {
  const rel = path.relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel));
}

function profile() {
  return { platform: process.platform, arch: process.arch, node: process.version,
    modules: process.versions.modules, glibc: process.report.getReport().header.glibcVersionRuntime || null };
}

function inventory(root) {
  const files = new Set();
  function visit(relative) {
    if (/^(?:\.next\/(?:cache|diagnostics)(?:\/|$))/.test(relative)) return;
    const entry = path.join(root, relative);
    const stat = fs.lstatSync(entry);
    if (stat.isDirectory()) fs.readdirSync(entry).sort().forEach(child => visit(relative + "/" + child));
    else if (stat.isFile()) files.add(relative);
    else fail("LINK_OR_SPECIAL_RELEASE_FILE");
  }
  for (const required of FILES) {
    const file = path.join(root, required);
    if (!fs.lstatSync(file).isFile() || !within(root, fs.realpathSync(file))) fail("REQUIRED_FILE_INVALID");
    files.add(required);
  }
  for (const tree of TREES) {
    if (fs.existsSync(path.join(root, tree))) visit(tree);
  }
  for (const file of OPTIONAL_FILES) if (fs.existsSync(path.join(root, file))) visit(file);
  if (!["content", ".next/static", ".next/server"].every(dir => [...files].some(file => file.startsWith(dir + "/")))
      || ![...files].some(file => file.startsWith(".next/static/") && file.endsWith(".js"))
      || ![...files].some(file => file.startsWith(".next/static/") && file.endsWith(".css"))) fail("RUNTIME_TREE_INCOMPLETE");
  return Object.fromEntries([...files].sort().map(file => [file, digest(path.join(root, file))]));
}

function dependencies(root) {
  const read = name => JSON.parse(fs.readFileSync(path.join(root, name), "utf8"));
  const pkg = read("package.json");
  const packages = read("package-lock.json").packages;
  if (!pkg.dependencies || !packages) fail("DEPENDENCY_LOCK_INVALID");
  const versions = {};
  for (const name of Object.keys(pkg.dependencies).sort()) {
    if (!/^(?:@[a-z0-9_.-]+\/)?[a-z0-9_.-]+$/i.test(name) || name.split("/").some(x => x === "." || x === "..")) {
      fail("INVALID_DEPENDENCY_NAME");
    }
    const relative = "node_modules/" + name + "/package.json";
    const file = path.join(root, relative);
    if (!within(root, fs.realpathSync(file))) fail("DEPENDENCY_OUTSIDE_RELEASE");
    const installed = read(relative);
    if (!installed.version || installed.version !== packages["node_modules/" + name]?.version) fail("DEPENDENCY_VERSION_MISMATCH");
    versions[name] = installed.version;
  }
  return versions;
}

function describe(root, commit, builtAt, buildProfile = profile()) {
  root = physical(root);
  if (!/^[a-f0-9]{40}$/.test(commit || "") || !/^\d{4}-\d{2}-\d{2}T\d\d:\d\d:\d\d\.\d{3}Z$/.test(builtAt || "")
      || new Date(builtAt).toISOString() !== builtAt) fail("MISSING_BUILD_PROVENANCE");
  if (buildProfile.platform !== "linux" || !buildProfile.glibc) fail("LINUX_GLIBC_BUILD_REQUIRED");
  const files = inventory(root);
  const buildId = fs.readFileSync(path.join(root, ".next/BUILD_ID"), "utf8").trim();
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(buildId)) fail("INVALID_BUILD_ID");
  return { version: 1, commit, builtAt, buildId, buildProfile, dependencies: dependencies(root), files };
}

function verify(root, activeRoot, runtime = profile()) {
  root = physical(root);
  activeRoot = physical(activeRoot);
  if (within(root, activeRoot) || within(activeRoot, root)) fail("ACTIVE_AND_CANDIDATE_OVERLAP");
  const file = path.join(root, "release.json");
  if (!fs.lstatSync(file).isFile()) fail("INVALID_RELEASE_MANIFEST");
  const manifest = JSON.parse(fs.readFileSync(file, "utf8"));
  if (manifest.version !== 1 || !manifest.buildProfile || Object.keys(runtime).some(key => runtime[key] !== manifest.buildProfile[key])) {
    fail("BUILD_AND_RUNTIME_PROFILE_MISMATCH");
  }
  const actual = describe(root, manifest.commit, manifest.builtAt, runtime);
  if (manifest.buildId !== actual.buildId) fail("BUILD_ID_MISMATCH");
  const activeBuild = fs.readFileSync(path.join(activeRoot, ".next/BUILD_ID"), "utf8").trim();
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(activeBuild) || activeBuild === actual.buildId) fail("ACTIVE_BUILD_ID_NOT_DISTINCT");
  for (const field of ["files", "dependencies"]) {
    const expected = manifest[field] || {};
    const values = actual[field];
    if (Object.keys(values).length !== Object.keys(expected).length
        || Object.keys(values).some(key => values[key] !== expected[key])) fail("RELEASE_DIGEST_OR_DEPENDENCY_MISMATCH");
  }
  if (!fs.statSync(path.join(activeRoot, ".next/static")).isDirectory()) fail("ACTIVE_ASSET_TREE_REQUIRED");
  for (const [name, sha] of Object.entries(actual.files)) {
    if (!name.startsWith(".next/static/")) continue;
    const existing = path.join(activeRoot, name);
    const stat = fs.lstatSync(existing, { throwIfNoEntry: false });
    if (stat && (!stat.isFile() || !within(activeRoot, fs.realpathSync(existing)) || digest(existing) !== sha)) {
      fail("STATIC_ASSET_PATH_COLLISION");
    }
  }
  return { status: "RELEASE_ARTIFACT_VERIFIED", commit: actual.commit, buildId: actual.buildId,
    checkedFiles: Object.keys(actual.files).length, nativeRuntimeSmoke: "NOT_TESTED" };
}

if (require.main === module) {
  const [action, root, arg, builtAt, ...extra] = process.argv.slice(2);
  try {
    if (!root || !arg || extra.length || (action === "verify" && builtAt)) fail("INVALID_ARGUMENTS");
    const out = action === "record" ? describe(root, arg, builtAt) : action === "verify" ? verify(root, arg) : fail("INVALID_ARGUMENTS");
    console.log(JSON.stringify(out, null, 2));
  } catch (error) {
    console.log(JSON.stringify({ status: "RELEASE_NOT_VERIFIED", code: /^[A-Z][A-Z0-9_]{5,65}$/.test(error.message)
      ? error.message : "RELEASE_INPUT_UNAVAILABLE" }));
    process.exitCode = 1;
  }
}
module.exports = { describe, verify, profile };
