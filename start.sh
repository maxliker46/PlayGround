#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-/home/runner/work/PlayGround/PlayGround}"
BUILD_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

/usr/bin/time -p test -d "$PROJECT_DIR"
cd "$PROJECT_DIR"
/usr/bin/time -p mkdir -p "$BUILD_DIR" "$OPENCODE_WEB_DIR"

# Dependency-free static build: copy the runtime files into project-local dist.
/usr/bin/time -p cp index.html styles.css game.js "$BUILD_DIR/"

# Write exactly one valid JSON object for the worker controller.
/usr/bin/time -p python3 - "$PROJECT_DIR" "$BUILD_DIR" "$OPENCODE_WEB_DIR/deployment-output.json" <<'PY'
import json
import sys

project, directory, target = sys.argv[1:]
with open(target, "w", encoding="utf-8") as output:
    json.dump({"project": project, "directory": directory}, output, ensure_ascii=False)
    output.write("\n")
PY

cd "$BUILD_DIR"
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0
