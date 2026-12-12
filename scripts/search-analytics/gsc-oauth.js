"use strict";

const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { createHash, randomBytes, timingSafeEqual } = require("node:crypto");
const { execFile } = require("node:child_process");
const { createGscService, verifyGscProperty, GSC_READONLY_SCOPE } = require("./run");
const { secretFile, fileKey, tokenPermissions, saveToken, openWindowsBrowser } = require("./gsc-oauth-files");

const ROOT = path.resolve(__dirname, "../..");
const LOOPBACK = "127.0.0.1";

function authMode(env) {
  const mode = env.GSC_AUTH_MODE?.trim().toLowerCase() || "service_account";
  if (!["service_account", "oauth"].includes(mode)) throw new Error("GSC_AUTH_MODE_INVALID");
  return mode;
}

function readJson(file, code) {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(fs.readFileSync(file));
    return JSON.parse(text);
  } catch { throw new Error(code); }
}

function oauthConfiguration(env, property, repository = ROOT) {
  if (!env.GSC_OAUTH_CLIENT_FILE || !env.GSC_OAUTH_TOKEN_FILE || !property) {
    throw new Error("AUTH_CONFIGURATION_REQUIRED");
  }
  const clientFile = secretFile(env.GSC_OAUTH_CLIENT_FILE, repository);
  const tokenFile = secretFile(env.GSC_OAUTH_TOKEN_FILE, repository, { missingAllowed: true });
  if (fileKey(clientFile) === fileKey(tokenFile)) throw new Error("OAUTH_FILES_MUST_BE_DISTINCT");
  const document = readJson(clientFile, "OAUTH_CLIENT_JSON_INVALID");
  const installed = document?.installed;
  if (!installed || typeof installed !== "object" || Array.isArray(installed) || document.web) {
    throw new Error("OAUTH_DESKTOP_CLIENT_REQUIRED");
  }
  if (typeof installed.client_id !== "string" || !installed.client_id.trim()) throw new Error("OAUTH_CLIENT_ID_REQUIRED");
  if (typeof installed.client_secret !== "string" || !installed.client_secret.trim()) throw new Error("OAUTH_CLIENT_SECRET_REQUIRED");
  return { clientId: installed.client_id, clientSecret: installed.client_secret, tokenFile, property };
}

function readToken({ tokenFile, clientId, property }) {
  if (!fs.existsSync(tokenFile)) throw new Error("AUTH_RELOGIN_REQUIRED");
  tokenPermissions(tokenFile);
  const token = readJson(tokenFile, "AUTH_RELOGIN_REQUIRED");
  if (token?.version !== 1 || token.clientId !== clientId || token.property !== property
      || token.scope !== GSC_READONLY_SCOPE || typeof token.refreshToken !== "string" || !token.refreshToken.trim()
      || (token.expiresAt != null && (!Number.isFinite(token.expiresAt) || token.expiresAt <= Date.now()))) {
    throw new Error("AUTH_RELOGIN_REQUIRED");
  }
  return token;
}

function createOAuthClient(config, redirectUri) {
  const { google } = require("googleapis");
  return new google.auth.OAuth2({
    clientId: config.clientId, clientSecret: config.clientSecret, redirectUri, transporterOptions: { timeout: 30000 },
  });
}

async function oauthGscService(config, { clientFactory = createOAuthClient, serviceFactory = createGscService } = {}) {
  const record = readToken(config);
  const client = clientFactory(config);
  client.setCredentials({ refresh_token: record.refreshToken });
  return serviceFactory(client);
}

function needsRelogin(error) {
  for (let item = error; item; item = item.cause) {
    if (item.message === "AUTH_RELOGIN_REQUIRED" || item.response?.data?.error === "invalid_grant"
        || /^invalid_grant(?:$|:)/.test(item.message || "")) return true;
  }
  return false;
}

function defaultBrowser(url) {
  if (process.platform === "win32") return Promise.resolve().then(() => openWindowsBrowser(url));
  return new Promise((resolve, reject) => {
    const browser = process.platform === "darwin" ? "open" : "xdg-open";
    execFile(browser, [url], { timeout: 15000 }, error => error ? reject(new Error("OAUTH_BROWSER_OPEN_FAILED")) : resolve());
  });
}

function equalState(actual, expected) {
  const received = Buffer.from(actual || "");
  const required = Buffer.from(expected);
  return received.length === required.length && timingSafeEqual(received, required);
}

