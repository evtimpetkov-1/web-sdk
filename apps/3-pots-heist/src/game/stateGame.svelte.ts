import _ from 'lodash';
import { Tween } from 'svelte/motion';

import { stateBet, stateBetDerived, stateUrlDerived } from 'state-shared';
import { waitForTimeout } from 'utils-shared/wait';
import { createEnhanceBoard, createReelForSpinning } from 'utils-slots';
import { createGetWinLevelDataByWinLevelAlias } from 'utils-shared/winLevel';

import config from './config';
import { BAG_KEYS, type BagKey, type GameType, type RawSymbol } from './types';
import type { BookEventOfType } from './typesBookEvent';
import { stateLayoutDerived } from './stateLayout';
import { winLevelMap } from './winLevelMap';
import { eventEmitter } from './eventEmitter';
import { FRAME_ART, LOGO_ART, SYMBOL_ART } from './heistArt';
import {
	SYMBOL_SIZE,
	BOARD_SIZES,
	BOARD_DIMENSIONS,
	FRAME_BOX,
	FRAME_UNIT,
	BAGS_TOP,
	BAG_LAYOUT,
	EXPAND_ROWS,
	EXPAND_HEIGHT,
	MULT_LAYOUT,
	type Rows,
	INITIAL_BOARD,
	SPIN_OPTIONS_DEFAULT,
	SPIN_OPTIONS_FAST,
	INITIAL_SYMBOL_STATE,
	REEL_LAND_RATES,
	ladderRate,
	FS_COUNTER,
	FS_LOGO_WIDE,
	TOTAL_ON_FRAME,
	TOTAL_WIN_PLACE,
} from './constants';

/**
 * TWO boards: the 6x4 one and the 6x6 one of the Expand pot. A spinning reel's length is
 * fixed when it is made (utils-slots), so the game switches boards instead of resizing
 * one: `stateGame.board` is the one in play, `stateGame.rows` its row count. Each reel
 * holds [top padding, its rows, bottom padding]; the 6x6 board is drawn EXPAND_ROWS
 * higher (BoardBase), so its lower four rows are the base game's cells.
 */
// One landing sound of a kind a reel, whatever number of Coins or pot symbols it brings (its symbols land in
// the same instant): the Coin's, the pot symbols' and the Collect's are three sounds and may play together.
const landSounds: Record<string, number> = {};
const specialLandSound = (reelIndex: number, name: 'sfx_ph_coin_land' | 'sfx_ph_special_land' | 'sfx_ph_collect_land') => {
	const key = `${name}.${reelIndex}`;
	const now = performance.now();
	if (now - (landSounds[key] ?? -1e9) < 120) return;
	landSounds[key] = now;
	eventEmitter.broadcast({ type: 'soundOnce', name, forcePlay: !stateBet.isTurbo });
};

// The reel spin loop: on from the moment the reels start turning (reelsStart) until the last reel comes down
// (its onReelStopping). When reel 6 is waited for, Anticipation.svelte stops it and plays the wait in its place
// (the same sound, running faster and higher). Stopped as well wherever the reels are put at rest.
const spinSoundStop = () => eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_ph_reel_spin' });

const createBoard = (rows: Rows, initial: RawSymbol[][]) =>
	_.range(BOARD_DIMENSIONS.x).map((reelIndex) => {
		const reel = createReelForSpinning({
			reelIndex,
			symbolHeight: SYMBOL_SIZE,
			initialSymbols: initial[reelIndex],
			initialSymbolState: INITIAL_SYMBOL_STATE,
			onReelStopping: () => {
				// the spin loop ends as the last reel comes down
				if (reelIndex === BOARD_DIMENSIONS.x - 1) spinSoundStop();
				eventEmitter.broadcast({
					type: 'soundOnce',
					name: 'sfx_ph_reel_land',
					forcePlay: !stateBet.isTurbo,
					rate: ladderRate(REEL_LAND_RATES, reelIndex),
				});
			},
			// symbolIndex: the index in the reel's strip when it lands. Only the cells of the
			// window count; the padding cells above and below land with the reel unseen.
			// A Collect, a Coin and a pot symbol in view each land with their own sound (specialLandSound: one
			// of a kind a reel). A Coin in view starts
			// its reveal (its rig takes the crown off and the value pops in): collectCoins waits for it.
			// A Coin or a pot symbol landing in view shakes the board (Evtim, 2026-12-02: "there should be some
			// earthquake on landing of special symbols - bags symbols or coins"); several on one reel are one quake.
			onSymbolLand: ({ rawSymbol, symbolIndex }) => {
				if (symbolIndex < 1 || symbolIndex > rows) return;
				if (rawSymbol.name === 'C') coinLanded();
				if (rawSymbol.name === 'X') specialLandSound(reelIndex, 'sfx_ph_collect_land');
				else if (rawSymbol.name === 'C') specialLandSound(reelIndex, 'sfx_ph_coin_land');
				else if (/^P[123]$/.test(rawSymbol.name)) specialLandSound(reelIndex, 'sfx_ph_special_land');
				if (rawSymbol.name === 'C' || /^P[123]$/.test(rawSymbol.name)) eventEmitter.broadcast({ type: 'sceneShake', preset: 'specialLand' });
			},
		});

		reel.reelState.spinOptions = () =>
			reel.reelState.spinType === 'fast' ? SPIN_OPTIONS_FAST : SPIN_OPTIONS_DEFAULT;

		return reel;
	});

