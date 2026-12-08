#!/bin/sh
# Puts back Blast Drop's intro as it was before the build-up and feature demos (2026-12-03).
cd "$(dirname "$0")" && cp LoadingScreen.svelte ../../../src/components/LoadingScreen.svelte && echo "intro restored (src/game/softLight.ts is left in place, unused)"
