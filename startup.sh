#!/usr/bin/env bash
set -euo pipefail
exec python3 -m http.server 3002 --bind 0.0.0.0