// plain symbols only: what fills the two new rows before the first expanded spin
const EXPAND_FILLER = ['A', 'K', 'Q', 'J', 'T', 'H1', 'H2', 'H3', 'H4', 'H5'] as const;
/** a 6x4 raw board ([padding, 4 rows, padding] per reel) with two rows added on top */
export const expandRawBoard = (rawBoard: RawSymbol[][]): RawSymbol[][] =>
	rawBoard.map((reel, reelIndex) => {
		const [top, ...rest] = reel;
		const added = _.range(EXPAND_ROWS).map((row) => {
			// never the symbol under it, so the new rows do not seem to pay
			const below = row === EXPAND_ROWS - 1 ? rest[0]?.name : undefined;
			const pool = EXPAND_FILLER.filter((name) => name !== below);
			return { name: pool[(reelIndex * 3 + row * 5 + 1) % pool.length] } as RawSymbol;
		});
		return [top, ...added, ...rest];
	});
/**
 * A raw board with every roaming Collector cell (the free spins' `R`, which the board itself never draws:
 * Collector.svelte stands on it) given a plain symbol. Once the feature is over the Collector is gone, and
 * its cell would be left EMPTY on the board the base game comes back to (Evtim, 2026-12-02: "After a feature
 * with moving collect symbol in base game the slot remain with an empty symbol place"). The symbol is a
 * royal that neither neighbouring reel shows, so it does not seem to make a win.
 */
export const withoutRoaming = (rawBoard: RawSymbol[][]): RawSymbol[][] =>
	rawBoard.map((reel, reelIndex) =>
		reel.map((symbol, row) => {
			if (!symbol.roaming && (symbol.name as string) !== 'R') return symbol;
			const near = new Set([...(rawBoard[reelIndex - 1] ?? []), ...(rawBoard[reelIndex + 1] ?? []), reel[row - 1], reel[row + 1]].map((other) => other?.name));
			const royals = ['A', 'K', 'Q', 'J', 'T'] as const;
			const free = royals.filter((name) => !near.has(name));
			return { name: (free.length ? free : royals)[(reelIndex + row) % (free.length || royals.length)] } as RawSymbol;
		}),
	);
/** ... and back: the lower four rows of a 6x6 raw board */
export const collapseRawBoard = (rawBoard: RawSymbol[][]): RawSymbol[][] =>
	rawBoard.map((reel) => [reel[EXPAND_ROWS], ...reel.slice(EXPAND_ROWS + 1)]);

const boards = { 4: createBoard(4, INITIAL_BOARD), 6: createBoard(6, expandRawBoard(INITIAL_BOARD)) };

export type Reel = (typeof boards)[4][number];
export type ReelSymbol = Reel['reelState']['symbols'][number];

/** which of the three pot features run in these free spins */
export type Features = { expand: boolean; collector: boolean; multiplier: boolean };
export const NO_FEATURES: Features = { expand: false, collector: false, multiplier: false };

export const stateGame = $state({
	board: boards[4],
	rows: 4 as Rows,
	gameType: 'basegame' as GameType,
	// true while a bet's book is playing (playBet)
	roundActive: false,
	/**
	 * the round in play was BOUGHT (a buy_* mode; playBet): it leaves the bags alone, no pot symbol counts and the
	 * bags it opens are not emptied (Evtim, 2026-12-07: "Buy features dont interfere with the progress on the bags")
	 */
	roundBought: false,
	// how full each loot bag is, 1 (empty) to 5 (overflowing): the rigs' levels
	bagLevels: { cash: 1, gem: 1, gold: 1 } as Record<BagKey, number>,
	/** a win is marked on the board (WinMarks: the shade is up): symbols that do not win rest under it */
	winShade: false,
	/**
	 * the pot symbols in view have landed and not yet flown to their bags: they wait in their `pending` loop
	 * (ReelSymbol) while the spin's wins are shown first. Base game only; set by the reveal, cleared by the fly.
	 */
	potsPending: false,
	/** free spins still to be played while the feature runs, undefined outside it: the count inside Spin (FreeSpinCounter writes it) */
	freeSpinsLeft: undefined as number | undefined,
	/** pot symbols each bag has collected since it last opened: what its level follows (constants.ts BAG_LEVEL_ITEMS) */
	bagItems: { cash: 0, gem: 0, gold: 0 } as Record<BagKey, number>,
	features: { ...NO_FEATURES } as Features,
});

