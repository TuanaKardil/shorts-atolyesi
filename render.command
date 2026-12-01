#!/bin/bash
# Mac: çift tıkla (açılmazsa Terminal'de: bash render.command). Hikâye ve modu sorar.
cd "$(dirname "$0")" && bash scripts/render.sh "$@"
