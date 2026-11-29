#!/bin/sh
# One-time setup: let .github/workflows/release.yml publish every @writeon
# package through npm trusted publishing (OIDC), without a token.
set -e
for p in core advanced html markdown ui react vue kit server; do
  echo "== @writeon/$p"
  npm trust github "@writeon/$p" --repo writeon-editor/writeon --file release.yml --allow-publish -y
done