/**
 * How far each of the stage's moving parts is along, 0 to 1. The layout below follows
 * them every frame, so the whole board group re-fits smoothly while they run:
 * - `expand`: the frame grown by its two rows (BoardFrame runs it);
 * - `mult`: the multiplier reel slid out beside the frame (MultiplierReel);
 * - `bags`: 1 = room kept for the tallest loot pile a bag can hold (the base game, so
 *   the board never moves as the bags fill), 0 = free spins: no bags, the room over the
 *   frame is the one-row logo's (FS_LOGO).
 */
/**
 * The camera leans in on a point of the board (the Collect anticipation: reel 6; Evtim, 2026-12-02: "there
 * should be some zoom in of the canvas towards reel 6 during the anticipation"). `k`: 0 = no zoom, 1 = fully
 * in; `focus`: the point it closes on, board-local. The board group (SceneShake) takes the whole zoom, the
 * scene behind it (Background) a part of it, so the board comes forward off its wall.
 */
export const sceneZoom = { k: new Tween(0), focus: { x: 0, y: 0 } };
/**
 * How blurred the whole game scene is (the background, the board group, the logo), 0 to 1 (Game.svelte).
 * 1 while the free spins intro builds: the free-spins board is first seen clearly when the intro is pressed
 * away (Evtim, 2026-12-02: "I need to see the build up of the free spins intro first, with blurred stuff
 * behind (reelsboard and background etc)").
 */
export const sceneBlur = new Tween(0);
/**
 * The cells that wear a win frame right now, by cell key (WinMarks). Whatever stands in such a cell is drawn
 * in the board's top layer, OVER its frame, for as long as the frame is up: a still symbol (the Collect, a
 * Coin's empty face) finishes its short win pulse long before the collect is over, and would otherwise go
 * back under the frame (Evtim, 2026-12-02: "the winframe should be behind it").
 */
export const winFramed = $state<Record<string, true>>({});

/**
 * The Collect anticipation's phase. ONE presentation drawn in two layers of the board (Anticipation.svelte): the
 * lightning under the frame's steel, the beating Collect over everything; both read this.
 */
export const anticipation = $state<{ phase: 'off' | 'in' | 'loop' | 'hit' | 'out' }>({ phase: 'off' });
/** the reel frame's kick (FrameFx sets it to 1 and lets it run out): BoardFrame swells its steel border by it */
export const frameKick = new Tween(0);
export const SCENE_ZOOM = { board: 0.13, scene: 0.07 };

export const stageProgress = {
	expand: new Tween(0),
	mult: new Tween(0),
	bags: new Tween(1),
};

/**
 * The stage: where the board group (the bags, the frame, the reels) stands and how
 * large, per layout. The group is laid out in board-local units (origin = the cells'
 * top-left, constants.ts) and scaled as one about the board's centre; everything here
 * is in main-layout units. The stack runs from the top of the tallest loot pile a bag
 * can hold (level 5: nothing is ever cut by the screen's top) to the frame's feet.
 *
 * The generic UI's sizes are measured in the browser (GenericUI.svelte), in standard
 * units (1920x1080; x from the canvas centre, y up from the canvas bottom). Re-measure
 * them if the bar changes.
 * - desktop: a bar along the bottom, with Spin rising over its right end. The frame
 *   comes down to the bar where it is narrower than the gap between the cat's button
 *   and Spin, else it stops above Spin; the larger of the two wins.
 * - landscape (phones, Stake's popouts): a strip along the bottom, the buttons in a
 *   column on the right; the board is centred in what the column leaves.
 * - portrait and tablet: the strip and a row of buttons under the board, which spans
 *   the width and stands on them (the room above is the logo's, when there is one).
 */
const GENERIC_UI = {
	desktop: { barTop: 108, sideLeft: 436, spinTop: 160 },
	landscape: { stripTop: 124, columnLeft: 718 },
	stacked: { top: 540 },
};
const STAGE_TOP = 8; // the screen's top -> the stack
const STAGE_UI_GAP = 6; // the stack -> the UI below it
const STAGE_SIDE = 12; // the frame -> the screen's edge / the buttons beside it
// the board group is never drawn larger than this: the base game, and free spins (where the room over the frame
// goes to the board: constants.ts FS_LOGO_WIDE)
const STAGE_MAX_SCALE = { base: 1.5, free: 1.8 };
// frame.png: its last opaque row (heistArt, measured by the install script)
const FRAME_INK_BOTTOM = FRAME_ART.ink.bottom;
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
/**
 * Free spins: the one-row logo stands over the frame, where the bags stand in the base game (Evtim, 2026-12-02:
 * "the board is way too big in free spins, we need to show the one row logo of the game on top of the board
 * during free spins"). Board-local units: the logo's height, the gap under and over it, and the room the
 * stack keeps for it (so the board is smaller there than it was with nothing over the frame).
 */
