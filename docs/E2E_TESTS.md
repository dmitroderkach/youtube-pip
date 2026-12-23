# E2E tests: implementation

End-to-end tests verify the YouTube PiP userscript on the real YouTube page using Playwright. They cover opening PiP, the context menu, playlist navigation, focus behaviour, and like/dislike in PiP (with auth).

---

## Structure

```
e2e/
├── constants.ts      # Timeouts and CI/auth-related flags (`SKIP_AUTH_E2E_ON_CI`, etc.)
├── fixtures/         # Playwright fixtures (modular)
│   ├── index.ts      # test.extend, page fixtures, re-exports
│   ├── auth.ts       # Storage state path, ensureStorageStateFromSecret, auth options
│   ├── handler-stub.ts # initHandlerStub, getUserscriptBody (browser stub)
│   ├── pip-playlist.ts   # Mini player, expand, panel, items (playlist-navigation, like-dislike)
│   ├── pip-like-dislike.ts # Like/dislike buttons and clicks (like-dislike.spec)
│   └── pip-context-menu.ts # Open menu, wait item visible, click item (context-menu-copy)
├── selectors.ts      # CSS selectors for YouTube/PiP (no import from src/)
└── tests/
    ├── pip-stub.spec.ts              # Basic flow: open PiP → close
    ├── mini-player.spec.ts           # PiP from mini player (key "i")
    ├── context-menu-copy.spec.ts     # Copy from context menu (URL, embed, debug) for regular videos
    ├── playlist-navigation.spec.ts   # Switching video from playlist in PiP
    ├── like-dislike.spec.ts          # Like / remove like / dislike / remove dislike in PiP (auth, network)
    ├── shorts-pip.spec.ts            # Shorts: open PiP and return Shorts player back to main page
    ├── shorts-context-menu-copy.spec.ts # Shorts: context menu copy items in PiP (Shorts URLs)
    ├── shorts-navigation.spec.ts     # Shorts: navigate to next reel in PiP (ArrowDown)
    └── pip-entry-points.spec.ts      # Our ways to open PiP: context menu item, controls buttons, Shorts "⋮" item, key p
```

---

## Fixtures (`fixtures/`)

Fixtures are split into modules. Entry point is `fixtures/index.ts`: it defines `test.extend(...)`, page fixtures (e.g. `videoPageReady`, `playlistVideoPageReady`, `shortsPageReady`), and PiP helpers (`triggerEnterPictureInPicture`, `assertPiPWindowHasPlayer`, `waitForPiPAdToEnd`). It also re-exports shared helpers from `pip-playlist`, `pip-like-dislike`, `pip-context-menu`, and `pip-shorts` so tests can `import { test, waitForMiniPlayerVisibleInPip, waitForShortsPlayerVisibleInPip, scrollToNextShortInPip, ... } from '../fixtures'`. Other modules: **auth.ts** (storage state, secret), **handler-stub.ts** (browser stub), **pip-playlist.ts** (mini player, expand, panel, items), **pip-like-dislike.ts** (like/dislike actions), **pip-context-menu.ts** (open menu, wait/click item), **pip-shorts.ts** (Shorts player visibility + navigation).

### Userscript injection and handler stub

- **Context** is created with `addInitScript`: before any page loads, a function runs that:
  1. Replaces `navigator.mediaSession.setActionHandler` and collects registered handlers.
  2. Exposes a global API `window.__E2E_PIP__`: `trigger(action)` invokes the handler, `has(action)` checks if it exists.
  3. Runs the userscript body via `eval(userscriptBody)`.

The userscript body is read from `dist/userscript.js` (without the UserScript header). Run `npm run build` before e2e.

### Ready pages

| Fixture                  | Description                                                                                                                                                                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `videoPageReady`         | Opens a fixed video URL (`VIDEO_URL`), accepts YouTube cookie consent when the dialog appears, waits until the userscript has registered `enterpictureinpicture`, the watch page is hydrated and YouTube's pending low-priority jobs have run (see below). |
| `playlistVideoPageReady` | Same for a playlist URL (`PLAYLIST_VIDEO_URL`) — used for playlist navigation tests in PiP.                                                                                                                                                                |
| `shortsPageReady`        | Opens the Shorts feed URL (`SHORTS_URL`), accepts consent when shown, waits until the userscript has registered `enterpictureinpicture` and `ytd-shorts` exists.                                                                                           |

