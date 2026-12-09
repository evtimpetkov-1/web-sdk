import { stateBet, stateUrlDerived } from 'state-shared';

import config, { ANTE_PIN_FACTOR } from './config';
import { ART, HISTORY, HISTORY_IN_BAR, LOGO_OVER, LOGO_UPRIGHT, UI_RAIL } from './constants';
import { stateLayoutDerived } from './stateLayout';
import type { GameType } from './types';

export type RiskMode = keyof typeof config.tables;
export const RISK_MODES = Object.keys(config.tables) as RiskMode[];

export const stateGame = $state({
	gameType: 'basegame' as GameType,
	/** balls still falling, over every round in the air (rapid drops) */
	ballsInFlight: 0,
	rows: config.rows,
	/** drops asked for so far: the DROP button's face plays its drop on each */
	dropCount: 0,
	/** balls let out of the dispenser so far: the snow globe kicks its pile on each */
	released: 0,
	/** a 100-ball round's globe building pressure before it lets go (GlobeDispenser): when it started, how long (ms) */
	charge: null as null | { at: number; ms: number },
	/** a 100-ball round's balls are streaming out of the globe */
	pouring: false,
	/** the last balls landed, newest first (HISTORY.size at most): what each paid, x the bet, and what its multiplier pins came to */
	history: [] as { id: number; multiplier: number; pins: number; born: number }[],
	/** the risk and ante of the round whose balls are falling (the board shows ITS pins until they land) */
	dropMode: null as null | { risk: RiskMode; ante: boolean },
	/** a paid choice waiting for the player's confirmation (Stake: a mode costing more than 2x is confirmed) */
	confirm: '' as '' | 'ante' | 'hundred',
});

/**
 * The 12 RGS modes are a risk, an ante (pins x5, cost 10x) and a ball count (1 or 100): BASE, BASE_ANTE, BASE_100,
 * BASE_ANTE_100, HIGH ... stateBet.activeBetModeKey holds the mode the player has chosen: the risk and the two
 * switches, ANTE and 100 BALLS (each confirmed once as it is switched on).
 */
export const modeKey = (risk: RiskMode, ante: boolean, hundred = false) => `${risk}${ante ? '_ante' : ''}${hundred ? '_100' : ''}`.toUpperCase();
export const parseMode = (key: string) => {
	const k = key.toLowerCase();
	const risk = RISK_MODES.find((r) => k === r || k.startsWith(`${r}_`)) ?? 'base';
	return { risk, ante: k.includes('_ante'), hundred: k.endsWith('_100') };
};
/** the selected risk (BASE / HIGH / EXTREME), lowercased */
const mode = (): RiskMode => parseMode(stateBet.activeBetModeKey).risk;
/** the ante is on */
const ante = () => parseMode(stateBet.activeBetModeKey).ante;
/** 100 BALLS switched on: every DROP is one 100-ball round (its _100 mode) until it is switched off */
const hundred = () => parseMode(stateBet.activeBetModeKey).hundred;
/** what the board shows: the falling round's risk and ante, else the selected ones */
const boardMode = () => (stateGame.ballsInFlight > 0 && stateGame.dropMode ? stateGame.dropMode : { risk: mode(), ante: ante() });
const multipliers = () => config.tables[boardMode().risk];
/** the board's multiplier pins, with the ante's x5 when it is on */
const pins = () => {
	const shown = boardMode();
	return config.multiplierPins[shown.risk].map((pin) => ({ ...pin, base: pin.multiplier, multiplier: pin.multiplier * (shown.ante ? ANTE_PIN_FACTOR : 1) }));
};

/** the board's box in plate px around its centre: the logo rises over the top, v1's drift hangs below */
const BOX = ART.box;

/**
 * The bar's top in canvas px: the generic UI's height in the SDK's standard layout units, as
 * Dynamite Gulch measured it (desktop 108, phone landscape 124, upright 540: the button row above
 * the strip). A replay has no bar, only its HUD strip.
 */
// portrait 410 and tablet 360 (were Dynamite Gulch's 540): measured here 2026-12-08, the DROP button's ring top
// stands 397 units over the bottom on a 430 x 900 phone and 341 on a 1000 x 900 tablet; 540 left an empty band
// + ACTIONS_ROW upright: ANTE / 100 BALLS stand over the side buttons, either side of DROP's top (GenericUI
// .deck-actions; Evtim, 2026-12-09: "push them further aside and make them bigger"), so they reach only 74 units
// above DROP's top (their own row over DROP took 118)
const ACTIONS_ROW = 74;
const UI_TOP = { desktop: 108, landscape: 124, portrait: 410 + ACTIONS_ROW, tablet: 360 + ACTIONS_ROW } as const;
// the replay strip is 130 units tall (ReplayHud.svelte): the presents stand clear of it
const REPLAY_UI_TOP = 142;
/**
 * The bar as a column at the right (UI_RAIL, GenericUI `rail`): its width + margins in standard units, copied from
 * GenericUI.svelte ([data-mode='rail']: --rail-w 420 desktop / 500 touch, --rail-margin 14) plus a gap; must follow it.
 */
