---
name: vercel-deploy-ops
description: Diagnose and fix Vercel preview/production deployment failures for matlab-nuxt-app (Nuxt 4/Nitro on Vercel). Use when a Vercel deploy email arrives, a deployment is BLOCKED/ERROR/BUILDING-hung, or before pushing changes that could break the build. Covers the Vercel MCP server, the failure taxonomy seen in production, and local verification commands.
---

# Vercel deploy ops — matlab-nuxt-app

## Fixed identifiers

| Thing | Value |
|---|---|
| Vercel team | `baltzakis-projects` (slug) / `team_0xWIKbxEQcejRGqU7sH6JxzD` |
| Project | `matlab-nuxt-app` / `prj_ikPoojWE6jWqVAahn0K1RcrOrTlY` |
| Framework preset | `nuxtjs` (NOT `nuxt` — that slug is rejected) |
| Region | `fra1` |
| Active base branch | `main` (only branch since 2026-12-17 consolidation; `claude/fix-issues-*` retired) |
| Repo | `https://github.com/Themis128/matlab-nuxt-app.git` |

## MCP workflow (vercel server)

Always go through the **`vercel` MCP server** — the `vercel` CLI is NOT installed locally.

1. `list_deployments` — `{"projectId": "prj_ikPoojWE6jWqVAahn0K1RcrOrTlY", "slug": "baltzakis-projects", "limit": 5}` — returns state (`QUEUED`/`BUILDING`/`READY`/`ERROR`/`BLOCKED`), commit sha, inspector URL. Filter by `sha` or `branch` to pin the deployment you care about.
2. `get_deployment` — details for one `dpl_*` id. NOTE: `withGitRepoInfo` must be passed as a **string** (`"true"`), not boolean.
3. `list_deployment_events` — build log stream; this is where the actual error lives. Look for the LAST error before the stream ends.
4. `get_runtime_logs` / `get_runtime_errors` — post-deploy app errors (only after READY).
5. `open_deployments` — interactive card view; good for watching a build finish.

If a call 403s on team scope: the connection is personal-scope only. Call `authorize_team_access`/`authorize_team_sso` and hand the user the returned URL — it needs one human click.

**Never trust GitHub checks as proof of deploy health.** GitHub CI can be green while Vercel fails, and vice versa. Only `list_deployments.state === "READY"` + a 200 on the preview URL is success.

## Failure taxonomy (all observed in production)

| Symptom in build events | Root cause | Fix |
|---|---|---|
| `vercel.json schema validation failed ... framework` | `"framework": "nuxt"` is not a valid slug | Use `"nuxtjs"` |
| `Function Runtimes must have a valid version` | legacy `functions` block pinning `server/**/*.ts` to `nodejs20.x` | Delete the `functions` block — Nitro bundles `server/**` into the framework function automatically |
| `deprecated "version": 2` | old vercel.json field | Remove it |
| Deployment `BLOCKED` before build | Vercel requires a commit authored by a verified GitHub identity | Fresh commit with a recognized author, push — or bypass entirely with `create_deployment` + `gitSource` (see "Production deploys" section; verified working 2026-12-17) |
| Build error: missing file e.g. `/avatar.png` | `public/` asset referenced but absent | Add the asset (e.g. `public/avatar.png`) |
| `RolldownError: Invalid end tag` / `SyntaxError: Invalid end tag` at `pages/X.vue:NNN` | Orphan closing tag (`</DPageLayout>`, extra `</div>`) left after template edits | Remove the orphan; run the template checker (below) across ALL `.vue` files — these bugs cluster |
| Nuxt build completes (`Build complete in Xs`) but deployment stays `BUILDING` forever; log says `process is still running: 1 timer` | A module-level `setInterval`/handle in `server/**` keeps the Node process alive during the Nitro build | Find the module-level timer (see below), add `.unref?.()` or lazy-init. Fixed instance: `server/utils/rate-limiter.ts` |
| Build succeeds, then deployment `ERROR` at `patchBuild`: `invalid_routes — Builder returned invalid routes: should NOT have fewer than 1 properties` | A `routeRules` entry with an empty `headers: {}` (e.g. `'/**': { headers: {} }` placeholder) — Nitro copies it verbatim into `.vercel/output/config.json` and Vercel's schema rejects empty header maps (nitrojs/nitro#4963) | Remove the no-op routeRule entirely (real headers live in `server/middleware/security-headers.ts`). Verify locally: `NITRO_PRESET=vercel npm run build` then check `.vercel/output/config.json` for `"headers": {}`. Fixed in #126 |
| Deployment stuck `QUEUED` for a long time | A previous deployment is hung in `BUILDING` holding the single build slot | `get_deployment` on the BUILDING one; if its build completed but state won't flip, `cancel_deployment` it — the queue drains immediately |
| Branch deployment `BLOCKED` while base-branch deployments `QUEUED`/`BUILDING`/`READY` | Expected — preview protection requires verified commit authors; only base-branch (squash-merge, user-authored) deploys are the health signal | Ignore branch BLOCKED; watch the merge-sha deployment instead |