**Why the watch page wait is more than "userscript ready"** (both found as CI flakes; CI runners are slow and get pre-roll ads):

1. **Watch response** — `ytd-watch-flexy` / `ytd-watch-grid` has the watch response in `.data` (`currentVideoEndpoint`). After the consent reload the userscript can be ready while the page is still a skeleton; YouTube then ignores mini player activation (`i`, `yt-activate-miniplayer-from-watch-action` returns without a watch response), so PiP or the mini player never opened. `[has-metadata]` is not used: during a pre-roll ad YouTube can defer rendering the metadata for more than 30 s although the response is there.
2. **YouTube's low-priority jobs** — the same barrier as the userscript's `YouTubeScheduler.waitForLowPriorityJobs()` (queue a priority-1 job with 100 ms delay, wait until it runs; up to `E2E_YT_LOW_PRIORITY_JOBS_TIMEOUT_MS`). With `kevlar_watch_while_v2` (`chromium-all-flags`) a delayed watch-while job deactivated a mini player activated right after load (`i` in `mini-player.spec.ts`). See ARCHITECTURE_DECISIONS §18.
3. **Document reloads** — YouTube sometimes reloads the document right after load (seen with playlist URLs); the wait then fails with "Execution context was destroyed" and is repeated for the new document (`E2E_PAGE_READY_ATTEMPTS`). Found by the on-call (`docs/ONCALL.md`).

### Diagnosing flakes: mini player timeline

Every test records a timeline in the page (`fixtures/miniplayer-timeline.ts`, installed as an init script): sampled state (URL, mini player visible/active, where `#movie_player` is, ad showing, player state, PiP content), mini player related `yt-action`s, navigations, watch-while `IntersectionObserver` callbacks, and the **stack of every mini player `setActive()`** (captured from the `yt-close-popup-action` it dispatches synchronously), which shows who called `activate()` / `deactivate()`. On failure the `miniplayerTimelineOnFailure` auto fixture prints it to the log and attaches it to the report, together with the userscript's own log lines (`[YouTube PiP] …`; debug logs are switched on in e2e via the `YOUTUBE_PIP_DEBUG` localStorage flag). The CI report is uploaded also when the run is cancelled, so a run can be stopped once a flake has shown up. To hunt a flake on CI, run only the affected specs with `--repeat-each` (temporarily in `build.yml`) instead of the full suite.

The same fixture records which relevant experiment flags the page was served (`fixtures/page-flags.ts`: boolean flags of `docs/experiment-flags-baseline.json` that were `true` and not forced by the project), for every failed attempt and for a passing retry. The log gets a `[page flags]` line and the report a `page-flags` attachment; with `E2E_PAGE_FLAGS_DIR` set (Manual E2E) each record is also written there for the on-call flag culprit check (`docs/ONCALL.md`).

### PiP helpers

| Fixture                              | Description                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `triggerEnterPictureInPicture(page)` | Calls `__E2E_PIP__.trigger('enterpictureinpicture')` in the page context to open the PiP popup (invokes the handler registered by the userscript).                                                                                                                                                                                               |
| `assertPiPWindowHasPlayer(page)`     | Waits until `documentPictureInPicture.window` contains `ytd-app` and `#movie_player`.                                                                                                                                                                                                                                                            |
| `waitForPiPAdToEnd(page)`            | Waits for ads in PiP to finish: checks that the overlay `.ytp-ad-player-overlay-layout` is gone. If the "Skip ad" button (`.ytp-skip-ad-button`) is present and PiP is a separate page in `context.pages()`, periodically tries to click it (real/trusted click only). Handles multiple ads in a row (stability check after overlay disappears). |
| `waitForShortsPlayerVisibleInMain`   | Waits until a Shorts player is visible in the main document: `ytd-shorts` with `#shorts-player` and an inner `<video>` element that is displayed and has non-zero height.                                                                                                                                                                        |
| `waitForShortsPlayerVisibleInPip`    | Same, but inside the PiP window (`documentPictureInPicture.window.document`).                                                                                                                                                                                                                                                                    |
| `scrollToNextShortInPip(page)`       | Sends a real `ArrowDown` key press to the PiP `Page` (via `context.pages()`) to navigate to the next Shorts reel, matching how keyboard navigation works for Shorts in the popup.                                                                                                                                                                |