const FS_LOGO = { height: 112, gap: 10, room: 112 + 10 * 2 };
// ... except on a wide screen, where the logo stands beside the frame (constants.ts FS_LOGO_WIDE): the stack starts
// this far over the frame's top, and the logo wants this width (main units) left of it
const FS_SIDE = { top: 4, logo: 330 };
/**
 * TOTAL WIN under the frame in free spins (constants.ts TOTAL_WIN_PLACE), board-local units: the brush stroke's
 * height, the gap between the frame's foot and it, the room the stack keeps for it, the lettering's size and the
 * widest the line may be.
 */
export const TOTAL_BELOW = { height: 70, gap: 2, room: 76, size: 38, maxWidth: 400, swashMin: 380 };
const wideLayout = (type: string) => type === 'desktop' || type === 'landscape';
/** how far TOTAL WIN is pulled up onto the frame right now (constants.ts TOTAL_ON_FRAME): free spins on a wide screen only */
const totalOnFrame = (type = stateLayoutDerived.layoutType()) =>
	wideLayout(type) ? TOTAL_ON_FRAME * (1 - stageProgress.bags.current) : 0;
// the stack right now, board-local units (see stageProgress)
const stack = (type: string) => {
	// bags 1 (the base game): room for the tallest loot pile a bag can hold. bags 0 (free spins): the bags are
	// off the screen (Evtim, 2026-12-02: "During free spins remove the top three bags from the screen, we dont
	// need them"), so the stack starts at the frame's own top and the board grows into their room
	const frameTop = FRAME_BOX.y + FRAME_ART.ink.top / FRAME_UNIT;
	const topRoom = FS_LOGO_WIDE === 'side' && wideLayout(type) ? FS_SIDE.top : FS_LOGO.room;
	const frameBottom = FRAME_BOX.y + FRAME_INK_BOTTOM / FRAME_UNIT;
	// what hangs under the frame: the win counter on its brush stroke (the base game's WIN, the free spins' TOTAL
	// WIN). The room is kept whether a win is up or not, so the board never moves when one comes
	const tail = TOTAL_WIN_PLACE === 'below' ? TOTAL_BELOW.room - totalOnFrame(type) : 0;
	return {
		top: lerp(frameTop - topRoom, BAGS_TOP, stageProgress.bags.current) - EXPAND_HEIGHT * stageProgress.expand.current,
		bottom: frameBottom + tail,
		tail,
		left: FRAME_BOX.x,
		right: FRAME_BOX.x + FRAME_BOX.width + MULT_LAYOUT.reach * stageProgress.mult.current,
	};
};

