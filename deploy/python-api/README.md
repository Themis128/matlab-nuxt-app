# Python API self-hosted deploy (matlab-api.cloudless.gr)

The Vercel frontend cannot run `python_api/` (FastAPI + sklearn/xgboost/
lightgbm — too heavy for serverless). It is deployed as a Docker container
on the OMV host instead, exposed publicly through the `omv-cloudless`
Cloudflare Tunnel (`a474360d`).

## Live layout (verified 2026-12-17)

- Image: `matlab-python-api:latest`, built from repo-root context:
  `docker build -f Dockerfile.python-api -t matlab-python-api .`
- Container: `matlab-python-api`, `--restart unless-stopped`,
  `-p 8010:8000`. No custom env — CORS defaults in the app.
- Networks: `bridge` (port publish) **and `cloudflared_default`** —
  this second attachment is REQUIRED (see below).
- Public URL: `https://matlab-api.cloudless.gr` → tunnel ingress →
  `http://matlab-python-api:8000` (Docker DNS name on the
  `cloudflared_default` network shared with the `cloudflared-omv`
  container). The ingress does NOT use the LAN IP/port.
- Vercel env: `PYTHON_API_URL=https://matlab-api.cloudless.gr`
  (production + preview) — picked up on each new deployment.
- omv has no persistent repo checkout by default; a build clone lives at
  `~/matlab-nuxt-app-build` (`git clone` + `git lfs pull`, git-lfs
  installed via apt 2026-12-17).

## Rebuild / redeploy

```bash
# on omv
cd ~/matlab-nuxt-app-build && git pull && git lfs pull
docker build -f Dockerfile.python-api -t matlab-python-api .
docker rm -f matlab-python-api
docker run -d --name matlab-python-api --restart unless-stopped \
  --network cloudflared_default \
  -p 8010:8000 \
  matlab-python-api:latest
# --network cloudflared_default puts the container on the tunnel's DNS
# domain so the ingress hostname resolves. The -p publish still works
# alongside it for LAN checks.
curl -s http://localhost:8010/health   # {"status":"healthy",...}
curl -s https://matlab-api.cloudless.gr/health   # same, via tunnel
```

If the container already exists on `bridge` only, attach it instead of
recreating:

```bash
docker network connect cloudflared_default matlab-python-api
```

## Failure mode: public 502 while localhost:8010 is healthy

cloudflared logs show `lookup matlab-python-api on 127.0.0.11:53: no such
host` — the container is not on `cloudflared_default`. Fix with the
`docker network connect` above (hit 2026-12-17 during the currency-model
redeploy; the old README's `docker run` without `--network` caused it).

NOTE: `trained_models/*.pkl` are Git LFS objects — `git lfs pull` before
building or the image ships 130-byte pointer stubs and predictions fail.
LFS pull works anonymously (repo is public).
