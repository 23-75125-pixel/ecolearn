#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TOOLS_DIR="$ROOT_DIR/.tools"
CLUSTER_NAME="ecolearn-local"
KUBECTL_VERSION="v1.31.5"
K3D_VERSION="v5.8.3"

mkdir -p "$TOOLS_DIR"

case "$(uname -m)" in
  x86_64) ARCH="amd64"; K3D_ARCH="amd64" ;;
  aarch64|arm64) ARCH="arm64"; K3D_ARCH="arm64" ;;
  *) echo "Unsupported CPU architecture: $(uname -m)" >&2; exit 1 ;;
esac

download_if_missing() {
  local target="$1"
  local url="$2"
  if [[ ! -x "$target" ]]; then
    echo "Downloading $(basename "$target")..."
    local temporary="${target}.download"
    rm -f "$temporary"
    curl --fail --location --silent --show-error \
      --connect-timeout 15 --max-time 300 --retry 3 --retry-delay 2 \
      "$url" --output "$temporary"
    mv "$temporary" "$target"
    chmod +x "$target"
  fi
}

download_if_missing \
  "$TOOLS_DIR/kubectl" \
  "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/${ARCH}/kubectl"

download_if_missing \
  "$TOOLS_DIR/k3d" \
  "https://github.com/k3d-io/k3d/releases/download/${K3D_VERSION}/k3d-linux-${K3D_ARCH}"

export PATH="$TOOLS_DIR:$PATH"

if [[ ! -f "$ROOT_DIR/.env.local" ]]; then
  echo "Missing .env.local. Copy .env.example to .env.local and add Supabase values first." >&2
  exit 1
fi

read_env_value() {
  local name="$1"
  sed -n "s/^${name}=//p" "$ROOT_DIR/.env.local" | head -n 1 | sed 's/^"//; s/"$//; s/^'"'"'//; s/'"'"'$//'
}

SUPABASE_URL="$(read_env_value NEXT_PUBLIC_SUPABASE_URL)"
SUPABASE_ANON_KEY="$(read_env_value NEXT_PUBLIC_SUPABASE_ANON_KEY)"
if [[ -z "$SUPABASE_URL" || -z "$SUPABASE_ANON_KEY" ]]; then
  echo ".env.local must contain NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY." >&2
  exit 1
fi

if ! "$TOOLS_DIR/k3d" cluster list --no-headers 2>/dev/null | awk '{print $1}' | grep -qx "$CLUSTER_NAME"; then
  echo "Creating k3d cluster $CLUSTER_NAME..."
  "$TOOLS_DIR/k3d" cluster create "$CLUSTER_NAME" \
    --agents 2 \
    --servers 1 \
    --wait \
    -p "8080:80@loadbalancer"
fi

echo "Building the application image..."
docker build \
  --network=host \
  --build-arg "NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL" \
  --build-arg "NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY" \
  --tag ecolearn-web:local \
  "$ROOT_DIR"

"$TOOLS_DIR/k3d" image import ecolearn-web:local -c "$CLUSTER_NAME" --mode direct

echo "Installing Metrics Server for HPA..."
"$TOOLS_DIR/kubectl" apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
"$TOOLS_DIR/kubectl" -n kube-system patch deployment metrics-server --type='json' \
  -p='[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]' \
  2>/dev/null || true

"$TOOLS_DIR/kubectl" apply -f "$ROOT_DIR/deploy/kubernetes/namespace.yaml"
"$TOOLS_DIR/kubectl" -n ecolearn create secret generic ecolearn-secrets \
  --from-literal="NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL" \
  --from-literal="NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY" \
  --dry-run=client -o yaml | "$TOOLS_DIR/kubectl" apply -f -

"$TOOLS_DIR/kubectl" apply -k "$ROOT_DIR/deploy/kubernetes-local"
"$TOOLS_DIR/kubectl" -n ecolearn rollout status deployment/ecolearn-web --timeout=180s

echo
echo "Local Kubernetes deployment is ready."
echo "Context: $($TOOLS_DIR/kubectl config current-context)"
echo "URL:     http://ecolearn.localhost:8080"
echo
echo "Useful commands:"
echo "  $TOOLS_DIR/kubectl -n ecolearn get pods,svc,ingress,hpa"
echo "  $TOOLS_DIR/kubectl -n ecolearn logs deployment/ecolearn-web"
