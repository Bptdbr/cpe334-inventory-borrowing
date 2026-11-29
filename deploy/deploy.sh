#!/usr/bin/env bash
set -euo pipefail

# deploy/deploy.sh - entry point kept for the course starter-kit layout.
# The GCP resources (Cloud Run service and job, Cloud SQL, registry, secrets) are created
# by the course portal, so this script creates nothing. It delegates to release.sh, which
# updates the migration job, runs it, then updates the service by image digest.
# Required environment: IMAGE_DIGEST, GCP_PROJECT_ID, GCP_REGION (see release.sh).

exec "$(dirname "$0")/release.sh" "$@"
