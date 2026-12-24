#!/bin/sh
# Installs the committed plugin into a throwaway Hermes home and checks what Hermes itself reports.
# Usage: sh tests/hermes/check.sh        (needs hermes on PATH)
set -eu
repo=$(cd "$(dirname "$0")/../.." && pwd)
HERMES_HOME=$(mktemp -d)
export HERMES_HOME
trap 'rm -rf "$HERMES_HOME"' EXIT

hermes plugins validate "$repo"
hermes plugins install "file://$repo" --enable </dev/null
hermes plugins list | grep -q epeios

# HERMES_PYTHON: the interpreter Hermes is installed in, if it is not python3.
"${HERMES_PYTHON:-python3}" "$repo/tests/hermes/discover.py" "$repo"
