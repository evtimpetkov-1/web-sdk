import { stateBet, stateUrlDerived } from 'state-shared';

import config from './config';
import { ART } from './constants';
import { stateLayoutDerived } from './stateLayout';
import type { GameType } from './types';

export type RiskMode = keyof typeof config.tables;
export const RISK_MODES = Object.keys(config.tables) as RiskMode[];

export const stateGame = $state({
	gameType: 'basegame' as GameType,
	/** balls still falling, over every round in the air (rapid drops) */
	ballsInFlight: 0,
	rows: config.rows,
});

/** the selected risk mode = the RGS mode (BASE / HIGH / EXTREME), lowercased */
const mode = (): RiskMode => {
	const key = stateBet.activeBetModeKey.toLowerCase() as RiskMode;
	return RISK_MODES.includes(key) ? key : 'base';
};
const multipliers = () => config.tables[mode()];

/** the board's box in plate px around its centre: the logo rises over the top, v1's drift hangs below */
const BOX = ART.box;

/**
 * The bar's top in canvas px: the generic UI's height in the SDK's standard layout units, as
 * Dynamite Gulch measured it (desktop 108, phone landscape 124, upright 540: the button row above
 * the strip). A replay has no bar, only its HUD strip. `modeRoom`: px kept for the risk switch
 * (ModeSwitch) beside the board on wide screens or under it on upright ones.
 */
const UI_TOP = { desktop: 108, landscape: 124, portrait: 540, tablet: 540 } as const;
const REPLAY_UI_TOP = 90;
const MARGIN = 0.025;
const MODE_SIDE = 150;
const MODE_ROW = 64;

const boardStage = () => {
	const canvas = stateLayoutDerived.canvasSizes();
	const standard = stateLayoutDerived.mainLayoutStandard().scale;
	const layout = stateLayoutDerived.layoutType() as keyof typeof UI_TOP;
	const replay = stateUrlDerived.replay();
	const uiTop = replay ? REPLAY_UI_TOP : (UI_TOP[layout] ?? UI_TOP.desktop);
	const barTop = canvas.height - uiTop * standard;
	const upright = canvas.height > canvas.width;
	const side = replay || upright ? 0 : MODE_SIDE * standard;
	const below = replay || !upright ? 0 : MODE_ROW * standard;
	const top = canvas.height * MARGIN;
	const room = {
		width: canvas.width * (1 - 2 * MARGIN) - 2 * side,
		height: barTop - top - below - canvas.height * MARGIN,
	};
	const size = { width: BOX.right - BOX.left, height: BOX.bottom - BOX.top };
	const scale = Math.max(0.05, Math.min(room.width / size.width, room.height / size.height));
	const y = top + (room.height - size.height * scale) / 2 - BOX.top * scale;
	return {
		scale,
		/** the board's centre x and the plate's top in canvas px */
		x: canvas.width / 2,
		y,
		/** where the risk switch goes, canvas px */
		mode: upright
			? { kind: 'row' as const, x: canvas.width / 2, y: y + BOX.bottom * scale + below / 2 }
			: { kind: 'column' as const, x: canvas.width / 2 - (size.width * scale) / 2 - side / 2, y: y + (ART.plate.height / 2) * scale },
	};
};

export const stateGameDerived = {
	mode,
	multipliers,
	boardStage,
};
