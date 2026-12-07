set shell := ["bash", "-euo", "pipefail", "-c"]

bin := justfile_directory() / "node_modules/.bin"

default:
    @just --list

# Install the pinned tools (pnpm, from package.json's packageManager)
install:
    pnpm install --frozen-lockfile

# Every check CI runs
ci: lint test vendor-check

# Lint and check formatting with biome
lint:
    {{ bin }}/biome check .

# Format and apply safe fixes
fmt:
    {{ bin }}/biome check --write .

# Unit and end-to-end tests (vitest + jsdom)
test:
    {{ bin }}/vitest run

# Rebuild vendor/ from the age-encryption version package.json pins
vendor:
    node scripts/vendor.mjs

# Fail when vendor/ is not what the pinned age-encryption builds
vendor-check: vendor
    git diff --exit-code -- vendor
    test -z "$(git ls-files --others --exclude-standard -- vendor)" || { echo "untracked files in vendor/" >&2; exit 1; }

# Assemble the files GitHub Pages serves into _site/
site:
    rm -rf _site
    mkdir -p _site/vendor _site/shares
    cp index.html app.js style.css _site/
    cp vendor/age-encryption-*.js vendor/age-encryption-*.LICENSE.txt _site/vendor/
    find shares -maxdepth 1 -name '*.age' -exec cp {} _site/shares/ \;

# Serve the site on http://localhost:8000
serve: site
    python3 -m http.server --directory _site 8000

# Delete shares committed more than the given number of days ago, one commit each (run daily by the pages workflow)
expire days="7":
    #!/usr/bin/env bash
    set -euo pipefail
    cutoff="$(( $(date +%s) - {{ days }} * 86400 ))"
    for file in shares/*.age; do
        [[ -e "$file" ]] || continue
        if (( $(git log -1 --format=%ct -- "$file") < cutoff )); then
            id="$(basename "$file" .age)"
            git rm --quiet -- "$file"
            git commit --quiet -m "share: expire $id"
            echo "expired $id"
        fi
    done