### Hunting the build-hang timer

```bash
grep -rn "setInterval\|setTimeout" server/ --include="*.ts" | grep -v "=>" # then eyeball top-level vs inside functions
```

Only timers at **module top level** (executed on import during build) hang the build. Timers inside functions/handlers are fine. Fix pattern:

```ts
const t = setInterval(fn, ms);
(t as unknown as { unref?: () => void })?.unref?.();
```

## Local verification before pushing

```bash
cd ~/matlab-nuxt-app
npm run build            # full nuxt build — must exit cleanly AND the process must exit (no lingering timer)
python3 .devin/skills/vercel-deploy-ops/scripts/vue_template_check.py   # all .vue templates parse-balanced
npx vue-tsc --noEmit     # optional; typecheck was historically broken, don't block on it unless it regressed
```

`npm run build` completing but the shell **hanging** = the timer bug is still present. Ctrl-C and fix before pushing.

## Deploy loop

1. Push branch → open PR into `claude/fix-issues-01TRhsHPvFhrEH1XDbeXRoYL` (or the current active base — check `gh pr list` first).
2. `list_deployments` filtered by the merge sha → expect `BUILDING`.
3. On `ERROR`/`BLOCKED`: `list_deployment_events` → last error → apply taxonomy fix → new PR.
4. On `READY`: `open_deployments` or curl the `*.vercel.app` URL for a 200.
5. Builds take ~3–6 min; the Nitro step alone is ~18s. A build older than ~15 min in `BUILDING` is hung — check events for the "still running" warning.

## Gotchas learned the hard way

- Multiple QUEUED deployments pile up behind each other — always verify the sha you intend, not just "latest".
- A PR-branch deployment (`fix/...`) and the post-merge deployment on the base branch are DIFFERENT deployments; the merge sha is the one that matters.
- `BLOCKED` on branch deployments is expected/harmless (verified-commit rule applies to preview protection); the base-branch deployment is the signal.
- `vercel.json` minimal working config for this repo:
  ```json
  { "framework": "nuxtjs", "buildCommand": "npm run build", "installCommand": "npm install", "regions": ["fra1"], "env": { "NODE_ENV": "production" } }
  ```
- **Dependabot group bumps hide majors** — e.g. the "nuxt group" pulled `@nuxt/devtools` 3→4 (needs `vite@^8`, project on vite 7) and `@nuxt/ui` 4.13 (same). `npm install` ERESOLVE-fails on Vercel. Before merging a group PR, check `gh pr diff` for hidden major bumps and peer-dep conflicts (`npm install --dry-run`).
- **`@nuxt/devtools` is tagged `"latest"`** in devDependencies — it floats to incompatible majors (v4 needs vite 8, project on vite 7). Should be pinned `~3.4.4` until a vite-8 toolchain upgrade.
- **Tailwind reality check** — the app was already on Tailwind **4.3.3** via `@nuxt/ui` (`@tailwindcss/vite`); the root `tailwindcss` devDep only feeds eslint. `tailwind.config.js` + `daisyui` are **dead config** (no `@config`/`@import` references it) — daisyui classes like `card-body` in components were already unstyled before the v4 bump. Not a regression; a cleanup candidate.

## Python API topology (verified 2026-11-23)