async function authorize({ openBrowser, makeUrl, state, timeoutMs, signal }) {
  let settle;
  let port;
  let settled = false;
  const callback = new Promise(resolve => { settle = resolve; });
  const finish = result => {
    if (!settled) {
      settled = true;
      settle(result);
    }
  };
  const server = http.createServer((request, response) => {
    const reply = (status, text) => {
      response.writeHead(status, {
        "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer", Connection: "close",
      });
      response.end(text);
    };
    if (request.method !== "GET" || request.headers.host !== `${LOOPBACK}:${port}` || !request.url?.startsWith("/")) {
      return reply(404, "Not found.");
    }
    let received;
    try {
      received = new URL(`http://${LOOPBACK}:${port}${request.url}`);
    } catch { return reply(404, "Not found."); }
    const params = received.searchParams;
    if (received.pathname !== "/" || !["state", "code", "error"].some(key => params.has(key))) {
      return reply(404, "Not found.");
    }
    if (settled) return reply(409, "This login attempt is closed.");
    if (params.getAll("state").length !== 1 || !equalState(params.get("state"), state)) {
      finish({ failure: "OAUTH_STATE_MISMATCH" });
      return reply(400, "Login state verification failed. Return to FinMap.");
    }
    if (params.has("error")) {
      finish({ failure: params.get("error") === "access_denied" ? "OAUTH_LOGIN_CANCELLED" : "OAUTH_AUTHORIZATION_FAILED" });
      return reply(400, "Authorization did not complete. Return to FinMap.");
    }
    if (params.getAll("code").length !== 1 || !params.get("code")) {
      finish({ failure: "OAUTH_CALLBACK_CODE_INVALID" });
      return reply(400, "Authorization code missing. Return to FinMap.");
    }
    finish({ code: params.get("code") });
    return reply(200, "Authorization received. Return to FinMap for the result.");
  });
  const cancel = () => finish({ failure: "OAUTH_LOGIN_CANCELLED" });
  let timer;
  try {
    await new Promise((resolve, reject) => {
      server.once("error", () => reject(new Error("OAUTH_LOOPBACK_UNAVAILABLE")));
      server.listen(0, LOOPBACK, resolve);
    });
    port = server.address().port;
    const redirectUri = `http://${LOOPBACK}:${port}/`;
    timer = setTimeout(() => finish({ failure: "OAUTH_LOGIN_TIMEOUT" }), timeoutMs);
    signal?.addEventListener("abort", cancel, { once: true });
    if (signal?.aborted) cancel();
    if (!settled) {
      let url;
      try { url = makeUrl(redirectUri); } catch { throw new Error("OAUTH_AUTHORIZATION_URL_FAILED"); }
      Promise.resolve().then(() => openBrowser(url)).catch(() => finish({ failure: "OAUTH_BROWSER_OPEN_FAILED" }));
    }
    const result = await callback;
    if (result.failure) throw new Error(result.failure);
    return { code: result.code, redirectUri };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
    server.close();
    setTimeout(() => server.closeAllConnections(), 1000).unref();
  }
}

async function login(config, { openBrowser = defaultBrowser, clientFactory = createOAuthClient,
  serviceFactory = createGscService, timeoutMs = 5 * 60 * 1000, signal } = {}) {
  if (fs.existsSync(config.tokenFile)) tokenPermissions(config.tokenFile);
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(64).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  let client;
  const { code, redirectUri } = await authorize({
    openBrowser, state, timeoutMs, signal,
    makeUrl(uri) {
      client = clientFactory(config, uri);
      return client.generateAuthUrl({
        access_type: "offline", prompt: "consent", scope: [GSC_READONLY_SCOPE], state,
        code_challenge: challenge, code_challenge_method: "S256", redirect_uri: uri,
      });
    },
  });
  if (signal?.aborted) throw new Error("OAUTH_LOGIN_CANCELLED");
  let tokens;
  try {
    ({ tokens } = await client.getToken({ code, codeVerifier: verifier, redirect_uri: redirectUri }));
  } catch { throw new Error("OAUTH_TOKEN_EXCHANGE_FAILED"); }
  if (typeof tokens?.refresh_token !== "string" || !tokens.refresh_token.trim()) throw new Error("OAUTH_REFRESH_TOKEN_NOT_ISSUED");
  if (tokens.scope && (typeof tokens.scope !== "string" || tokens.scope.trim() !== GSC_READONLY_SCOPE)) {
    throw new Error("OAUTH_READONLY_SCOPE_NOT_GRANTED");
  }
  if (signal?.aborted) throw new Error("OAUTH_LOGIN_CANCELLED");
  let matches;
  try {
    client.setCredentials(tokens);
    const service = await serviceFactory(client);
    matches = verifyGscProperty((await service.sites.list()).data, config.property);
  } catch { throw new Error("OAUTH_GSC_CONNECTION_FAILED"); }
  if (!matches) throw new Error("PROPERTY_ACCESS_NOT_VERIFIED");
  if (signal?.aborted) throw new Error("OAUTH_LOGIN_CANCELLED");
  const lifetime = tokens.refresh_token_expires_in;
  const expiresAt = Number.isFinite(lifetime) && lifetime > 0 ? Date.now() + lifetime * 1000 : undefined;
  saveToken(config.tokenFile, {
    version: 1, clientId: config.clientId, property: config.property, scope: GSC_READONLY_SCOPE,
    refreshToken: tokens.refresh_token, expiresAt,
  });
  return { status: "OAUTH_LOGIN_PROPERTY_VERIFIED", propertyVerified: true };
}

module.exports = { authMode, oauthConfiguration, readToken, oauthGscService, needsRelogin, login };
