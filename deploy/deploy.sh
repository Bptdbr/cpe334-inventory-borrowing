#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Inventory & Borrowing (team BoyziBoys) - Cloud Run deployment script
# ==============================================================================
# Usage:
#   DRY_RUN=1 ./deploy/deploy.sh      (default: only prints the gcloud/docker commands)
#   DRY_RUN=0 ./deploy/deploy.sh      (real run, from a clean checkout of main)
#
# WHAT THIS SCRIPT DOES (manual first deployment / manual redeploy)
#   Builds the root Dockerfile, pushes the image by full commit SHA, updates the
#   migration job, runs it, then updates the Cloud Run service.
#   It creates NO infrastructure, secrets or IAM: the course portal and the TA
#   pre-provision them. Routine releases are done by GitHub Actions
#   (.github/workflows/deploy.yml -> deploy/release.sh).
#
# ⭐ IMPORTANT
#   - No secret value is stored in this file; secrets stay in Secret Manager.
#   - If the migration job fails the script stops BEFORE the service is updated.
#   - Run from the REPO ROOT (the build uses the root Dockerfile).
#
# CHANGE ME points (checked for this app):
#   - migration/seed command: npm workspaces (db:migrate then db:seed, backend)
#   - secrets: JWT_SECRET (app-secret-1), SEED_DEMO_PASSWORD (app-secret-2)
#   - port, memory and scaling are already configured on the service by the portal
# ==============================================================================

DRY_RUN="${DRY_RUN:-1}"

run_cmd() {
  local arg
  if [ "$DRY_RUN" = "1" ]; then printf '[DRY_RUN] '; else printf '+ '; fi
  for arg in "$@"; do printf '%q ' "$arg"; done
  printf '\n'
  if [ "$DRY_RUN" != "1" ]; then "$@"; fi
}

# Shared course project: no project discovery and no project IAM changes.
PROJECT_ID="${PROJECT_ID:-cpe-se-course-2026}"
[[ "$PROJECT_ID" == "cpe-se-course-2026" ]] || { echo 'Wrong course project' >&2; exit 1; }
REGION="${REGION:-asia-southeast1}"
[[ "$REGION" == "asia-southeast1" ]] || { echo 'Wrong assigned region' >&2; exit 1; }

REPO_NAME="s9bc98308"
SQL_INSTANCE="s9bc98308-pg"
SERVICE_NAME="s9bc98308"
MIGRATE_JOB_NAME="s9bc98308-migrate"
SQL_CONN_NAME="${PROJECT_ID}:${REGION}:${SQL_INSTANCE}"

if [ "$DRY_RUN" = "1" ]; then
  IMAGE_TAG="${IMAGE_TAG:-0000000000000000000000000000000000000000}"
else
  IMAGE_TAG="${IMAGE_TAG:-$(git rev-parse HEAD)}"
  [[ "$(git branch --show-current)" == "main" ]] || { echo 'Deploy reviewed main only' >&2; exit 1; }
  [[ "$IMAGE_TAG" == "$(git rev-parse HEAD)" ]] || { echo 'IMAGE_TAG must match HEAD' >&2; exit 1; }
fi
[[ "$IMAGE_TAG" =~ ^[0-9a-f]{40}$ ]] || { echo 'Use full commit SHA' >&2; exit 1; }
IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/${SERVICE_NAME}:${IMAGE_TAG}"

# Secret Manager secret names (values are never stored in this repo).
SECRET_JWT="s9bc98308-app-secret-1"
SECRET_SEED_PASSWORD="s9bc98308-app-secret-2"
APP_SECRETS="JWT_SECRET=${SECRET_JWT}:latest,SEED_DEMO_PASSWORD=${SECRET_SEED_PASSWORD}:latest"

echo "=================================================================="
echo "Inventory & Borrowing Cloud Run deployment"
echo "Project : ${PROJECT_ID}"
echo "Region  : ${REGION}"
echo "Dry Run : ${DRY_RUN}"
echo "=================================================================="

# ==============================================================================
# Portal/TA pre-provisions infrastructure and public service IAM.
# These names must exist. Never create or modify project-level IAM here.
# ==============================================================================
if [ "$DRY_RUN" != "1" ]; then
  gcloud run services describe "$SERVICE_NAME" --project "$PROJECT_ID" --region "$REGION" >/dev/null
  gcloud run jobs describe "$MIGRATE_JOB_NAME" --project "$PROJECT_ID" --region "$REGION" >/dev/null
fi

# 1. Build and push the image (tag = full commit SHA), then pin it by digest.
run_cmd gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet
run_cmd docker build --platform linux/amd64 --tag "$IMAGE_URI" .
run_cmd docker push "$IMAGE_URI"
if [ "$DRY_RUN" != "1" ]; then
  IMAGE_URI="$(gcloud artifacts docker images describe "$IMAGE_URI" --project "$PROJECT_ID" --format='value(image_summary.fully_qualified_digest)')"
  [[ "$IMAGE_URI" == "${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/${SERVICE_NAME}@sha256:"* ]] || { echo 'Missing image digest' >&2; exit 1; }
fi

# 2. Update and execute the migration + idempotent seed job.
run_cmd gcloud run jobs update "$MIGRATE_JOB_NAME" \
  --image "$IMAGE_URI" \
  --region "$REGION" \
  --command sh \
  --args "^|^-c|npm run db:migrate --workspace=backend && npm run db:seed --workspace=backend" \
  --add-cloudsql-instances "$SQL_CONN_NAME" \
  --update-secrets "$APP_SECRETS" \
  --max-retries 0 \
  --task-timeout 600s \
  --project "$PROJECT_ID"

if ! run_cmd gcloud run jobs execute "$MIGRATE_JOB_NAME" --region "$REGION" --wait --project "$PROJECT_ID"; then
  printf '%s\n' "ERROR: migration job '${MIGRATE_JOB_NAME}' failed. Aborting service deployment." >&2
  exit 1
fi

# 3. Update the service (same image digest) and send it all traffic.
run_cmd gcloud run services update "$SERVICE_NAME" \
  --image "$IMAGE_URI" \
  --region "$REGION" \
  --add-cloudsql-instances "$SQL_CONN_NAME" \
  --update-secrets "$APP_SECRETS" \
  --update-env-vars "TZ=UTC" \
  --project "$PROJECT_ID"

run_cmd gcloud run services update-traffic "$SERVICE_NAME" --to-latest --project "$PROJECT_ID" --region "$REGION" --quiet

if [ "$DRY_RUN" = "1" ]; then
  SERVICE_URL="https://${SERVICE_NAME}-<hash>-as.a.run.app"
else
  SERVICE_URL="$(gcloud run services describe "$SERVICE_NAME" --region "$REGION" --project "$PROJECT_ID" --format='value(status.url)')"
fi

printf '\n%s\n' "Deployment completed. Service URL: ${SERVICE_URL}"
printf '%s\n' "Health: ${SERVICE_URL}/health  Readiness: ${SERVICE_URL}/api/ready"
