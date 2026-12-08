#!/bin/sh
# Puts the multiplier plate back right of the frame on desktop / landscape (as before 2026-12-03).
cd "$(dirname "$0")" && cp stateGame.svelte.ts ../../../src/game/stateGame.svelte.ts && echo restored
