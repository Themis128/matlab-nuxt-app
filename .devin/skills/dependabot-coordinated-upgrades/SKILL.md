---
name: dependabot-coordinated-upgrades
description: Land dependabot major-version groups that can't merge solo (paired majors like vitest+coverage-v8, eslint+prettier+typescript). Covers the audit, the coordinated branch, verification gates, and closing the dependabot PRs. Use when dependabot PRs fail CI or require paired upgrades.
---

# Dependabot coordinated upgrades

Dependabot splits majors into groups, but some majors are **paired** — merging one without the other breaks the build. This repo's base branch is `claude/fix-issues-01TRhsHPvFhrEH1XDbeXRoYL` (NOT main); dependabot PRs target it.

## When a dependabot PR can't land solo

- **vitest 5** requires `@vitest/coverage-v8` + `@vitest/ui` at the same major (#184 was held for this).
- **eslint 10** may require `eslint-config-prettier` 10 + `eslint-plugin-*` peer ranges (#181 dev-tools group).
- **typescript 6** — check the actual latest stable first (`npm view typescript version`); don't trust the dependabot PR title (it once proposed a nonexistent 7.0.2).
- Vercel preview deploys show **BLOCKED** for bot/agent authors — that's the verified-author rule, not a build failure. The base-branch deploy after merge is the real signal.

## Playbook (proven on PR #192, 2026-11-30)

1. Branch off the dependabot base: `git checkout -b chore/<name> origin/claude/fix-issues-01TRhsHPvFhrEH1XDbeXRoYL`
2. `npm install <all paired packages>@<target>` in ONE commit — never split paired majors.
3. Fix the fallout in the same PR:
   - **Zod 4**: `.errors` → `.issues`
   - **TS module resolution**: generated `.nuxt` shims may lose exports — augment via `types/*.d.ts` (`declare module '#imports'`), do NOT exclude the file from tsconfig
   - **DaisyUI/Tailwind 4**: classes built dynamically (`btn-${variant}`) are invisible to content scan → add `@source inline(...)` safelist in `assets/css/main.css`
   - **Tests**: see `test-suite-ops` skill — vitest major bumps break mocks/hangs
4. Gates before PR: `npx vitest run` (all green, no hangs), `npm run typecheck:ci`, `npx eslint` changed files, `nuxt build`.
5. PR body: `Closes #NNN` for each dependabot PR → they auto-close on merge.
6. Post-merge: watch base-branch Vercel deploy → `READY` → `assign_alias` to `matlab-nuxt-app.vercel.app` → smoke-test `/search` + `/api/v1/health` + `/api/products`.

## Vercel deploy flow (see also vercel-deploy-ops skill)

- `list_deployments` (vercel MCP) → find READY deploy for merge sha → `assign_alias` (`id` + `requestBody.alias`, NOT `deploymentId`/`alias` top-level).
- Alias promote is required — the production domain does NOT auto-follow base-branch builds in this setup.

## Backend note

`matlab-api.cloudless.gr` is served by `matlab-python-api` container on omv (port 8010) via `cloudflared-omv` tunnel. If `/api/products` returns "Products retrieval failed", check the tunnel + docker port rules — see cu130-slim `omv-docker-ports-ops` skill.