const RAIL = { desktop: 420 + 14 + 24, landscape: 500 + 14 + 18 } as const;
const MARGIN = 0.015;
/** half the width an upright screen fits: the presents' row (17 x 52 / 2 = 442) and a little room */
const FIT_UPRIGHT = 468;
/** an upright screen's side margin, a share of its width (the board is as wide as its row of presents allows) */
const UPRIGHT_EDGE = 0.004;

const boardStage = () => {
	const canvas = stateLayoutDerived.canvasSizes();
	const standard = stateLayoutDerived.mainLayoutStandard().scale;
	const layout = stateLayoutDerived.layoutType() as keyof typeof UI_TOP;
	const replay = stateUrlDerived.replay();
	const rail = !replay && UI_RAIL && (layout === 'desktop' || layout === 'landscape') ? RAIL[layout] * standard : 0;
	const uiTop = replay ? REPLAY_UI_TOP : rail ? 0 : (UI_TOP[layout] ?? UI_TOP.desktop);
	const barTop = canvas.height - uiTop * standard;
	const upright = canvas.height > canvas.width;
	const top = canvas.height * MARGIN;
	const room = {
		// (upright: the presents' row may run almost from edge to edge)
		width: canvas.width * (1 - 2 * (upright && !replay ? UPRIGHT_EDGE : MARGIN)) - rail,
		height: barTop - top - canvas.height * MARGIN,
	};
	// the history of the last balls: a column each side's width on wide screens (kept on both sides so the board
	// stays centred; with the bar's column at the right, only on the right: the board and its history are centred
	// together in what the column leaves), a row under the board on upright ones
	// (none beside the board when the bar's column holds it: HISTORY_IN_BAR)
	const inBar = !!rail && HISTORY_IN_BAR;
	const historyW = replay || upright || inBar ? 0 : HISTORY.margin + HISTORY.chipW + 30;
	// upright: the history is a column at the screen's right edge, in the sky beside the tree, so it takes no room
	// from the board (Evtim, 2026-12-09: the row under the presents "is annoying and blendng in with the presents")
	const historyH = 0;
	// upright: the board is fitted by its PEG FIELD and presents (FIT_UPRIGHT), the tree's outer boughs may run off
	// the sides (Evtim, 2026-12-08 night: "on portrait the board should be as big as possible")
	const boxW = upright && !replay ? FIT_UPRIGHT * 2 : BOX.right - BOX.left;
	// the layouts with the bar at the BOTTOM (portrait, tablet): the logo stands over the snow globe (LOGO_UPRIGHT), so
	// the board keeps LOGO_OVER units of sky above its box for it (a near-square window had no sky at all there and
	// the logo, beside the tree, ran off the screen's left edge: Evtim, 2026-12-09, "I dont see the logo on top of the
	// globe")
	const logoOver = !replay && !rail && LOGO_UPRIGHT === 'globe' && (layout === 'portrait' || layout === 'tablet');
	const logoRoom = !logoOver ? 0 : upright ? Math.max(0, ((LOGO_OVER.minShare * FIT_UPRIGHT * 2) / ART.logo.ratio) * (1 - LOGO_OVER.notch) - LOGO_OVER.cover) : LOGO_OVER.tablet;
	const size = { width: boxW + (rail ? historyW : 2 * historyW), height: BOX.bottom - BOX.top + historyH + logoRoom };
	const scale = Math.max(0.05, Math.min(room.width / size.width, room.height / size.height));
	// an upright screen is narrow, so the board fits by width and leaves height over: it stands at the bottom of the
	// room, by the buttons, and the spare height is sky above the globe (centred, it left a band under the board)
	const spare = room.height - size.height * scale;
	const y = top + (upright ? spare : spare / 2) + (logoRoom - BOX.top) * scale;
	return {
		scale,
		/** the board's centre x and the plate's top in canvas px */
		x: rail ? canvas.width * MARGIN + (room.width - historyW * scale) / 2 : canvas.width / 2,
		y,
		/** board units of free height above the board's box (an upright screen's sky): the logo goes there if it fits */
		skyAbove: (upright ? spare : spare / 2) / scale + logoRoom,
		/** the logo goes over the snow globe (the bottom-bar layouts) */
		logoOver,
		/** where the last balls' history goes: the screen's right edge (upright), a column right of the board, or the bar's column */
		history: upright ? ('edge' as const) : inBar ? ('bar' as const) : ('column' as const),
		/** the screen's right edge in board units (the upright history stands against it) */
		rightEdge: (canvas.width - (rail ? canvas.width * MARGIN + (room.width - historyW * scale) / 2 : canvas.width / 2)) / scale,
	};
};

export const stateGameDerived = {
	mode,
	ante,
	hundred,
	boardMode,
	multipliers,
	pins,
	boardStage,
};
