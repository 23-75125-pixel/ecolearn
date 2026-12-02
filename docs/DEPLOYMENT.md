# ECoLearn deployment and scalability

The web tier is stateless: authentication cookies are managed by Supabase SSR,
database state lives in Supabase/Postgres, and uploaded credentials live in
Supabase Storage. This allows multiple Next.js replicas behind a load balancer.

## Local Docker load-balanced setup

1. Copy `.env.example` to `.env.local` and provide the Supabase URL and anon key.
2. Set `NEXT_PUBLIC_SITE_URL=http://localhost:8080`.
3. Start two app replicas and Nginx:

   ```bash
   docker compose --env-file .env.local build --no-cache --pull
   docker compose --env-file .env.local up
   ```

4. Open `http://localhost:8080`.

Nginx distributes requests between `app1` and `app2`. It applies a general
limit of 10 requests/second per client IP and a stricter 3 requests/minute
limit to authentication endpoints. Requests above the limit receive HTTP 429.

The image uses Node 22 Debian slim and explicitly installs optional native npm
packages. This avoids Alpine/musl build failures such as a missing
`lightningcss.linux-x64-musl.node` module.

Compose builds the image only once (`app1`) and runs that same image as `app2`,
so a local deployment does not perform two concurrent `npm ci` downloads. The
Supabase values are injected at runtime from `.env.local`; build-time placeholder
values are used only to satisfy the Next.js build environment check.

## Kubernetes deployment

The manifests under `deploy/kubernetes/` provide three initial replicas, a
ClusterIP Service, Nginx Ingress rate limiting, rolling updates, health probes,
resource requests/limits, an HPA (3–12 replicas), and a PodDisruptionBudget.

Before applying them:

```bash
kubectl create namespace ecolearn
kubectl -n ecolearn create secret generic ecolearn-secrets \
  --from-literal=NEXT_PUBLIC_SUPABASE_URL='https://YOUR_PROJECT.supabase.co' \
  --from-literal=NEXT_PUBLIC_SUPABASE_ANON_KEY='YOUR_SUPABASE_ANON_KEY'
```

Replace the image in `deploy/kubernetes/deployment.yaml`, set the real domain
and TLS secret in `ingress.yaml`, then apply:

```bash
kubectl apply -k deploy/kubernetes/
kubectl -n ecolearn rollout status deployment/ecolearn-web
```

The cluster needs an Nginx Ingress Controller and Metrics Server for the
Ingress and HPA resources. The Ingress enforces 10 requests/second per client
IP with a burst of five and caps concurrent connections at 40. Use a managed
external load balancer in front of the Ingress Controller for multi-node
availability.

### One-command local Kubernetes cluster

When `kubectl`, Kind, or Minikube are not installed, Docker Desktop or a
running Docker Engine is enough:

```bash
npm run k8s:local
```

The script downloads pinned `kubectl` and k3d binaries into the ignored
`.tools/` directory, creates the `ecolearn-local` context, builds/imports the
image, installs Metrics Server, creates the local secret from `.env.local`,
and applies the local Kustomize overlay. It exposes the app at
`http://ecolearn.localhost:8080` and uses k3d's bundled Traefik only for local
routing; production continues to use the Nginx Ingress manifest above.

The local script imports the image with k3d's direct mode so the image is
available on every node. This is required when the local deployment uses
`imagePullPolicy: Never`.

## Operational notes

- Do not commit real values from `secret.example.yaml` or any `.env.local`.
- Rate limiting at the edge protects all replicas consistently within one Nginx
  instance/controller. For a multi-region deployment, use a managed global
  rate-limiting/WAF service or a shared Redis-backed limiter.
- The `/api/health` endpoint checks only process health and deliberately does
  not call Supabase, so orchestration does not restart healthy app pods during a
  temporary database outage.