### Consent

- `acceptYouTubeConsent(page)` — if YouTube shows the EU-style cookie dialog, clicks **Accept** (matches both “use of cookies” and “Accept all” labels). Runs on **CI as well** when the banner appears (e.g. self-hosted runners in **EU**); if there is no dialog, the helper no-ops.

### Auth flow (`authState: true`)

Some tests need a logged-in YouTube session (e.g. like/dislike **and all Shorts e2e tests**) to avoid bot detection and extra verification challenges from YouTube. The fixture supports this via the **`authState`** option and the **`E2E_STORAGE_STATE_BASE64`** env var.

**Flow:**

1. **Option:** `test.use({ authState: true })` — the test requests a context that loads Playwright storage state (cookies + localStorage) from `e2e/.auth/storageState.json`.
2. **Create from secret when missing:** The fixture calls `ensureStorageStateFromSecret()`: only if the file **does not exist** and the env var `E2E_STORAGE_STATE_BASE64` is set (e.g. in CI from a GitHub secret), it decodes the base64 string and writes `e2e/.auth/storageState.json`. If the file already exists, it is left as is.
3. **Context:** If the file exists after that, the browser context is created with `storageState: E2E_STORAGE_STATE_PATH`. Otherwise the context is created without storage state (no auth).
4. **On close:** By default the fixture does not write storage state back. If **`storeAuthState: true`** (see below), the fixture writes the context state to `e2e/.auth/storageState.json` before closing.

**Local:** Create `e2e/.auth/storageState.json` yourself (Playwright storage state format) or use **`storeAuthState: true`** once (one-off run with `authState: true` + `storeAuthState: true` while logged in) to save state. If the stored state is broken, delete the file and run again with `storeAuthState: true` while logged in to re-login and save a fresh state. Tests that use `authState: true` (e.g. like-dislike) do not set `storeAuthState` by default.

**CI:** `build.yml` runs on pull requests only: main requires the PR branch to be up to date with a green `build` check before the squash merge, so the merge commit has the tree already checked and the push to main starts no runner (the daily Manual E2E covers main). The full check runs only when the PR changes product code or tests (`src/`, `e2e/`, build / test configs, `package*.json`, `build.yml`; job `changes`); other PRs (docs, rules, terraform, scripts, other workflows) get lint and Prettier on a GitHub-hosted runner, and the skipped `build` job counts as passed. The workflow passes the secret `E2E_STORAGE_STATE_BASE64` (base64-encoded `storageState.json`) into the e2e step. The file does not exist in a fresh job, so the fixture creates it from the secret. No write-back on test end.

### Auth-backed tests on CI

Auth-backed e2e tests are controlled by env **`SKIP_AUTH_E2E_ON_CI`**:

- `SKIP_AUTH_E2E_ON_CI=false` (default) — tests with `test.use({ authState: true })` run on CI normally.
- `SKIP_AUTH_E2E_ON_CI=true` — `context` fixture calls `testInfo.skip(...)` for tests that use `authState: true`.

In GitHub Actions, this value is read from repository variable **`vars.SKIP_AUTH_E2E_ON_CI`** (workflow sets default `'false'`).

**How to toggle without code changes:** GitHub repo → **Settings** → **Secrets and variables** → **Actions** → **Variables** → set `SKIP_AUTH_E2E_ON_CI` to `true` or `false`.

### Google / YouTube: restrictions and how we reduce account risk on CI

