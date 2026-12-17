# matlab-nuxt-app

Mobile Price Intelligence — machine-learning analytics for mobile phone
datasets, built with Nuxt (Vue 3), FastAPI, scikit-learn, and XGBoost.

## Stack

- **Frontend**: Nuxt 4 / Vue 3, TypeScript, Tailwind, Pinia
- **Backend**: FastAPI service under `python_api/`
- **ML**: scikit-learn / XGBoost pipelines under `matlab/`, `python/`
- **Docs**: guides and migration notes under `docs/`

## Development

```bash
npm ci                 # install JS deps
npm run dev            # Nuxt dev server
npm run dev:all        # Nuxt + Python API together
npm run typecheck      # vue-tsc type checking
npm run lint           # JS/TS linting
npm run check:all      # full local check suite
make dev               # devcontainer full-stack start
make lint              # Python linting (black/isort/flake8/pylint/mypy)
```

## Testing

```bash
npx vitest run         # unit/component tests
npx playwright test    # e2e (playwright.config.ts)
python -m pytest       # Python tests
```

## CI

GitHub Actions on self-hosted runners (`runs-on: matlab-nuxt-app`):
Pull Request Quick Checks, Unit & Component Tests, Security Scan,
Documentation Check, Check Critical TODOs. `main` is protected — changes
land via PR.
