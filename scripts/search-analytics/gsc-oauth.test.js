"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { createHash, generateKeyPairSync } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { google } = require("googleapis");
const { GSC_READONLY_SCOPE, createGscService } = require("./run");
const { checkConfig, collectGsc } = require("./monthly-inputs");
const { oauthConfiguration, readToken, login, oauthGscService } = require("./gsc-oauth");
const { saveToken } = require("./gsc-oauth-files");

const PROPERTY = "sc-domain:finmaphub.com";
const CLIENT_ID = "fixture-desktop-client";
const CLIENT_SECRET = "fixture-client-secret-do-not-log";
const CODE = "fixture-authorization-code-do-not-log";
const REFRESH = "fixture-refresh-token-do-not-log";
const ACCESS = "fixture-access-token-do-not-log";

function settings(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "finmap-gsc-oauth-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const env = {
    GSC_AUTH_MODE: "oauth", GSC_PROPERTIES: PROPERTY, GSC_OAUTH_CLIENT_FILE: path.join(dir, "client.json"),
    GSC_OAUTH_TOKEN_FILE: path.join(dir, "token.json"),
  };
  const writeClient = value => fs.writeFileSync(env.GSC_OAUTH_CLIENT_FILE, JSON.stringify(value));
  writeClient({ installed: { client_id: CLIENT_ID, client_secret: CLIENT_SECRET } });
  return { env, dir, writeClient, config: oauthConfiguration(env, PROPERTY) };
}

function token(overrides = {}) {
  return { version: 1, property: PROPERTY, clientId: CLIENT_ID, scope: GSC_READONLY_SCOPE, refreshToken: REFRESH, ...overrides };
}

function mockOAuth({ property = PROPERTY, request = {}, grant = {} } = {}) {
  const calls = { exchanges: 0 };
  function callback(url) {
    const auth = new URL(url);
    const redirect = new URL(auth.searchParams.get("redirect_uri"));
    assert.equal(redirect.hostname, "127.0.0.1");
    assert.equal(redirect.protocol, "http:");
    redirect.search = new URLSearchParams({ state: auth.searchParams.get("state"), code: CODE, ...request });
    return redirect;
  }
  return {
    calls, callback,
    options: {
      openBrowser: async url => { await fetch(callback(url)); },
      clientFactory: () => ({
        generateAuthUrl(params) {
          calls.params = params;
          return "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams(params);
        },
        async getToken(params) {
          calls.exchanges++;
          calls.exchange = params;
          return { tokens: { access_token: ACCESS, refresh_token: REFRESH, scope: GSC_READONLY_SCOPE, ...grant } };
        },
        setCredentials(credentials) { calls.credentials = credentials; },
      }),
      serviceFactory: async () => ({ sites: { list: async () => ({ data: { siteEntry: [
        { siteUrl: property, permissionLevel: "siteRestrictedUser" },
      ] } }) } }),
      timeoutMs: 3000,
    },
  };
}

test("local check distinguishes missing token, malformed JSON, type and missing client ID", t => {
  const { env, writeClient } = settings(t);
  assert.deepEqual(checkConfig({ ...env, GOOGLE_APPLICATION_CREDENTIALS: "ignored" }).gsc,
    { status: "AUTH_RELOGIN_REQUIRED", authMode: "oauth" });
  fs.writeFileSync(env.GSC_OAUTH_CLIENT_FILE, "{");
  assert.equal(checkConfig(env).gsc.code, "OAUTH_CLIENT_JSON_INVALID");
  writeClient({ web: { client_id: CLIENT_ID, client_secret: CLIENT_SECRET } });
  assert.equal(checkConfig(env).gsc.code, "OAUTH_DESKTOP_CLIENT_REQUIRED");
  writeClient({ type: "service_account" });
  assert.equal(checkConfig(env).gsc.code, "OAUTH_DESKTOP_CLIENT_REQUIRED");
  writeClient({ installed: { client_secret: CLIENT_SECRET } });
  assert.equal(checkConfig(env).gsc.code, "OAUTH_CLIENT_ID_REQUIRED");
});