const stage = () => {
	const type = stateLayoutDerived.layoutType();
	const main = stateLayoutDerived.mainLayout();
	const canvas = stateLayoutDerived.canvasSizes();
	// main units per standard unit
	const k = stateLayoutDerived.mainLayoutStandard().scale / main.scale;
	const visibleWidth = canvas.width / main.scale;
	const visibleHeight = canvas.height / main.scale;
	const top = (main.height - visibleHeight) / 2 + STAGE_TOP;
	const left = (main.width - visibleWidth) / 2;
	const right = left + visibleWidth;
	const bottomEdge = (main.height + visibleHeight) / 2;
	const centre = main.width / 2;
	const STACK = stack(type);
	const STACK_SIZE = { width: STACK.right - STACK.left, height: STACK.bottom - STACK.top };
	const free = 1 - stageProgress.bags.current;
	const stacked = type === 'portrait' || type === 'tablet';

	// `frameBottom`: the FRAME may come down only this far (Spin stands beside it there), while what hangs under
	// the frame's middle (TOTAL WIN) may go on down to `bottom`; `between`: what hangs there must stay between
	// these two x (the cat's button and Spin)
	type Room = { left: number; right: number; bottom: number; frameBottom?: number; between?: [number, number] };
	const place = (room: Room) => {
		const scale = Math.min(
			lerp(STAGE_MAX_SCALE.base, STAGE_MAX_SCALE.free, free),
			(room.right - room.left) / STACK_SIZE.width,
			(room.bottom - top) / STACK_SIZE.height,
			room.frameBottom === undefined ? Infinity : (room.frameBottom - top) / (STACK_SIZE.height - STACK.tail),
		);
		const bottom = Math.min(room.bottom, room.frameBottom === undefined ? Infinity : room.frameBottom + STACK.tail * scale);
		// centred sideways in its room ...
		const centred = (room.left + room.right - STACK_SIZE.width * scale) / 2;
		let stackLeft = centred;
		// ... but in free spins on a wide screen the two-row logo stands left of the frame (FS_LOGO_WIDE): where the
		// centred stack leaves it too little, logo and stack are centred TOGETHER (or the stack goes as far right as
		// its room lets it)
		if (free > 0 && FS_LOGO_WIDE === 'side' && wideLayout(type)) {
			const want = FS_SIDE.logo + LOGO_GAP * 2;
			if (centred - left < want) {
				const both = want + STACK_SIZE.width * scale;
				const target = Math.min(room.right - STACK_SIZE.width * scale, (left + room.right - both) / 2 + want);
				stackLeft = lerp(centred, Math.max(centred, target), free);
			}
		}
		// standing on the UI when stacked, else centred between the screen's top and the UI
		const stackTop = stacked ? bottom - STACK_SIZE.height * scale : (top + bottom - STACK_SIZE.height * scale) / 2;
		// what hangs under the frame is centred on the whole stack (see counterLine's `below`)
		const tailCentre = stackLeft + (counterLine().below.x - STACK.left) * scale;
		const reach = (TOTAL_BELOW.swashMin / 2) * scale;
		const fits = !room.between || STACK.tail === 0 || (tailCentre - reach >= room.between[0] && tailCentre + reach <= room.between[1]);
		return { room, scale, stackLeft, stackTop, bottom, fits };
	};
	let rooms: Room[];
	if (type === 'desktop') {
		const ui = GENERIC_UI.desktop;
		const bar = bottomEdge - ui.barTop * k - STAGE_UI_GAP;
		const spin = bottomEdge - ui.spinTop * k - STAGE_UI_GAP;
		const plate: [number, number] = [centre - ui.sideLeft * k + STAGE_SIDE, centre + ui.sideLeft * k - STAGE_SIDE];
		rooms = [
			// between the cat's button and Spin, down to the bar
			{ left: plate[0], right: plate[1], bottom: bar },
			// the whole width: the frame stops above Spin, TOTAL WIN hangs on down to the bar between the buttons ...
			{ left: left + STAGE_SIDE, right: right - STAGE_SIDE, bottom: bar, frameBottom: spin, between: plate },
			// ... or, where it would not stay between them, everything stops above Spin
			{ left: left + STAGE_SIDE, right: right - STAGE_SIDE, bottom: spin },
		];
	} else if (type === 'landscape') {
		const ui = GENERIC_UI.landscape;
		rooms = [{ left: left + STAGE_SIDE, right: centre + ui.columnLeft * k - STAGE_SIDE, bottom: bottomEdge - ui.stripTop * k - STAGE_UI_GAP }];
	} else {
		rooms = [{ left, right, bottom: bottomEdge - GENERIC_UI.stacked.top * k - STAGE_UI_GAP }];
	}
	const placed = _.maxBy(rooms.map(place).filter((candidate) => candidate.fits), 'scale')!;
	const { scale, stackLeft, stackTop } = placed;
	return {
		scale,
		// the board's centre (the four base rows: the board's origin never moves)
		x: stackLeft + (BOARD_SIZES.width / 2 - STACK.left) * scale,
		y: stackTop + (BOARD_SIZES.height / 2 - STACK.top) * scale,
		type,
		stacked,
		/** the stack and the visible screen, main units */
		box: { left: stackLeft, top: stackTop, right: stackLeft + STACK_SIZE.width * scale, bottom: stackTop + STACK_SIZE.height * scale },
		view: { left, top: top - STAGE_TOP, right, bottom: bottomEdge },
		/** where the UI under the stage begins (the bar's top, or Spin's where the board stands beside it), main units */
		uiTop: placed.bottom + STAGE_UI_GAP,
	};
};

/**
 * The logo, main units (null = no room for it). Beside the board where the screen is
 * wide (the stacked logo, left of the frame, level with its upper rows); over the bags
 * where the board spans the width (the one-row logo, or the stacked one when the room
 * above is tall).
 */