YouTube and Google sign-in aggressively flag **automation, datacenter IPs, and rapid session changes**. That can lead to extra challenges (“verify you’re not a bot”), broken flows, or **account restrictions** if a real profile is reused from the wrong environment. Our CI setup is designed to **minimize** that—not to “bypass” policies in a bad-faith sense, but to **avoid training Google to treat this test account as a bot running from a cloud IP**.

**What we do:**

1. **Never log in or refresh the session from CI**  
   CI only **loads** a pre-built Playwright **storage state** (cookies + `localStorage`) from the secret **`E2E_STORAGE_STATE_BASE64`**. We do **not** use `storeAuthState` in CI and we do not open a login flow on the runner. That way the account’s “last good” login and device signals stay tied to the place where you **originally** captured the state (e.g. home or office browser), not to the CI egress IP.

2. **Frozen storage state**  
   The same JSON is reused until cookies expire. We **do not** re-save storage state from the pipeline after each run (see **Why we use a frozen storage state** below). Refreshing or re-logging from a **datacenter IP** often causes Google to associate the account with that IP and then **challenge or throttle** it.

3. **Self-hosted runners in the EU (e.g. `eu-central-1`)**  
   Default GitHub-hosted runners are often in the US and share IP reputations with lots of automation. Our **self-hosted** jobs run from **our VPC** with **stable regional egress** (NAT in EU). That matches **GDPR-style consent** and normal “browser in Europe” behaviour more closely than a generic US cloud IP, which reduces odd mismatches (e.g. EU consent + US IP) that can look like hijacked sessions.

4. **`authState: true` only where needed**  
   Shorts and like/dislike paths hit **stricter bot checks** when anonymous. A **stable, frozen** logged-in state (captured once from a real browser) avoids hammering sign-in from automation and reduces “guest” bot walls—**as long as** that state was not produced by logging in from CI.

5. **Escape hatch: `SKIP_AUTH_E2E_ON_CI`**  
   If Google starts challenging the stored session anyway, set the repo variable to **`true`** to skip auth-backed tests **without a code change**, refresh the storage state **locally** from a trusted network, update the secret, then turn auth tests back on.

**Operational rule:** Treat **`E2E_STORAGE_STATE_BASE64`** like a long-lived credential: capture rarely, from a **normal** browser session; never “fix” it by logging in again inside CI.

### Why we use a frozen storage state (no refresh in CI)

We intentionally **do not** refresh or update the storage state from CI (no `storeAuthState` in CI, no re-login in the datacenter). The state is created once from a “normal” environment (e.g. local machine / home or office IP) and then reused as-is (frozen).

**Reason:** Google often treats datacenter IPs (CI runners, cloud providers) as suspicious: they may block, rate-limit, or require extra verification. In practice:

- The **first** use of a freshly created/updated state from a CI IP can work.
- After that, the session may get tightly bound to that IP or environment; using the same (updated) state again from CI can then fail — Google may reject or challenge the session.
- If we never update the state from the datacenter, the session stays tied to the IP where it was originally created (e.g. a residential or office IP). CI only **loads** that pre-saved state and does not perform login or state write-back, so Google does not associate the session with datacenter IPs.

So we use a **frozen** storage state: capture it once from a trusted environment, store it in the secret, and reuse it in CI until the auth cookies expire (on the order of a year). When the state eventually expires, re-capture it again from a normal IP (local run with `storeAuthState: true`) and update the secret; do not refresh it from CI.

### storeAuthState (local only)

**`test.use({ storeAuthState: true })`** — when the context closes, the fixture writes the current storage state to `e2e/.auth/storageState.json`. Use this **locally** to:

- **First-time login:** Run any test with `authState: true` and `storeAuthState: true` while logged in to YouTube in that run; the file is created/updated for future runs that use `authState: true`.
- **Reset broken state:** If the stored state is invalid or expired, delete `e2e/.auth/storageState.json`, then run a test with `storeAuthState: true` (and optionally `authState: true`) while logging in during the run; the new state is saved.

---

## Selectors (`selectors.ts`)

All selectors live in `E2E_SELECTORS` and do not import from `src/`, so e2e does not depend on the main app build. They include:

- YouTube elements: `#movie_player`, `ytd-app`, `ytd-miniplayer`, playlist panel, context menu (`.ytp-popup.ytp-contextmenu`), menu items, ad overlay, Skip ad button;
- For playlist: row (`ytd-playlist-panel-video-renderer`) and the link inside it;
- For like/dislike: `LIKE_BUTTON` (`ytd-slim-metadata-toggle-button-renderer`), `BUTTON_SHAPE` (`.yt-spec-button-shape-next` and `.ytSpecButtonShapeNextHost` — comma list for YouTube variants); first toggle = like, second = dislike;
- For Shorts: `YTD_SHORTS` (`ytd-shorts` root), `SHORTS_PLAYER` (`#shorts-player`), and `SHORTS_CONTAINER` (`#shorts-container` used for navigation).

---

## Constants (`constants.ts`)

- `SKIP_AUTH_E2E_ON_CI` — parsed from `process.env.SKIP_AUTH_E2E_ON_CI`; when set to `true`, tests using `authState: true` are skipped by the `context` fixture.
- `E2E_WAIT_TIMEOUT_MS` — default timeout for waits (e.g. 10s).
- `E2E_CONTEXT_MENU_ITEM_VISIBLE_TIMEOUT_MS` — longer timeout for context menu items to appear (ads can delay them).
- `E2E_PAGE_HYDRATION_TIMEOUT_MS` — max wait for the watch page to hydrate after load / consent reload.
- `E2E_YT_SCHEDULER`, `E2E_YT_LOW_PRIORITY_JOBS_TIMEOUT_MS` — YouTube scheduler barrier in the page-ready fixtures (mirrors `YT_SCHEDULER` in `src/constants/youtube.ts`).
- `E2E_PIP_AD_MAX_WAIT_MS` — total wait for all ads in PiP to end (`waitForPiPAdToEnd`).
- `E2E_MIN_PLAYBACK_TIME_FOR_URL_AT_TIME_S` — playback time required before "Copy video URL at current time" (`waitForPlaybackTimeInPip`, watch and Shorts copy specs).
- `E2E_PIP_AD_STABILITY_MS` — how long the ad overlay must stay gone to consider all ads finished.
- `E2E_PIP_SKIP_AD_POLL_MS` — poll interval for clicking "Skip ad".
- `E2E_CONTEXT_MENU_REOPEN_INTERVAL_MS` — retry interval when opening the context menu in PiP. Right after a menu closes, YouTube's player still treats it as open during its fade-out and ignores the next right-click, so `waitForContextMenuItemVisible` right-clicks again.

---

## Accessing the PiP window

Document Picture-in-Picture provides a separate window with its own `document`. In tests, access is through the main page:

- `page.evaluate(() => window.documentPictureInPicture?.window)` — get the PiP window.
- `pip.document` — the document inside PiP; all element lookups (selectors) run in `pip.document`, not on the main page.

So clicks, visibility checks, and focus checks are done via `page.evaluate(...)` with code that uses `window.documentPictureInPicture.window.document`. Playwright does not expose a separate `Page` for the PiP window in all browsers, so `page.locator()` only targets the main page.

---

## Test descriptions

### 1. `pip-stub.spec.ts` — basic flow

- **Scenario:** `videoPageReady` → trigger PiP → assert player is in PiP → close PiP → assert player is visible again on the main page.
- **Goal:** Ensure the Document PiP stub and userscript correctly open/close PiP and move content.

### 2. `mini-player.spec.ts` — PiP from mini player

- **Scenario:** On the video page, press "i" → wait for mini player (`.ytdMiniplayerComponentHost`) → trigger PiP → assert PiP → close PiP → wait for PiP to close → assert mini player is visible again.
- **Goal:** Verify the flow "mini player on page → open PiP → close → mini player remains".

### 3. `context-menu-copy.spec.ts` — copy from context menu

