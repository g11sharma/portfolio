#!/bin/bash
# Paris Market AI: run the daily AI on this Mac, then publish data.json to the website.
# Runs from launchd every weekday morning (see com.g11sharma.parismarketai.plist).
# Fill in the four settings below once, then test it by hand:  ./publish-paris-market-ai.sh
set -euo pipefail

# ---------- settings ----------
# 1. The command that runs your pipeline and writes a fresh data.json
PIPELINE_CMD="cd \$HOME/path/to/paris-market-ai-engine && ./run_daily.sh"
# 2. Where that pipeline writes data.json
DATA_OUT="$HOME/path/to/paris-market-ai-engine/data.json"
# 3. Your portfolio site's folder (the one Netlify deploys), if it's a git repo
SITE_REPO="$HOME/path/to/portfolio"   # your local clone of github.com/g11sharma/portfolio
# 4. The GitHub Pages repo of the project (leave empty to skip)
PMA_REPO="$HOME/path/to/paris-market-ai"
# ------------------------------

export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"   # so launchd finds ollama, python, git, netlify
LOG="$HOME/Library/Logs/paris-market-ai.log"
exec >>"$LOG" 2>&1
echo "=== $(date '+%Y-%m-%d %H:%M') start"

# Skip weekends (Euronext is closed)
dow=$(date +%u); if [ "$dow" -gt 5 ]; then echo "weekend, skipping"; exit 0; fi

# Make sure Ollama (Mistral) is running
if ! curl -s -m 3 http://localhost:11434/api/tags >/dev/null; then
  (ollama serve >/dev/null 2>&1 &) ; sleep 8
fi

# 1. Run the AI
bash -c "$PIPELINE_CMD"

# 2. Sanity check: valid JSON with today's date, otherwise publish nothing
today=$(date +%F)
python3 - "$DATA_OUT" "$today" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
assert d.get("date") == sys.argv[2], f"data.json date is {d.get('date')}, expected {sys.argv[2]}"
assert d.get("market", {}).get("cac"), "no CAC 40 value"
PY

publish () {  # $1 = repo folder, $2 = path of data.json inside it
  [ -n "$1" ] && [ -d "$1/.git" ] || return 0
  cp "$DATA_OUT" "$1/$2"
  cd "$1"
  git add "$2"
  git commit -m "Paris Market AI data $today" || { echo "nothing new in $1"; return 0; }
  git push
  echo "pushed $1"
}

# 3. Publish: a push makes Cloudflare Pages / GitHub Pages redeploy within a minute
publish "$SITE_REPO" "projects/paris-market-ai/data.json"
publish "$PMA_REPO" "data.json"


echo "=== $(date '+%H:%M') done"