const LOGO_GAP = 18;
const LOGO_SIDE_MAX = 430;
const LOGO_SIDE_MIN = 150;
const LOGO_TOP_MIN = 70;
// the one-row logo is not drawn smaller than this (main units)
const LOGO_ROW_MIN = 36;
const logoLayout = () => {
	const now = stage();
	const ratio = (art: { width: number; height: number }) => art.width / art.height;
	const free = stateGame.gameType === 'freegame';
	// free spins on a tablet or an upright screen (and on a wide one with FS_LOGO_WIDE 'top'): the one-row logo in
	// the room the stack keeps over the frame, centred on the whole stack: the frame AND the multiplier reel beside
	// it when it is out (Evtim, 2026-12-02: "logo in free spins should be centered ... you should also consider the
	// multiplier reel"); it slides over as the reel comes out
	if (free && (now.stacked || FS_LOGO_WIDE === 'top')) {
		const height = FS_LOGO.height * now.scale;
		return {
			key: 'phLogoRow',
			x: (now.box.left + now.box.right) / 2,
			y: now.box.top + (FS_LOGO.room / 2) * now.scale,
			width: height * ratio(LOGO_ART.row),
			height,
		};
	}
	if (!now.stacked) {
		// a wide screen: the two-row logo left of the frame, in the base game and (since 2026-12-03) in free spins
		const room = { left: now.view.left + LOGO_GAP, right: now.box.left - LOGO_GAP };
		const width = Math.min(room.right - room.left, LOGO_SIDE_MAX);
		if (width >= LOGO_SIDE_MIN) {
			const height = width / ratio(LOGO_ART.stack);
			const boardTop = now.y - (BOARD_SIZES.height / 2) * now.scale;
			return {
				key: 'phLogoStack',
				x: (room.left + room.right) / 2,
				// level with the base rows' upper part; in free spins with the frame's own upper part (it may be six rows)
				y: Math.max(now.view.top + LOGO_GAP + height / 2, free ? now.box.top + (now.box.bottom - now.box.top) * 0.3 : boardTop + BOARD_SIZES.height * 0.22 * now.scale),
				width,
				height,
			};
		}
		if (!free) return null;
		// free spins with no room beside the frame (a narrow window: the board is as wide as the screen and room is
		// left over it): the one-row logo over the stack
		const above = { top: now.view.top + LOGO_GAP / 2, bottom: now.box.top - LOGO_GAP / 2 };
		const k = Math.min(((now.box.right - now.box.left) * 0.8) / LOGO_ART.row.width, (above.bottom - above.top) / LOGO_ART.row.height);
		if (LOGO_ART.row.height * k < LOGO_ROW_MIN) return null;
		return { key: 'phLogoRow', x: (now.box.left + now.box.right) / 2, y: (above.top + above.bottom) / 2, width: LOGO_ART.row.width * k, height: LOGO_ART.row.height * k };
	}
	// Upright and tablet screens, base game: the ONE-ROW logo over the bags (Evtim, 2026-12-02: "I dont see the
	// logo in tablet and in portrait views ... it should go on top of the bags and be the one row logo").
	// Over the stack where the screen leaves room there; else in the room the stack itself keeps over the bags
	// for their tallest loot piles (empty and half-full bags leave it free; a pile that reaches it stands in
	// front of the logo, which is drawn behind the board group).
	const emptyBagsTop = now.y + (Math.min(...BAG_KEYS.map((bag) => BAG_LAYOUT[bag].tops[0])) - BOARD_SIZES.height / 2) * now.scale;
	const above = { top: now.view.top + LOGO_GAP, bottom: now.box.top - LOGO_GAP / 2 };
	const room = above.bottom - above.top >= LOGO_TOP_MIN ? above : { top: Math.max(now.view.top + LOGO_GAP / 2, now.box.top), bottom: emptyBagsTop - LOGO_GAP / 2 };
	const roomHeight = room.bottom - room.top;
	if (roomHeight < LOGO_ROW_MIN) return null;
	const roomWidth = Math.min((now.view.right - now.view.left) * 0.9, (now.box.right - now.box.left) * 0.8);
	const k = Math.min(roomWidth / LOGO_ART.row.width, roomHeight / LOGO_ART.row.height);
	return {
		key: 'phLogoRow',
		x: (now.box.left + now.box.right) / 2,
		y: (room.top + room.bottom) / 2,
		width: LOGO_ART.row.width * k,
		height: LOGO_ART.row.height * k,
	};
};

const boardLayout = () => ({
	...stage(),
	// width/height stay the board-local BOARD_SIZES; `scale` maps them to main units
	anchor: { x: 0.5, y: 0.5 },
	pivot: { x: BOARD_SIZES.width / 2, y: BOARD_SIZES.height / 2 },
	...BOARD_SIZES,
});

/**
 * The counters (the base game's WIN; FREE SPINS and TOTAL WIN in free spins): one line
 * each on the frame's bottom steel (frame.png rows 832-865). Board-local: `y` the
 * lines' middle, `size` the font size, `maxWidth` what a line may take before it
 * shrinks. The WIN line is centred; in free spins the two share the bar.
 */
const COUNTER_SIZE = SYMBOL_SIZE * 0.24;
/**
 * is FREE SPINS n / total drawn on the frame's steel? Not while the count is inside Spin (FS_COUNTER). A replay has no
 * Spin: there the spins left are a column of the replay strip (ReplayHud; Evtim, 2026-12-08: "in replay - can you move
 * the free spins left counter somewhere and make it more visible").
 */
