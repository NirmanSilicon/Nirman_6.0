#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "=== Building React frontend ==="
if ! command -v npm >/dev/null 2>&1; then
  echo "ERROR: npm is required to build the frontend. Install Node.js in the build environment." >&2
  exit 1
fi
(
  cd frontend
  npm ci
  npm run build
)

echo "=== Installing backend dependencies ==="
python -m pip install --upgrade pip
python -m pip install -r backend/requirements.txt

echo "=== Collecting static files ==="
cd backend
python manage.py collectstatic --noinput

echo "Build completed. Run database migrations as a deployment/release step, not during image build."