- **Scenario:** Open PiP, wait for ads to end, then for each item (Copy video URL, Copy URL at time, Copy embed iframe, Copy debug info): wait for the item to be visible, click it, assert clipboard content via `expect.poll(() => navigator.clipboard.readText())`.
- **Details:** Longer timeout for menu items (ads); runs **without ads** (`test.use({ blockAds: true })`, `fixtures/block-ads.ts`: the ad fields are pruned from YouTube's player responses, like ad blockers do) — an unskippable ad pod cannot be ended from the page (seeking the ad video does not end it) and waiting it out was slow and flaky; `waitForPiPAdToEnd` stays as a guard: it clicks any skip button (all ad UIs: `.ytp-skip-ad-button`, `.ytp-ad-skip-button`, `.ytp-ad-skip-button-modern`) and waits up to `E2E_PIP_AD_MAX_WAIT_MS` (40 s) until no player in PiP has `ad-showing`, listing the skip elements found on timeout; before "URL at time" the test waits until the PiP video has played `E2E_MIN_PLAYBACK_TIME_FOR_URL_AT_TIME_S` seconds (starting it if paused), since YouTube omits `t=` near 0 — if the video never plays (CI runners sometimes get the ads but not the video stream: stuck at 0:00 with a spinner), `t=` is not checked and a `warning` annotation is added; every copy click goes through `clickCopyMenuItemInPip`, which expects YouTube's "copied" bezel in the PiP player and the menu to close (same feedback as on the page); for debug info, assert clipboard contains valid JSON.
- **Menu access:** Context menu is opened in PiP via `dispatchEvent(contextmenu)` on the player; items are selected by index using `.ytp-panel-menu > .ytp-menuitem`.

### 4. `playlist-navigation.spec.ts` — playlist navigation in PiP

- **Scenario:** `playlistVideoPageReady` (video in a playlist) → trigger PiP → assert PiP → wait for ad end → in PiP: wait for mini player, expand playlist (click expand button), wait for playlist panel and second list item to be visible → click second item → wait for ad end if shown → assert the clicked item has the `selected` attribute.
- **Implementation:** All PiP actions run via `page.evaluate` with access to `documentPictureInPicture.window.document`; selectors target mini player, expand button, playlist panel, rows (`PLAYLIST_VIDEO_ROW`) and links (`PLAYLIST_VIDEO_ITEM`). Success is defined as the corresponding `ytd-playlist-panel-video-renderer` having the `selected` attribute (checked with `item.closest(rowSel).hasAttribute('selected')`), without relying on `video.src`, so the test does not fail on CI when video loading is blocked (e.g. "Sign in to confirm you're not a bot").

### 5. `like-dislike.spec.ts` — like / dislike in PiP (uses auth)

- **Runs once per flag set in the single-worker `account-mutations` project** (never in parallel with itself: it changes the test account's rating of the same video).

- **Scenario:** `playlistVideoPageReady` with **`authState: true`** → trigger PiP → assert PiP → in PiP: wait for mini player, expand playlist, wait for playlist panel and first item, wait for like/dislike buttons → then **like → remove like → dislike → remove dislike**, asserting each step via the corresponding YouTube API response.
- **Auth:** This test uses `test.use({ authState: true })`, so the browser context is created with storage state from `e2e/.auth/storageState.json`. In CI the file is created from the `E2E_STORAGE_STATE_BASE64` secret when missing. The test does not use `storeAuthState`.
- **Implementation:** All actions run inside the PiP document. Helpers: `waitForLikeButtonsVisibleInPip`, `clickLikeDislikeInPip(page, action)` with `action` in `'LIKE' | 'REMOVE_LIKE' | 'DISLIKE' | 'REMOVE_DISLIKE'`. Before each click, the fixture waits for the correct `aria-pressed` state on the toggle (e.g. like button not pressed before LIKE, pressed before REMOVE_LIKE); after the click it waits for the new state. Clicks are done in PiP via `page.evaluate` (first toggle = like, second = dislike). Network assertions use **`page.waitForResponse(...)`** (not `waitForRequest`) so we wait for the request to complete; URLs: `.../like/like`, `.../like/removelike`, `.../like/dislike`. Each step runs as `Promise.all([waitForResponse(...), clickLikeDislikeInPip(page, action)])`.

### 6. `shorts-pip.spec.ts` — Shorts player moves into PiP and back

- **Scenario:** `shortsPageReady` (Shorts feed page; **requires logged-in session via `authState: true` to avoid bot detection**) → ensure Shorts player is visible on the main page → trigger PiP via Media Session → assert base PiP window has `ytd-app` and `#movie_player` → assert Shorts player (`ytd-shorts` + `#shorts-player` + `<video>`) is present in PiP → close PiP → assert Shorts player is back on the main page.
- **Goal:** Verify that Shorts player is correctly moved between the main document and the PiP window without losing the current reel.

### 7. `shorts-context-menu-copy.spec.ts` — context menu copy in Shorts PiP

- **Copy feedback:** copy clicks use `clickCopyMenuItemInPip` (YouTube's "copied" bezel shown in PiP, menu closed).

- **Scenario:** `shortsPageReady` (with **`authState: true` recommended** to bypass bot detection on Shorts) → trigger PiP → wait for Shorts player in PiP → for each menu item (Copy Shorts URL, Copy URL at time, Copy embed iframe, Copy debug info): open context menu in PiP on `#shorts-player`, click item, assert clipboard content via `expect.poll(...)`.
- **Details:** URL assertions are Shorts-specific:
  - "Copy video URL" → `https://www.youtube.com/shorts/VIDEO_ID?feature=share`;
  - "Copy URL at time" → `https://www.youtube.com/shorts/VIDEO_ID?t=N&feature=share`.
  - Embed and debug checks reuse the same expectations as for regular videos.
- **Menu access:** Context menu is opened in PiP via `dispatchEvent(contextmenu)` on `#shorts-player`; items are selected by index using `.ytp-panel-menu > .ytp-menuitem`, same indices as in the regular `context-menu-copy` test.

### 8. `shorts-navigation.spec.ts` — Shorts navigation inside PiP (ArrowDown)

- **Scenario:** `shortsPageReady` (again, **best run with `authState: true` to avoid Shorts-specific bot checks**) → trigger PiP → wait for Shorts player in PiP → read current `video.currentSrc || video.src` from `#shorts-player` inside PiP → send a real `ArrowDown` key press to the PiP `Page` via `scrollToNextShortInPip` → poll `video.currentSrc/src` again and assert it differs from the initial value.
- **Goal:** Verify that keyboard navigation (ArrowDown) inside the PiP window correctly advances to the next Shorts reel and the underlying video source changes.

---

### 9. `context-menu-after-pip.spec.ts` — page context menu after using it in PiP

- **No ads** (`blockAds`), like `context-menu-copy`: while an ad plays the player's menu is not ours (a pre-roll outlasting the menu wait made it flake on the daily on-call).
- **Scenario:** Open PiP, open the context menu in PiP, close PiP with the menu open, right-click the player on the page, click the last item → the menu closes.
- **Goal:** With `web_watch_pip` / `web_shorts_pip` YouTube opens the menu in the PiP document; it must be returned to the page on close, otherwise YouTube keeps reusing the stranded element and items stop closing the menu.

### 10. `context-menu-keyboard.spec.ts` — keyboard in the PiP context menu

- **No ads** (`blockAds`), like `context-menu-copy`.

- **Scenario:** Open PiP, wait for ads, open the context menu in PiP, focus "Copy video URL", press **ArrowDown** in the PiP window (focus moves to "Copy video URL at current time"), press **Enter** → "copied" bezel, menu closed, URL in the clipboard.
- **Goal:** Keys reach the menu in every flag configuration, including menus YouTube opens in PiP itself (`web_watch_pip` / `web_shorts_pip`), where `DocumentFocusHandler` used to forward them to the player.

### 11. `pip-entry-points.spec.ts` — opening PiP from the page

The context menu item tests (page, full screen and mini player) run **without ads** (`blockAds`, for the same reason as spec 9: on the daily on-call they flaked 3 times in 11 runs while a pre-roll played); the controls button and hotkey tests keep ads.

Real mouse clicks and keys (a real user activation): the "Picture-in-picture" item first in the page's context menu (all items fit in the resized menu, opens PiP, not in the menu inside PiP, back after closing; also in full screen, where YouTube renders the menu inside the player, with no menu opened before; and in the mini player), Chrome's automatic PiP request in full screen (reason `contentoccluded`, sent through the stub) skipped while the user's own (`useraction`) opens PiP, the controls button before the settings button (YouTube-style tooltip with "(p)", opaque, centered above the button; opens PiP; hidden in PiP), the key `p` (opens PiP, closes it in the PiP window, ignored while typing in the search box), and, signed in, Shorts: the context menu item, the button right after "⋮" in the top controls and the "⋮" menu item. Every flag set checks that only our PiP entries are offered (YouTube's own item and `.ytp-pip-button`, `chromium-yt-pip`, are hidden). Labels are compared for `en` / `uk` pages (YouTube's own texts, `src/i18n`).

## Experiment flag matrix (`fixtures/experiment-flags.ts`)

The test account only sees the YouTube experiments it is bucketed into, so rollout-specific bugs are invisible or show up as rare flakes. `playwright.config.ts` therefore runs the whole suite once per flag set (projects `chromium`, `chromium-yt-pip`, `chromium-cow-player`, `chromium-legacy-ui`, `chromium-all-flags` — curated flags plus every relevant boolean flag in YouTube's code —, `chromium-killswitches`; see `docs/YOUTUBE_EXPERIMENT_FLAGS.md`). Flags are forced through the `experimentFlags` fixture option (page `EXPERIMENT_FLAGS` and player `serializedExperimentFlags`).

- One cell locally: `npx playwright test --project=chromium-yt-pip`.
- **Account-mutating tests** (`like-dislike.spec.ts`: like / dislike the same video on the test account) must never run at the same time. The matrix projects skip them; they run in the single-worker `account-mutations` project, which goes through the flag sets itself (one describe per `FLAG_MATRIX` entry, in sequence). Locally: `npx playwright test --project=account-mutations`.
- CI runs 8 workers (`CI_WORKERS`) on an 8 vCPU / 16 GB Fargate Spot runner (`terraform/README.md`).
- Ad hoc extra flags on top of a project's set: `E2E_FORCE_EXPERIMENT_FLAGS=<flag,…>` (`flag=false` forces a flag off).
- Context menu helpers take the item's position **from the end** of the visible menu (`COPY_MENU_POSITIONS_FROM_END`), because flags add/remove items above the copy items.
- To check a flag set by hand in a visible browser: **[`docs/MANUAL_SESSION.md`](MANUAL_SESSION.md)**.
- Which flags exist, what they change and which flows they cover: **[`docs/YOUTUBE_EXPERIMENT_FLAGS.md`](YOUTUBE_EXPERIMENT_FLAGS.md)**.
- The stub's `__E2E_PIP__.ready()` (used by the page-ready fixtures) waits until the userscript installed its Media Session guard, because with `web_*_pip` YouTube registers its own handler first.

Prefer 1–3 targeted runs over stress runs (`--repeat-each` in the tens): hundreds of YouTube page loads from one IP trigger Google's "unusual traffic" CAPTCHA.

---

## Running

- **Before e2e:** `npm run build` (requires `dist/userscript.js`).
- **Browser:** Playwright with Chromium (in CI: `npx playwright install --with-deps chromium`).
- **Command:** `npm run test:e2e` (or `npx playwright test` from project root with e2e config).
- **Manual full CI run:** GitHub Actions → `Manual E2E` workflow (`.github/workflows/e2e-manual.yml`) → **Run workflow**.
- **Manual workflow behavior:** forces `SKIP_AUTH_E2E_ON_CI=false`, so auth-backed tests are included. It still uses `E2E_STORAGE_STATE_BASE64` secret for `authState: true` tests and uploads `playwright-report-manual-e2e` artifact.

Tests run against real YouTube; on CI you may see flakiness due to ads, consent, or bot detection. The playlist-navigation test uses the `selected` assertion instead of video load to reduce dependence on the player fully loading. Tests that use `authState: true` require a valid storage state; in CI the secret `E2E_STORAGE_STATE_BASE64` writes `e2e/.auth/storageState.json` before the run.