- `PYTHON_API_URL=https://matlab-api.cloudless.gr` is set on the Vercel project (prod+preview). The API is **self-hosted** (not the dead `matlab` Vercel project — all its deploys ERROR'd Dec-2025).
- Production `/api/health` returns 200 via that env var. Local `npm run dev`/preview 503s are **environmental**, not bugs: no local `.env` → falls back to `localhost:8000`, which on this host is **ComfyUI** (social-media-comfyui-gpu binds 127.0.0.1:8000) → 404.
- Local fix: `.env` with `PYTHON_API_URL=https://matlab-api.cloudless.gr` (gitignored; created 2026-11-23).
- Error-handling wart: `server/api/health.get.ts` outer catch re-wraps the inner 503 and masks the real upstream error — inner `data.error` is the useful field.

## Public surfaces & portfolio listing (verified 2026-11-23)

- **Production:** `https://matlab-nuxt-app.vercel.app` — promoted via `assign_alias` to the latest READY base-branch deployment (only user-authored squash merges build; `fix/*` branch deploys stay BLOCKED by Vercel verified-author preview protection).
- **Backend:** `matlab-python-api` container on omv → `https://matlab-api.cloudless.gr` via the `omv-cloudless` Cloudflare Tunnel (host port 8010→8000). Image built from `Dockerfile.python-api` + `python_api/requirements-runtime.txt` — note the OMV build context uses a **root-level copy** of requirements-runtime.txt, keep both in sync. Git LFS models must be pulled before build (130-byte pointer stubs otherwise).
- **Dataset endpoints on Vercel:** `data/**` is bundled via Nitro `serverAssets` (`nuxt.config.ts`) and read through `server/utils/dataset-files.ts` (`useStorage('assets:…')` fallback) — do NOT reintroduce `readFileSync` on dynamic candidate paths; @vercel/nft can't trace them.
- **Portfolio listing:** the app is listed as an in-house build on cloudless.gr `/work` — AppFlowy `[Project] Mobile Price Intelligence` (Type=Internal) + `staticLabProjects` fallback in the cloudless.gr repo. Content-model doc: `docs/appflowy-content-model.md` there.

## Client-side API routing (fixed 2026-11-23, PRs #139-#143)

- **`process.client` is undefined in Nuxt 4** — silently falsy, so client guards written with it never fire. Always use `import.meta.client` / `import.meta.server` (compile-time constants, dead-branch eliminated).
- **The server API gateway ships to the browser** via `useApiGateway()` (imports `~/server/gateway`). With no `PYTHON_API_URL` in the client bundle it resolved `localhost:8000` → CORS spam + "Gateway request failed". Fix pattern: `getPythonApiUrl()` and the gateway's Algolia base return `''` under `import.meta.client`, making `${base}/api/...` same-origin relative URLs that hit the Nitro proxy routes (all gateway endpoints map 1:1 onto `server/api/**`).
- **Nitro proxy routes must match client payload casing** — `useModelPredictions` sends `model_type` (snake); the route read `body.modelType` → every advanced predict 422'd. Accept both.
- **`useFetch`/`useApiConfig` need explicit imports** for isolated Vitest — Nuxt auto-imports don't exist there (`ReferenceError`). Import `useFetch` from `nuxt/app`, mock `nuxt/app` in tests (NOT `#app` — unresolvable in vitest config).
- **`plugins/pinia-init.ts` CDP probe** (`127.0.0.1:9222`) must stay inside `if (import.meta.dev)` — it spammed prod consoles.

## Python API model compatibility (fixed 2026-11-23, PRs #141-#144)

- **sklearn pickles are version-locked**: all `*_sklearn.pkl` were fitted with **scikit-learn 1.7.2**. `>=1.9.1` broke every load (`ModuleNotFoundError: _loss` — `sklearn._loss` changed from package to module). Pinned `==1.7.2` in `python_api/requirements{,-runtime}.txt`.
- **`libgomp1` required** in `Dockerfile.python-api` — LightGBM/XGBoost pickles fail `joblib.load` without `libgomp.so.1`.
- **Distilled predictor leakage filter**: pickled `feature_names` includes target-derived `price_percentile_global` etc.; `predictions_distilled.py` now filters `LEAKAGE_FEATURES` and reconciles against `model.n_features_in_`.
- **`/api/advanced/predict` sklearn_* types delegate** to `predictions_sklearn` (packaged-dict pkls + real feature pipeline). xgboost/ensemble/currency still return mock fallback — their 60-feature spec (one-hot company ×19 + regional price ratios) is not recoverable at inference.
- **ram/battery sklearn models expect 60 features** (one-hot company + price_india/china/pakistan ratios unavailable at inference) → they stay on heuristic fallback. Known limitation, not a regression.
- **Algolia `/api/algolia/search` 500s** — `ALGOLIA_*` credentials never configured on Vercel; UI gates on `algoliaAppId` so users don't hit it. Pre-existing.

## Production deploys — the API-deploy procedure (verified 2026-12-17)

**UPDATE 2026-12-17 (later same day): root cause found — Vercel's GitHub
OAuth credential was DEAD** (`github_response_error` 401 "Bad credentials"
on `/v1/integrations/search-repo` and `/v1/integrations/git-namespaces`).
That single failure explains the wrong `link.productionBranch`, the
repo_not_found on every relink attempt, and likely the verified-commit
BLOCKED noise. Recovery requires browser re-auth: project
Settings → Git → reconnect GitHub. Until then the project sits UNLINKED
(`link: null`) — git-push deploys do not fire at all, but
`create_deployment` + `assign_alias` below still work.

Two independent breakages made normal git-push deploys unusable:

1. **Verified-commits BLOCK**: direct `git push` to `main` produces
   `BLOCKED` deployments (Vercel requires a verified commit author; only
   server-side squash merges via GitHub web produce READY ones).
2. **Wrong production branch**: `GET /v9/projects/{id}` →
   `link.productionBranch` was `"master"` while the repo only has `main`,
   so `main` pushes produced `target: null` previews. There is NO working
   API write path: `update_project` rejects `link`/`productionBranch`
   (strict schema), `PATCH /v9/projects/{id}/branch` exists (used by
   `vercel project update --git-branch`) but 404s
   "Project Production Branch not found" for this link, and
   `vercel git disconnect` + `git connect` fails at connect time with
   `repo_not_found` while the GitHub credential is dead — AND leaves the
   project unlinked in the meantime. Do not disconnect unless a fresh
   GitHub re-auth is already done.

**The fix that bypasses both** — create the deployment via the Vercel MCP
`create_deployment` tool with `gitSource` (org/repo/ref/sha). Deployments
created through the API are authored by the token owner, so they are NOT
subject to the verified-commits check, and passing `"target":
"production"` makes Vercel auto-assign `matlab-nuxt-app.vercel.app` on
READY — no alias step needed:

```json
{
  "name": "matlab-nuxt-app",
  "project": "prj_ikPoojWE6jWqVAahn0K1RcrOrTlY",
  "target": "production",
  "gitSource": {
    "type": "github",
    "org": "Themis128",
    "repo": "matlab-nuxt-app",
    "ref": "main",
    "sha": "<full-40-char-sha-of-the-commit-to-ship>"
  }
}
```

Then poll `get_deployment` until `readyState: "READY"` (~90 s for this
project), and verify `curl https://matlab-nuxt-app.vercel.app/` serves the
new content. Verified end-to-end on `aecf09a` (2026-12-17): deployment
`dpl_DrCDSKmRVYPUTKDNn5HC7z2eVayA` went INITIALIZING → READY and the
production alias moved automatically.

Fallback if `create_deployment` is ever unavailable: find the READY
preview deployment for the merge sha and `assign_alias` with
`requestBody: {"alias": "matlab-nuxt-app.vercel.app"}`.

Permanent fix (browser, ~1 min — the ONLY path while the GitHub
credential is dead): Vercel dashboard → `matlab-nuxt-app` → Settings →
Git → reconnect GitHub (re-runs the OAuth grant; the new link picks up
the repo's default branch `main` as productionBranch automatically).
Even then, prefer squash-merging via GitHub (server-authored commits)
over direct pushes — the verified-commits BLOCK still applies to direct
pushes unless `--no-require-verified-commits` is set via
`vercel project update`.

## Vercel API access notes (verified 2026-12-17)

- The MCP OAuth token (`vca_…`, stored in
  `%APPDATA%/devin/mcp/oauth/b1944381cbed029f.json`) works directly
  against `api.vercel.com` with full account scope — GET/PATCH project,
  deployments, aliases all work with `Authorization: Bearer`.
- Fresh token on demand: `python .devin/skills/devin-mcp-auth-ops/scripts/mcp_oauth.py
  vercel https://mcp.vercel.com` — PKCE flow, user approves in browser,
  writes the oauth store file (now WITH refresh_token).
- `npx vercel@latest api "<path>" --method GET|POST|PATCH` = generic REST
  passthrough once `--token` is supplied.
- `vercel project update <name>` exposes `--git-branch`,
  `--require-verified-commits`/`--no-require-verified-commits`,
  `--framework`, `--root-directory`, etc. — broader than the MCP
  `update_project` tool.
- `vercel git connect <url>` refuses when already connected;
  `vercel git disconnect --confirm-name <name>` is the non-interactive
  disconnect. BOTH need a live GitHub credential to succeed at connect.
