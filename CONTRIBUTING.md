# Contributing

## Workflow

- `main` is protected — all changes go through pull requests.
- Use conventional commit messages (`feat:`, `fix:`, `chore:`, `docs:`).
- Work from a branch or git worktree; never commit directly to `main`.

## Before pushing

Pre-commit hooks run automatically (lint-staged, yamllint, critical-TODO
check). Fresh worktrees need the main checkout's `node_modules` for
lint-staged/prettier to work:

```bash
ln -s ~/matlab-nuxt-app/node_modules <worktree>/node_modules
npm run typecheck && npm run lint
npm run check:all   # optional full gate
```

## CI gates

Pull Request Quick Checks, Unit & Component Tests, Security Scan and
Documentation Check run on the self-hosted `matlab-nuxt-app` runner.
Keep the tree green — do not merge with failing required checks.