export const freeSpinsOnFrame = () => FS_COUNTER !== 'button';
const counterLine = () => {
	// frame.png's bottom steel ends at row 865 of his own file (FRAME_ART.rise = the rows the taller top bar added)
	const steel = { top: FRAME_ART.cells.y + FRAME_ART.cells.height, bottom: 865 + FRAME_ART.rise };
	return {
		y: FRAME_BOX.y + (steel.top + steel.bottom) / 2 / FRAME_UNIT,
		size: COUNTER_SIZE,
		centre: BOARD_SIZES.width / 2,
		left: BOARD_SIZES.width * 0.25,
		right: BOARD_SIZES.width * 0.75,
		maxWidth: BOARD_SIZES.width * 0.44,
		// FREE SPINS n / total (when it is on the frame): the left half beside TOTAL WIN, the middle when alone
		free: TOTAL_WIN_PLACE === 'below' ? BOARD_SIZES.width / 2 : BOARD_SIZES.width * 0.25,
		// TOTAL WIN on the steel: the right half beside FREE SPINS, the middle when it has the steel to itself
		total: freeSpinsOnFrame() ? BOARD_SIZES.width * 0.75 : BOARD_SIZES.width / 2,
		// TOTAL WIN under the frame, on its brush stroke (TOTAL_WIN_PLACE 'below'): the line's middle, centred on the
		// whole stack: the frame AND the multiplier reel beside it while it is out (Evtim, 2026-12-07: "total win
		// should be centered if we have a multiplier reel"); it slides over with the reel, as the logo does
		below: {
			x: BOARD_SIZES.width / 2 + (MULT_LAYOUT.reach * stageProgress.mult.current) / 2,
			y: FRAME_BOX.y + FRAME_INK_BOTTOM / FRAME_UNIT + TOTAL_BELOW.gap + TOTAL_BELOW.height / 2 - totalOnFrame(),
		},
	};
};
/** where TOTAL WIN's line stands in free spins, board-local: under the frame, or on its steel (TOTAL_WIN_PLACE) */
const totalWinAt = () => {
	const line = counterLine();
	return TOTAL_WIN_PLACE === 'below' ? line.below : { x: line.total, y: line.y };
};
/** where the base game's WIN line stands, board-local: under the frame like TOTAL WIN, or in the middle of its steel */
const winAt = () => {
	const line = counterLine();
	return TOTAL_WIN_PLACE === 'below' ? line.below : { x: line.centre, y: line.y };
};
export type CounterLine = ReturnType<typeof counterLine>;

/**
 * sceneZoom as a transform of canvas space: a layer drawn in canvas px that takes `share` of the zoom is
 * scaled by `scale` about `focus` (canvas px): x' = focus + (x - focus) * scale.
 */
const zoomOn = (share: number) => {
	const main = stateLayoutDerived.mainLayout();
	const board = boardLayout();
	const perUnit = board.scale * main.scale;
	// on an upright screen the board spans the width: a full lean-in would push reel 1 off it
	const canvas = stateLayoutDerived.canvasSizes();
	const reach = canvas.height > canvas.width ? 0.5 : 1;
	return {
		scale: 1 + share * reach * sceneZoom.k.current,
		focus: {
			x: main.x + (board.x - main.width * 0.5) * main.scale + (sceneZoom.focus.x - BOARD_SIZES.width / 2) * perUnit,
			y: main.y + (board.y - main.height * 0.5) * main.scale + (sceneZoom.focus.y - BOARD_SIZES.height / 2) * perUnit,
		},
	};
};
/**
 * Where each counter's AMOUNT stands, from its line's own x (board-local): what flies to a counter (a
 * collected value) lands on the figure, not on the words. Written by the lines as they lay out
 * (CounterLine.svelte).
 */
export const counterAmountOffset = $state({ win: 0, total: 0 });

const boardRaw = () =>
	stateGame.board.map((reel) => reel.reelState.symbols.map((reelSymbol) => reelSymbol.rawSymbol));

const { enhanceBoard } = createEnhanceBoard();
const enhanced = { 4: enhanceBoard({ board: boards[4] }), 6: enhanceBoard({ board: boards[6] }) };
/** the board in play, with its spin / settle / stop */
const enhancedBoard = () => enhanced[stateGame.rows];
/** both boards' reels watch for their rest position (Board.svelte calls this once) */
const readyToSpinEffect = () => {
	enhanced[4].readyToSpinEffect();
	enhanced[6].readyToSpinEffect();
};

/**
 * Switch boards at rest (never mid-spin): the Expand pot's 6x6 for its free spins, the
 * 6x4 again after them. `rawBoard` is what the new board shows, in ITS shape.
 */