test("secret locations reject Git paths and different properties or clients cannot reuse tokens", t => {
  const { env, dir, config } = settings(t);
  const other = path.join(dir, "git");
  fs.mkdirSync(other);
  fs.mkdirSync(path.join(other, ".git"));
  assert.throws(() => oauthConfiguration({ ...env, GSC_OAUTH_TOKEN_FILE: path.join(other, "token.json") }, PROPERTY),
    /OAUTH_SECRET_PATH_INSIDE_GIT/);
  saveToken(config.tokenFile, token());
  assert.equal(checkConfig(env).gsc.status, "CONFIGURED_NOT_LIVE_VERIFIED");
  assert.throws(() => readToken({ ...config, property: "sc-domain:other.example" }), /AUTH_RELOGIN_REQUIRED/);
  assert.throws(() => readToken({ ...config, clientId: "another-client" }), /AUTH_RELOGIN_REQUIRED/);
});

test("offline readonly PKCE loopback exchanges a code at most once and replaces safely", async t => {
  const { env, config } = settings(t);
  saveToken(config.tokenFile, token({ refreshToken: "fixture-previous-refresh" }));
  const mock = mockOAuth();
  mock.options.openBrowser = async url => {
    const redirect = mock.callback(url);
    const first = await fetch(redirect);
    assert.equal(first.status, 200);
    assert.doesNotMatch(await first.text(), new RegExp(CODE));
    const second = await fetch(redirect).catch(() => null);
    assert.ok(!second || second.status === 409);
  };
  const result = await login(config, mock.options);
  assert.deepEqual(result, { status: "OAUTH_LOGIN_PROPERTY_VERIFIED", propertyVerified: true });
  assert.equal(mock.calls.exchanges, 1);
  assert.equal(mock.calls.params.access_type, "offline");
  assert.deepEqual(mock.calls.params.scope, [GSC_READONLY_SCOPE]);
  assert.equal(mock.calls.params.code_challenge_method, "S256");
  assert.equal(mock.calls.params.code_challenge, createHash("sha256").update(mock.calls.exchange.codeVerifier).digest("base64url"));
  assert.equal(mock.calls.exchange.code, CODE);
  assert.equal(mock.calls.exchange.redirect_uri, mock.calls.params.redirect_uri);
  assert.equal(readToken(config).refreshToken, REFRESH);
  assert.equal(checkConfig(env).gsc.status, "CONFIGURED_NOT_LIVE_VERIFIED");
  for (const secret of [ACCESS, CODE, CLIENT_SECRET]) assert.ok(!fs.readFileSync(config.tokenFile, "utf8").includes(secret));
});

test("cancel, wrong state, and denied property preserve an existing token byte for byte", async t => {
  const { config } = settings(t);
  saveToken(config.tokenFile, token());
  const before = fs.readFileSync(config.tokenFile);
  for (const [mockParameters, expected, exchanges] of [
    [{ request: { error: "access_denied" } }, /OAUTH_LOGIN_CANCELLED/, 0],
    [{ request: { state: "wrong-state" } }, /OAUTH_STATE_MISMATCH/, 0],
    [{ property: "sc-domain:another.example" }, /PROPERTY_ACCESS_NOT_VERIFIED/, 1],
  ]) {
    const mock = mockOAuth(mockParameters);
    await assert.rejects(login(config, mock.options), expected);
    assert.equal(mock.calls.exchanges, exchanges);
    assert.deepEqual(fs.readFileSync(config.tokenFile), before);
  }
});

test("browser timeout and local cancellation do not create a token", async t => {
  const { config } = settings(t);
  const mock = mockOAuth();
  await assert.rejects(login(config, { ...mock.options, openBrowser: async () => {}, timeoutMs: 30 }), /OAUTH_LOGIN_TIMEOUT/);
  const cancellation = new AbortController();
  await assert.rejects(login(config, { ...mock.options, signal: cancellation.signal,
    openBrowser: async () => cancellation.abort() }), /OAUTH_LOGIN_CANCELLED/);
  assert.equal(mock.calls.exchanges, 0);
  assert.equal(fs.existsSync(config.tokenFile), false);
});

