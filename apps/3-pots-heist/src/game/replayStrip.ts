import { stateUrlDerived } from 'state-shared';

import { stateLayoutDerived } from './stateLayout';

/**
 * The replay strip (ReplayHud): the dark strip of readouts along the screen's foot while a replay plays back, in
 * place of the bar. Standard units: its row's middle up from the screen's bottom (desktop runs a lower row), and
 * the strip's half height. Whatever stands at the foot of the screen in a replay (the "press anywhere" prompt, the
 * free spins intro and outro) keeps above it (Evtim, 2026-12-08: "free spins intro in popup L 800x450 - press
 * anywhre is out of the intro on top of the UI, not nice, this is replay btw").
 */
export const REPLAY_STRIP = { rowDesktop: 58, row: 65, half: 60 };

/** the strip's row, standard units up from the bottom, for a layout type */
export const replayStripRow = (type: string) => (type === 'desktop' ? REPLAY_STRIP.rowDesktop : REPLAY_STRIP.row);

/** canvas px the replay strip takes at the screen's foot; 0 outside a replay */
export const replayFootPx = () =>
	stateUrlDerived.replay()
		? (replayStripRow(stateLayoutDerived.layoutType()) + REPLAY_STRIP.half) * stateLayoutDerived.mainLayoutStandard().scale
		: 0;