const setRows = (rows: Rows, rawBoard: RawSymbol[][]) => {
	reelsStarted = false;
	reelsAtRest();
	// the Coins whose value was taken this spin are named by row: the grown board has two more rows on top,
	// so they move down the list with their symbols
	const shift = rows - stateGame.rows;
	const moved = Object.keys(coinsTaken).map((key) => key.split('-').map(Number)).map(([reel, row]) => `${reel}-${row + shift}`);
	for (const key of Object.keys(coinsTaken)) delete coinsTaken[key];
	for (const key of moved) coinsTaken[key] = true;
	stateGame.rows = rows;
	stateGame.board = boards[rows];
	enhanced[rows].settle(rawBoard);
};

/**
 * Per reel: true from the spin's start until that reel is at rest again after its bounce (Board.svelte
 * clears it). The symbols of a reel that is turning are drawn UNDER the frame's grid lines (FrameGrid),
 * the rest over them (Evtim, 2026-12-01: "during spin I want the symbols to be BEHIND the reels frame
 * rectangles"). A reel's own `motion` is 'stopped' both before it starts and after it lands, so the
 * start is marked here, on the press.
 */
export const reelTurning = $state(_.range(BOARD_DIMENSIONS.x).map(() => false));
const reelsAtRest = () => reelTurning.fill(false);

/**
 * The Coins whose value has flown to a Collect this spin (BoardFx), by cell key: they show their empty
 * face. Cleared when the reels start again.
 */
export const coinsTaken = $state<Record<string, true>>({});
const coinsBack = () => {
	for (const key of Object.keys(coinsTaken)) delete coinsTaken[key];
};

/**
 * A Coin lands with its crown; its rig takes the crown off and the game pops the value in at the rig's
 * `value` event (Symbol.svelte, CoinValue). A collect must not take a value before it is up: the time
 * the last Coin of this spin is done is kept here. COIN_VALUE_POP_MS = the pop (Symbol.svelte).
 */
export const COIN_VALUE_POP_MS = 300;
const COIN_REVEAL_MS = SYMBOL_ART.C.reveal * 1000 + COIN_VALUE_POP_MS + 60;
let coinRevealsEndAt = 0;
const coinLanded = () => {
	coinRevealsEndAt = Math.max(coinRevealsEndAt, performance.now() + COIN_REVEAL_MS / stateBetDerived.timeScale());
};
/** resolves once every Coin that landed this spin shows its value */
const coinsRevealed = () => waitForTimeout(Math.max(0, coinRevealsEndAt - performance.now()));

/**
 * The reels start ONCE per spin and spin on filler (config.paddingReels) until the
 * book's board is known: on the press (actor.ts), or from the reveal on the paths
 * with no press before it (free spins, turbo autoplay, a held Space, a resumed
 * round). A second start on reels already moving would rebuild their strips: a
 * visible stutter.
 */
let reelsStarted = false;
let reelsStartedAt = 0;
let stopPressed = false;
/** ms the reels have been turning this spin */
const reelsSpunFor = () => performance.now() - reelsStartedAt;
/** STOP was pressed during this spin (Board.svelte): nothing may hold the reels back any longer */
const reelsStopPressed = () => stopPressed;
const reelsStopPress = () => (stopPressed = true);
const reelsStart = async (gameType: GameType) => {
	if (reelsStarted) return;
	reelsStarted = true;
	reelsStartedAt = performance.now();
	stopPressed = false;
	reelTurning.fill(true);
	coinsBack();
	eventEmitter.broadcast({ type: 'soundLoop', name: 'sfx_ph_reel_spin' });
	await enhancedBoard().preSpin({ paddingBoard: config.paddingReels[gameType] });
};
/** ... and land on the reveal's board, reel by reel */
const reelsLand = async (revealEvent: BookEventOfType<'reveal'>) => {
	try {
		await enhancedBoard().spin({ revealEvent, paddingBoard: config.paddingReels[revealEvent.gameType] });
	} finally {
		reelsStarted = false;
		spinSoundStop();
	}
};
/** put a board up at once (resume, a failed bet); no board = the reels as they stand */
const reelsSettle = (rawBoard?: RawSymbol[][]) => {
	reelsStarted = false;
	spinSoundStop();
	reelsAtRest();
	coinsBack();
	enhancedBoard().settle(rawBoard);
};

// win levels

export const { getWinLevelDataByWinLevelAlias } = createGetWinLevelDataByWinLevelAlias({
	winLevelMap,
});

export const stateGameDerived = {
	boardLayout,
	zoomOn,
	counterLine,
	totalWinAt,
	winAt,
	logoLayout,
	boardRaw,
	enhancedBoard,
	readyToSpinEffect,
	setRows,
	reelsStart,
	reelsSpunFor,
	reelsStopPressed,
	reelsStopPress,
	reelsLand,
	reelsSettle,
	coinsRevealed,
	getWinLevelDataByWinLevelAlias,
};