test("token reuse passes only the bound refresh credential to OAuth2Client", async t => {
  const { config } = settings(t);
  saveToken(config.tokenFile, token());
  const client = { setCredentials(value) { assert.deepEqual(value, { refresh_token: REFRESH }); } };
  await oauthGscService(config, { clientFactory: () => client, serviceFactory: async passed => assert.equal(passed, client) });
  saveToken(config.tokenFile, token({ expiresAt: Date.now() - 1000 }));
  await assert.rejects(oauthGscService(config, { clientFactory: () => assert.fail("expired token reused") }), /AUTH_RELOGIN_REQUIRED/);
});

test("expired refresh token maps to relogin without publishing provider secrets", async () => {
  const privateError = Object.assign(new Error("provider: " + REFRESH), { response: { status: 400, data: { error: "invalid_grant" } } });
  const service = { sites: { list: async () => { throw privateError; } } };
  const bundle = { capture() { assert.fail("invalid response was captured"); } };
  const result = await collectGsc(bundle, { property: PROPERTY }, { oauth: true, serviceFactory: async () => service });
  assert.equal(result.status, "AUTH_RELOGIN_REQUIRED");
  assert.ok(!JSON.stringify(result).includes(REFRESH));
  assert.equal((await collectGsc(bundle, { property: PROPERTY }, { serviceFactory: async () => service })).status, "CONNECTION_FAILED");
});

test("service-account mode remains default and builds the same GoogleAuth client", async t => {
  const { dir, env } = settings(t);
  const filename = path.join(dir, "service.json");
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 1024, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
  fs.writeFileSync(filename, JSON.stringify({ type: "service_account", client_email: "fixture@example.test", private_key: privateKey }));
  assert.equal(checkConfig({ GSC_PROPERTIES: PROPERTY, GOOGLE_APPLICATION_CREDENTIALS: filename }).gsc.authMode, "service_account");
  assert.equal(checkConfig({ ...env, GSC_AUTH_MODE: "service_account", GOOGLE_APPLICATION_CREDENTIALS: filename }).gsc.status,
    "CONFIGURED_NOT_LIVE_VERIFIED");
  const auth = { fixture: true };
  t.mock.method(google.auth.GoogleAuth.prototype, "getClient", async function () {
    assert.deepEqual(this.scopes, [GSC_READONLY_SCOPE]);
    return auth;
  });
  t.mock.method(google, "webmasters", settings => { assert.equal(settings.auth, auth); return "mock-service"; });
  assert.equal(await createGscService(), "mock-service");
});

test("configured OAuth does not trigger external access for check or implicit collect", t => {
  const { env, dir, config } = settings(t);
  saveToken(config.tokenFile, token());
  for (const [args, status] of [
    [["check"], "CONFIGURED_NOT_LIVE_VERIFIED"],
    [["collect", "--engine=gsc", "--month=2026-11"], "EXPLICIT_LIVE_FLAG_REQUIRED"],
  ]) {
    const result = spawnSync(process.execPath, [path.join(__dirname, "monthly.js"), ...args], {
      cwd: dir, env: { ...process.env, ...env }, encoding: "utf8",
    });
    const parsed = JSON.parse(result.stdout);
    assert.equal(parsed.networkAttempted, false);
    assert.equal(parsed.gsc?.status ?? parsed.status, status);
    for (const secret of [REFRESH, CLIENT_SECRET, ACCESS, CODE]) assert.ok(!(result.stdout + result.stderr).includes(secret));
  }
});

test("exchange errors cannot include provider text, codes, or token values in the CLI error", async t => {
  const { config } = settings(t);
  const mock = mockOAuth();
  const factory = mock.options.clientFactory;
  mock.options.clientFactory = () => ({
    ...factory(), getToken: async () => { throw new Error([CLIENT_SECRET, CODE, REFRESH, ACCESS].join(" ")); },
  });
  await assert.rejects(login(config, mock.options), { message: "OAUTH_TOKEN_EXCHANGE_FAILED" });
  assert.equal(fs.existsSync(config.tokenFile), false);
});
