# Search Analytics API Setup

This guide sets up read-only collection for Google Search Console, Google Analytics 4, and Bing Webmaster Tools on Windows.

## 1. Local Env File

Create a local file from the tracked example:

```powershell
Copy-Item .env.search.example .env.search.local
```

Never paste credential JSON, API keys, OAuth tokens, cookies, or private keys into chat or reports.

## 2. Google Common Setup

1. Create or select a Google Cloud project.
2. Enable Search Console API.
3. Enable Google Analytics Data API.
4. Create a read-only service account.
5. Store the service-account JSON outside this repository, for example:

```text
C:\finmap-secrets\finmap-search-reader.json
```

6. Add the service-account email to the FinMap Search Console property with restricted/read access.
7. Add the service-account email to the FinMap GA4 property as Viewer.
8. Set `GOOGLE_APPLICATION_CREDENTIALS` in `.env.search.local` to the JSON path.

Do not place the JSON file inside `C:\finmap`.

## 3. GSC

Use read-only scope:

```text
https://www.googleapis.com/auth/webmasters.readonly
```

After credentials are set, discover accessible properties:

```powershell
npm.cmd run search:discover:gsc
```

Copy the exact property identifier into `GSC_PROPERTIES`.

Examples:

```text
GSC_PROPERTIES=sc-domain:finmaphub.com
GSC_PROPERTIES=https://www.finmaphub.com/,https://www.finmaphub.com/en/
```

The collector uses `sites.list` and Search Analytics query only. It does not add, remove, or edit properties.

### Desktop OAuth for the monthly GSC collector

The monthly CLI supports `GSC_AUTH_MODE=oauth` and `GSC_AUTH_MODE=service_account`. The default is `service_account`. GA4 and the legacy GSC commands above continue to use `GOOGLE_APPLICATION_CREDENTIALS`.

After enabling Search Console API, save the Google Cloud **Desktop app** OAuth client JSON in an existing local folder outside any Git repository. Set these values in the environment or in the ignored `.env.search.local` file. Use the exact Search Console property identifier and your own file paths.

```dotenv
GSC_AUTH_MODE=oauth
GSC_OAUTH_CLIENT_FILE=C:/finmap-secrets/finmap-gsc-oauth-client.json
GSC_OAUTH_TOKEN_FILE=C:/finmap-secrets/finmap-gsc-oauth-token.json
GSC_PROPERTIES=sc-domain:finmaphub.com
```

```powershell
npm.cmd run search:monthly -- check
npm.cmd run search:monthly -- auth --engine=gsc --login
npm.cmd run search:monthly -- check
npm.cmd run search:monthly -- live-test --engine=gsc --start=2026-11-01 --end=2026-11-07
npm.cmd run search:monthly -- collect --engine=gsc --month=2026-11 --live
```

On the first login, select the Google account with access to the configured Search Console property and approve the read-only scope in the browser. The loopback callback expires after five minutes. Denying consent or pressing Ctrl+C cancels the attempt. The CLI saves a refresh token only after the official `sites.list` call verifies the exact property. A previous token stays intact if login fails. The token is bound to the OAuth client and property, so changing either requires logging in again.

The CLI restricts the Windows token file's ACL to the current execution account and verifies it before reuse. Use a local folder where that account can create and rename files. If a preexisting token file has broader permissions, move it out of the configured token path after protecting or removing the old credential, then rerun login. The resulting file stores the refresh credential, while the OAuth client obtains its access token in memory.

`check` reads and validates local configuration only. `CONFIGURED_NOT_LIVE_VERIFIED` indicates a usable local file structure. `OAUTH_LOGIN_PROPERTY_VERIFIED` confirms login and property access. For `live-test`, select a closed window with data in the Search Console UI and compare clicks and impressions. If Google rejects or expires the saved refresh token, the CLI returns `AUTH_RELOGIN_REQUIRED`. Run the login command again.

For an **External** OAuth app in **Testing**, add the account as a test user. The Search Console scope can receive refresh tokens that expire after seven days in this configuration. Personal mode can be used for a single-user app but does not guarantee indefinite token validity. Revocation and other Google token lifecycle rules still apply. [Google desktop OAuth](https://developers.google.com/identity/protocols/oauth2/native-app) · [Google refresh token expiry](https://developers.google.com/identity/protocols/oauth2#expiration) · [Google Personal mode](https://support.google.com/cloud/answer/13464323)

## 4. GA4

Find the numeric GA4 property ID in Admin. It is not the `G-XXXX` measurement ID.

Set:

```text
GA4_PROPERTY_ID=123456789
GA4_TIMEZONE=Asia/Seoul
```

The Data API report is separate from DebugView. Realtime API checks confirm connection and event-name visibility, but do not replace DebugView.

## 5. Bing

1. Open Bing Webmaster Tools.
2. Go to Settings.
3. Open API Access.
4. Generate an API key.
5. Put the value only in `.env.search.local`.
6. Run:

```powershell
npm.cmd run search:check:bing
```

The implementation only calls read-only endpoints and masks API key values in errors and manifests.

## 6. First Real Run

After local credentials are configured:

```powershell
npm.cmd run search:config:check
npm.cmd run search:discover:gsc
npm.cmd run search:check:bing
npm.cmd run search:weekly -- --end-date=2026-08-03
```

To fetch a fixed range:

```powershell
npm.cmd run search:fetch -- --start-date=2026-07-28 --end-date=2026-08-03
npm.cmd run search:analyze -- --date=2026-08-06 --end-date=2026-08-03
npm.cmd run search:report -- --date=2026-08-06
```

## 7. Fixture Run

Credential-free validation:

```powershell
npm.cmd run search:test
npm.cmd run search:weekly -- --fixture --date=2026-08-06
```

Fixture data uses only `example.com`; it does not include real FinMap queries, property IDs, API keys, or user data.

## 8. Known Limitations

- GSC can return top rows only and may hide low-volume/private queries.
- GA4 reporting identity and thresholding can affect user/session counts.
- Bing schema and freshness can differ from GSC.
- Naver CSV is not automatically collected in this phase.
- DebugView still needs manual confirmation when event debugging is required.
