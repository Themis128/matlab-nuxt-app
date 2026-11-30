---
name: test-suite-ops
description: Run, diagnose, and repair the matlab-nuxt-app Vitest suite (vitest 5 + happy-dom). Covers the known hang classes, auto-import mocking, process.dev gating, and mock-drift fixes. Use when `npx vitest run` hangs, times out, or shows unhandled rejections.
---

# matlab-nuxt-app test suite ops

Stack: Nuxt 4 + Vitest 5.1.2 + happy-dom + TypeScript 6. Suite: ~70 files / ~790 tests, ~40s when healthy.

## Commands

```bash
npx vitest run                      # full suite (~40s)
npx vitest run <file>               # single file
npx vitest run <file> -t "<name>"   # single test
npm run typecheck:ci                # vue-tsc + tsc (must stay clean)
npx eslint <files>                  # lint; --fix only on .ts files, NEVER bulk-fix .vue (prettier/vue rule conflict mangles templates)
```

## Known failure classes (all hit 2026-11-30, vitest 5 migration)

### 1. Suite hang / never exits

- `composables/__tests__/usePerformance.test.ts` was the hang — vitest 5 + happy-dom teardown issue (vitest#12081 class). Fixed by additive `process.client` mutation + `afterEach` cleanup instead of replacing `global.process`.
- **Never** replace `global.process`/`global.window` wholesale in a test — breaks vitest worker IPC → hang. Mutate additively: `(process as any).client = true` and restore in `afterEach`.
- `tests/setup/vue-globals.ts` is the shared setup: Vue reactivity globals, Nuxt auto-imports (`useI18n`, `useRoute`, `useSeoMeta`, `useHead`, `useSentryLogger`), `performance.now`, and `process.dev = true` (Nuxt/Nitro defines it at runtime; plain Node doesn't — dev-gated `console.warn`s silently no-op without it).

### 2. `vi.mock` doesn't intercept — composable uses auto-imports

Auto-imported functions resolve at runtime, bypassing `vi.mock`. Fix: add **explicit imports** in the composable (e.g. `import { useImageCacheStore } from '~/stores/imageCacheStore'`, `import { ref, computed } from 'vue'`). Watch for wrong path prefixes — store lives at `application/features/...`, NOT `app/application/...`.

### 3. Private closure state asserted by tests

If a test reads `(composable as any).ws`, expose live getters on the return object: `get ws() { return ws; }`.

### 4. `vi.mock` factory TDZ

Factory referencing a `const` declared later → ReferenceError. Use `vi.hoisted(() => ...)` for shared mocks.

### 5. Mock implementation pollution

`vi.clearAllMocks()` clears calls but NOT `mockReturnValue`/`mockImplementation`. A `isCached.mockReturnValue(true)` in one test leaks into the next. Pin implementations inside the affected test.

### 6. Dynamic import path must be a literal

`import('~/application/features/analytics/store/analytics.store')` — Vite can't analyze template-literal/dynamic specifiers for mocking; also must match the real path exactly.

### 7. Unhandled rejection fails the run (exit 1 even with all tests green)

Promise rejects while timers advance before `.rejects` attaches. Fix: create the assertion BEFORE advancing: `const assertion = expect(promise).rejects.toThrow(...)` then `await assertion` after `advanceTimersByTimeAsync`.

### 8. happy-dom DOM crashes on plain-object mocks

`document.body.appendChild(mockLink)` where mockLink is a plain object → `NodeUtility.isInclusiveAncestor` crash. Stub `appendChild`/`removeChild` with `mockImplementation`.

### 9. API drift between test and source

Tests asserting old shapes fail after refactors: `useSeoMeta` keywords moved to `useHead`; `articleAuthor` is now an array; `useSafeAsync` fallback returns inside the handler (not `default` option); `useSentryLogger` method is `logError` not `error`; `getSentryInstance()` must return a STABLE object or assertions check a different instance; locale warn message has `[Locale Store]` prefix.

## Zod 4 note

`.errors` → `.issues` (fixed in env-validation, component-props-validation, price-v2 endpoint).

## Pre-commit gate

`lint-staged` runs `eslint --fix` + `prettier --write` on staged files — verify `.vue` files aren't mangled after commit (`git show --stat`, spot-check diff).
