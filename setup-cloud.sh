#!/usr/bin/env bash
# Run once in Google Cloud Shell with a dedicated Google Cloud project.
set -euo pipefail
project="${1:?Specify a dedicated Google Cloud project ID}"
number="$(gcloud projects describe "$project" --format='value(projectNumber)')"
[[ "$number" =~ ^[0-9]+$ ]]
pool=project-tab-opener
sa="pto-store@$project.iam.gserviceaccount.com"
resource="projects/$number/locations/global/workloadIdentityPools/$pool"
condition="assertion.repository_id == '1497108615' && assertion.repository_owner_id == '15861316' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref == 'akikuno/Project-Tab-Opener-for-ChatGPT/.github/workflows/store.yml@refs/heads/main'"
gcloud services enable chromewebstore.googleapis.com iamcredentials.googleapis.com sts.googleapis.com iam.googleapis.com --project="$project"
gcloud iam service-accounts create pto-store --display-name="Project Tab Opener publisher" --project="$project"
gcloud iam workload-identity-pools create "$pool" --location=global --project="$project"
gcloud iam workload-identity-pools providers create-oidc github --workload-identity-pool="$pool" --location=global --project="$project" \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
  --attribute-condition="$condition"
gcloud iam service-accounts add-iam-policy-binding "$sa" --project="$project" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/$resource/attribute.repository_id/1497108615"
printf 'GCP_PROVIDER=%s/providers/github\nGCP_SERVICE_ACCOUNT=%s\n' "$resource" "$sa"
