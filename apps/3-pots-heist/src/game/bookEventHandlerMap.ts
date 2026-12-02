import _ from 'lodash';

import { recordBookEvent, checkIsMultipleRevealEvents, type BookEventHandlerMap } from 'utils-book';
import { stateBet, stateBetDerived, stateUi } from 'state-shared';
import { waitForTimeout } from 'utils-shared/wait';
import { COLLECT_ANTICIPATION_X, MIN_SPIN_MS, WIN_LABEL_STACK } from './constants';

import { eventEmitter } from './eventEmitter';
import { playBookEvent, cellCentre, coinValue, getCellKey, isRoaming, BOOK_UNITS_PER_BET } from './utils';
import { winLevelMap, type WinLevel, type WinLevelData } from './winLevelMap';
import { stateGame, stateGameDerived, stageProgress, sceneBlur, counterAmountOffset, withoutRoaming, NO_FEATURES } from './stateGame.svelte';
import type { BookEvent, BookEventOfType, BookEventContext } from './typesBookEvent';
import { BAG_KEYS, FEATURE_KEYS, FEATURE_POT, POTS, type FeatureKey, type Position, type PotSymbol, type RawSymbol } from './types';
import type { MusicName } from './sound';

/**
 * How the book's events are played: the reels spin and land, pot symbols fill their
 * bags, Collects take the Coins, ways wins act, the totals are kept, free spins open
 * with the features of the pots that opened and close again. The events marked MADE UP
 * in typesBookEvent.ts are the front end's own until there is math.
 * The sounds are still Blast Drop's set (sfx_bs_ / bgm_bs_): this game has none of its
 * own yet, so every cue named here is a stand-in.
 */

const winLevelSoundsPlay = ({ winLevelData }: { winLevelData: WinLevelData }) => {
	if (winLevelData?.alias === 'max') eventEmitter.broadcastAsync({ type: 'uiHide' });
	if (winLevelData?.sound?.sfx) {
		eventEmitter.broadcast({ type: 'soundOnce', name: winLevelData.sound.sfx });
	}
	if (winLevelData?.sound?.bgm) {
		eventEmitter.broadcast({ type: 'soundMusic', name: winLevelData.sound.bgm });
	}
	// the count-up runs over its own loop; Win / FreeSpinOutro stop it with the end hit
	if (winLevelData?.presentDuration) {
		eventEmitter.broadcast({ type: 'soundLoop', name: 'sfx_bs_tickup' });
	}
	// the celebration shower is the bed of the big presentations only
	if (winLevelData?.type === 'big') {
		eventEmitter.broadcast({ type: 'soundLoop', name: 'sfx_bs_shower' });
	}
};

// bumped when a presentation's sounds are switched off (winLevelSoundsStop), so a
// late count-end resume (countEndSounds) never fades in music that is already on
let winSoundsRun = 0;
const winLevelSoundsStop = () => {
	winSoundsRun += 1;
	// the tickup normally stops with its end hit; this catches an aborted count-up
	eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_bs_tickup' });
	eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_bs_shower' });
	if (stateGame.gameType === 'freegame') {
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_bs_freespin' });
	} else {
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_bs_main' });
	}
	eventEmitter.broadcastAsync({ type: 'uiShow' });
};

/**
 * A count-up's sounds end when its figure lands, skipped or not: the tickup ends
 * on its hit, the shower stops, and the bed fades away, then is stopped so it
 * starts fresh (not silent: a faded music track resumes at its faded volume).
 * The game's music then fades back in, so the hold before the press is not
 * silent. Used by the big win box (Win.svelte, Evtim 2026-10-27: the shower and
 * bed ran on through the hold and the title exit) and the free spins outro.
 */
const BED_FADE_MS = 700;
const MUSIC_FADE_IN_MS = 1200;
const countEndSounds = ({ bed, music }: { bed?: MusicName; music: () => MusicName | undefined }) => {
	eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_bs_tickup' });
	eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_tickup_end' });
	eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_bs_shower' });
	if (!bed) return;
	const run = winSoundsRun;
	eventEmitter.broadcast({ type: 'soundFade', name: bed, from: 1, to: 0, duration: BED_FADE_MS });
	waitForTimeout(BED_FADE_MS).then(() => {
		eventEmitter.broadcast({ type: 'soundStop', name: bed });
		// the presentation may already be over, with its own music back on
		const name = run === winSoundsRun ? music() : undefined;
		if (!name) return;
		eventEmitter.broadcast({ type: 'soundMusic', name });
		eventEmitter.broadcast({ type: 'soundFade', name, from: 0, to: 1, duration: MUSIC_FADE_IN_MS });
	});
};
// the music under the game right now
const gameMusic = (): MusicName =>
	stateGame.gameType === 'freegame' ? 'bgm_bs_freespin' : 'bgm_bs_main';

/**
 * The free spins outro's count sounds run with the count itself, which starts
 * as the amount pops in (FreeSpinOutro calls `start` and `end`).
 * They used to start with the popup, 2.1 s before the total began to count,
 * and the bed looped on until the curtains closed (Evtim, 2026-10-26). Below
 * the big levels the total counts over its own short bed; big totals take
 * their level's bed and the shower. When the total lands, countEndSounds; the
 * free spins music fades back in under the waiting outro (Evtim, 2026-10-26).
 */
const outroCountSounds = (winLevelData: WinLevelData) => {
	const counts = !!winLevelData?.presentDuration;
	return {
		start: () => {
			winLevelSoundsPlay({ winLevelData });
			if (counts && !winLevelData.sound.bgm) {
				eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_bs_totalwin' });
			}
		},
		end: () => {
			if (!counts) return;
			countEndSounds({
				bed: winLevelData.sound?.bgm ?? 'bgm_bs_totalwin',
				// the press may already have taken the game back to base (its own music)
				music: () => (stateGame.gameType === 'freegame' ? 'bgm_bs_freespin' : undefined),
			});
		},
	};
};


// One animation per CELL: a Wild counted by two ways arrives twice (Board.svelte)
/**
 * The pot a book value names: 1 / 2 / 3 (potTrigger's potType, measured), 'P1'..'P3', or
 * a feature's own name. Anything else is not a pot.
 */
const potSymbol = (value: unknown): PotSymbol | undefined => {
	if (typeof value === 'number' && value >= 1 && value <= 3) return `P${value}` as PotSymbol;
	if (typeof value !== 'string') return undefined;
	const text = value.toLowerCase();
	if (/^p?[123]$/.test(text)) return `P${text.slice(-1)}` as PotSymbol;
	if (/expand|row/.test(text)) return 'P1';
	if (/collect|roam|wild/.test(text)) return 'P2';
	if (/mult/.test(text)) return 'P3';
	return undefined;
};
/**
 * The features a TRIGGERING potTrigger opens. Its `openPots` / `features` have only been
 * seen empty (a spin with no trigger), so both are read leniently, numbers or names, and
 * an entry that names no pot is reported instead of guessed at.
 */
const potFeatures = (bookEvent: BookEventOfType<'potTrigger'>): FeatureKey[] => {
	const named = [...(bookEvent.openPots ?? []), ...(bookEvent.features ?? [])];
	const source = named.length ? named : (bookEvent.potTypes ?? []);
	const pots = source.map((value) => {
		const pot = potSymbol(typeof value === 'object' && value ? ((value as { potType?: unknown; type?: unknown }).potType ?? (value as { type?: unknown }).type) : value);
		if (!pot) console.warn('potTrigger: cannot tell which pot this is', value, bookEvent);
		return pot;
	});
	return FEATURE_KEYS.filter((key) => pots.includes(FEATURE_POT[key]));
};
// the features of the potTrigger that triggered (and where its pots were), until its free spins have begun
let triggeredFeatures: FeatureKey[] | undefined;
let triggeredPots: Position[] = [];

/**
 * The features a freeSpinTrigger opens. MEASURED (a real trigger, 2026-12-01): it carries one flag per
 * feature (`expand`, `roamingCollector`, `multiplierBar`) and `features` as POT NUMBERS ([1]); the mock
 * rounds put FeatureKey names in `features`. The flags are read first, then `features` (numbers or names,
 * through potSymbol), then the potTrigger before it. Also used for a resumed round (createBonusSnapshot).
 */
const triggerFeatures = (bookEvent: BookEventOfType<'freeSpinTrigger'>): FeatureKey[] | undefined => {
	const flags = { expand: bookEvent.expand, collector: bookEvent.roamingCollector, multiplier: bookEvent.multiplierBar };
	const fromFlags = Object.values(flags).some((flag) => typeof flag === 'boolean')
		? FEATURE_KEYS.filter((key) => flags[key] === true)
		: undefined;
	const fromList = bookEvent.features?.length
		? FEATURE_KEYS.filter((key) => bookEvent.features!.some((value) => potSymbol(value) === FEATURE_POT[key]))
		: undefined;
	for (const value of bookEvent.features ?? []) {
		if (!potSymbol(value)) console.warn('freeSpinTrigger: cannot tell which pot this is', value, bookEvent);
	}
	if (fromFlags && fromList && !_.isEqual(fromFlags, fromList)) {
		console.warn('freeSpinTrigger: its flags and its features disagree; the flags are used', bookEvent);
	}
	return fromFlags ?? fromList ?? triggeredFeatures;
};

/**
 * Where what a way pays is shown: its first reel's winning cell (the middle one when there are
 * several), as the reference lines game puts a line's amount on its first symbol.
 */
const wayFirstCell = (positions: Position[]): Position => {
	const first = _.min(positions.map((position) => position.reel))!;
	const cells = _.sortBy(positions.filter((position) => position.reel === first), (position) => position.row);
	const { reel, row } = cells[Math.floor((cells.length - 1) / 2)];
	return { reel, row };
};

/**
 * MEASURED (pot 2, rgs_books.js 105): the roaming Collector is a symbol of the reveal's board
 * (`roaming: true`, name R). Where it stands this spin, or undefined when the board has none.
 */
const roamingCell = (board: BookEventOfType<'reveal'>['board'] | undefined): Position | undefined => {
	for (const [reel, column] of (board ?? []).entries()) {
		const row = column.findIndex((symbol) => isRoaming(symbol));
		if (row >= 0) return { reel, row };
	}
	return undefined;
};
/**
 * MEASURED (pot 3, rgs_books.js 106): the bar's stop is its own event, sent right AFTER the spin's
 * reveal. The reveal needs it while the reels turn, so it is looked up ahead: the first multiplierBar
 * between this reveal and the next one.
 */
const multiplierBarOf = (reveal: BookEventOfType<'reveal'>, bookEvents: BookEvent[]) => {
	const at = bookEvents.findIndex((event) => event === reveal || (event.type === 'reveal' && event.index === reveal.index));
	if (at < 0) return undefined;
	for (const event of bookEvents.slice(at + 1)) {
		if (event.type === 'reveal') return undefined;
		if (event.type === 'multiplierBar') return event;
	}
	return undefined;
};
/** the bar's values in view, top to bottom, as { step from the centre (+ = above), value } */
const barAround = (bar: BookEventOfType<'multiplierBar'>) =>
	(bar.reel ?? []).map((value, index) => ({ step: (bar.centreIndex ?? 3) - index, value }));

const animateSymbols = async ({ positions }: { positions: Position[] }) => {
	await eventEmitter.broadcastAsync({ type: 'boardWithAnimateSymbols', symbolPositions: positions });
};

// ways wins come one by one: this long between two ways (the reference's lines are 180 ms apart; a way's frames
// take about 300 ms to run across the reels here, so the next way waits for them), about this long for all of
// them however many there are, and this long after the last before the amounts are touched
const WAY_GAP_MS = 380;
const WAYS_MAX_MS = 1700;
const WAY_SETTLE_MS = 450;
const WIN_HOLD_MS = 900;
// how many free spins this round holds (the trigger's count plus any retrigger): the outro names it
let freeSpinsTotal = 0;
// what the spin in play has paid so far (Coins collected + ways wins): the WIN line's figure
let spinWin = 0;
// where a collected total or a multiplier lands: the counter line (WIN in the base game,
// TOTAL WIN in free spins), board-local
const counterTarget = () => {
	const line = stateGameDerived.counterLine();
	// the figure itself, not the middle of "TOTAL WIN $..." (CounterLine)
	const free = stateGame.gameType === 'freegame';
	return { x: (free ? line.right : line.centre) + counterAmountOffset[free ? 'total' : 'win'], y: line.y };
};

/**
 * The free spins' features: which pots opened. A book with no `features` (the SDK's
 * plain free spins) plays them with none.
 * `instant`: put in place with no show (a round resumed inside its free spins).
 * Otherwise each arrives in turn once the intro has been pressed away: the frame grows
 * by its two rows, the roaming Collect comes out of the gem bag and waits over the middle of
 * the board for the first free spin to say where it stands, the multiplier reel slides out
 * beside the frame.
 */
const featuresOf = (keys: FeatureKey[] | undefined) =>
	Object.fromEntries(FEATURE_KEYS.map((key) => [key, !!keys?.includes(key)])) as typeof NO_FEATURES;
const startFeatures = async (
	keys: FeatureKey[] | undefined,
	{ instant, collector, multiplier }: { instant?: boolean; collector?: Position; multiplier?: number } = {},
) => {
	stateGame.features = featuresOf(keys);
	if (stateGame.features.expand) {
		if (instant) eventEmitter.broadcast({ type: 'boardExpandSet', expanded: true });
		else await eventEmitter.broadcastAsync({ type: 'boardExpand' });
	}
	if (stateGame.features.collector) {
		// with no cell known yet (the feature's start) it waits over the middle of the board (Collector)
		await eventEmitter.broadcastAsync({ type: 'collectorShow', position: collector, instant: instant && !!collector });
	}
	if (stateGame.features.multiplier) {
		await eventEmitter.broadcastAsync({ type: 'multiplierReelShow', instant, value: multiplier });
	}
};
// ... and away again, behind the closed curtains: the board is 6x4, the bags that opened are empty
const endFeatures = () => {
	eventEmitter.broadcast({ type: 'collectorHide' });
	eventEmitter.broadcast({ type: 'multiplierReelHide' });
	eventEmitter.broadcast({ type: 'boardExpandSet', expanded: false });
	// the roaming Collector's cell is empty on the board (the Collector stood on it): it gets a plain symbol.
	// Only that cell is touched: the rest of the board stays as the last free spin left it (a Coin whose value
	// was collected keeps its empty face)
	const filled = withoutRoaming(stateGameDerived.boardRaw());
	stateGame.board.forEach((reel, reelIndex) =>
		reel.reelState.symbols.forEach((symbol, row) => {
			if (isRoaming(symbol.rawSymbol) && filled[reelIndex]?.[row]) symbol.rawSymbol = filled[reelIndex][row];
		}),
	);
	for (const key of FEATURE_KEYS) {
		if (stateGame.features[key]) eventEmitter.broadcast({ type: 'bagLevelSet', bag: POTS[FEATURE_POT[key]].bag, level: 1 });
	}
	stateGame.features = { ...NO_FEATURES };
	stageProgress.bags.set(1, { duration: 0 });
};

// The way into free spins: the curtains close over the base game, the scene dresses
// for free spins behind them, they part on the intro; the features arrive after it.
const enterFreeSpins = async ({ totalFs, features }: { totalFs: number; features?: FeatureKey[] }) => {
	await eventEmitter.broadcastAsync({ type: 'uiHide' });
	await eventEmitter.broadcastAsync({ type: 'transitionClose' });
	stateGame.gameType = 'freegame';
	// in free spins the bags are off the screen (Bags.svelte) and the stage takes their room (stageProgress)
	stageProgress.bags.set(0, { duration: 0 });
	eventEmitter.broadcast({ type: 'winCounterHide' });
	// The intro comes first: the veil lifts on the free-spins scene BLURRED, with the intro already building over
	// it; the board is seen clearly only once the intro has been pressed away (Evtim, 2026-12-02: "I dont like
	// that imidiately I am seeing the reels board for free spins, instead I need to see a the build up of the
	// free spins intro first, with blurred stuff behind")
	sceneBlur.set(1, { duration: 0 });
	eventEmitter.broadcast({ type: 'freeSpinIntroShow' });
	eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_fs_intro' });
	eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_bs_freespin' });
	void eventEmitter.broadcastAsync({ type: 'transitionOpen' });
	// resolves once the intro has played out and the player pressed through it
	await eventEmitter.broadcastAsync({ type: 'freeSpinIntroUpdate', totalFreeSpins: totalFs, features: features ?? [] });
	eventEmitter.broadcast({ type: 'freeSpinIntroHide' });
	// the scene comes into focus as the intro leaves, and the features arrive on it
	void sceneBlur.set(0, { duration: 520 });
	await startFeatures(features);
	eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
	// the first spin is next (the counter shows the spin in play, see updateFreeSpin)
	eventEmitter.broadcast({ type: 'freeSpinCounterUpdate', current: 1, total: totalFs });
	await eventEmitter.broadcastAsync({ type: 'uiShow' });
};

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	reveal: async (bookEvent: BookEventOfType<'reveal'>, { bookEvents }: BookEventContext) => {
		// the last round's WIN leaves as this spin starts (it stays up after its round)
		eventEmitter.broadcast({ type: 'winCounterHide' });
		const isBonusGame = checkIsMultipleRevealEvents({ bookEvents });
		if (isBonusGame) {
			eventEmitter.broadcast({ type: 'stopButtonEnable' });
			recordBookEvent({ bookEvent });
		}

		spinWin = 0;
		stateGame.gameType = bookEvent.gameType;
		// the shared spin button turns its STOP icon back into the arrows only when
		// this flips back to false (ButtonBet)
		stateUi.reelsSpinning = true;
		try {
			const reels = (async () => {
				// already spinning after a press (actor.ts); started here otherwise
				await stateGameDerived.reelsStart(bookEvent.gameType);
				// a normal base-game spin turns for at least MIN_SPIN_MS from the press; turbo and a STOP
				// press do not wait
				if (bookEvent.gameType === 'basegame') {
					while (!stateBet.isTurbo && !stateGameDerived.reelsStopPressed() && stateGameDerived.reelsSpunFor() < MIN_SPIN_MS) await waitForTimeout(30);
				}
				// the one anticipation of this game, counted here (the book's own array is not used): in the base
				// game, Coins worth COLLECT_ANTICIPATION_X or more on reels 1-5 make reel 6 run on, where alone a
				// Collect can land (Anticipation.svelte plays over it). Never in turbo.
				const anticipation = bookEvent.board.map(() => 0);
				const last = bookEvent.board.length - 1;
				const inView = (reel: RawSymbol[]) => reel.slice(1, -1);
				if (bookEvent.gameType === 'basegame' && !stateBet.isTurbo) {
					const coins = _.sum(bookEvent.board.slice(0, last).flatMap((reel) => inView(reel).map((symbol) => coinValue(symbol) ?? 0)));
					if (coins >= COLLECT_ANTICIPATION_X) {
						anticipation[last] = 1;
						eventEmitter.broadcast({ type: 'anticipationArm', hit: inView(bookEvent.board[last]).some((symbol) => symbol.name === 'X') });
					}
				}
				await stateGameDerived.reelsLand({ ...bookEvent, anticipation });
			})();
			// while the reels turn: the roaming Collector crosses to this spin's cell (the board's R symbol), and
			// the multiplier bar turns with the reels and stops after the last one on this spin's multiplier
			// (the multiplierBar event that follows the reveal)
			const alongside: Promise<unknown>[] = [reels];
			if (bookEvent.gameType === 'freegame') {
				const collector = roamingCell(bookEvent.board);
				if (stateGame.features.collector && !collector) console.warn('reveal: pot 2 is open and the board has no roaming Collector', bookEvent);
				if (collector && !stateGame.features.collector) console.warn('reveal: a roaming Collector on the board and pot 2 is not open', bookEvent);
				if (stateGame.features.collector && collector) {
					alongside.push(eventEmitter.broadcastAsync({ type: 'collectorMove', position: collector }));
				}
				const bar = multiplierBarOf(bookEvent, bookEvents);
				if (stateGame.features.multiplier && !bar) console.warn('reveal: pot 3 is open and no multiplierBar follows this spin', bookEvent);
				if (stateGame.features.multiplier) {
					alongside.push(
						eventEmitter.broadcastAsync({
							type: 'multiplierReelSpin',
							value: bar?.multiplier ?? 1,
							around: bar ? barAround(bar) : undefined,
							anticipation: !!bar?.anticipation,
							until: reels,
						}),
					);
				}
			}
			await Promise.all(alongside);
		} finally {
			stateUi.reelsSpinning = false;
		}
	},
	// Ways wins: every winning cell acts at once (the thieves and the vault play their
	// win, the royals' letters turn to gold) while the WIN line shows what the spin paid.
	winInfo: async (bookEvent: BookEventOfType<'winInfo'>) => {
		// MEASURED: the collect's payout is in here again, as a win of the Collect symbol with
		// meta.collect. collectCoins has shown and counted it already: only the ways wins are left.
		const ways = bookEvent.wins.filter((win) => !win.meta?.collect);
		if (!ways.length) return;
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_win_cycle' });
		// the reel frame answers the start of a win (FrameFx)
		eventEmitter.broadcast({ type: 'frameFx', kind: 'win' });
		spinWin += _.sumBy(ways, (win) => win.win);
		if (stateGame.gameType === 'basegame') {
			eventEmitter.broadcast({ type: 'winCounterShow' });
			eventEmitter.broadcast({ type: 'winCounterUpdate', amount: spinWin });
		}
		// the multiplier reel's value is in these wins (the SDK's globalMult): each amount reads "0.10 x4"
		// until the multiplier is taken in
		const multiplied = stateGame.features.multiplier && ways.some((win) => win.meta.globalMult > 1);
		const groups = ways.map((win) => ({
			cells: win.positions,
			label: {
				...wayFirstCell(win.positions),
				amount: win.win,
				mult: multiplied && win.meta.globalMult > 1 ? win.meta.globalMult : undefined,
			},
		}));
		// ONE WAY AFTER ANOTHER, as the reference shows its lines (Evtim, 2026-12-01: "in case of multiple ways
		// wins I want them presented 1 by 1"): the board dims, then each way in turn gets its win frames reel by
		// reel, its own symbols start acting with them and its amount is written on. A cell two ways share (a
		// Wild) comes with the first of them. A long list of ways keeps to about WAYS_MAX_MS in all.
		const gap = Math.min(WAY_GAP_MS, WAYS_MAX_MS / Math.max(1, groups.length - 1));
		const shown = new Set<string>();
		const actings: Promise<void>[] = [];
		for (const [index, group] of groups.entries()) {
			if (index) await waitForTimeout(gap / stateBetDerived.timeScale());
			const fresh = group.cells.filter((cell) => !shown.has(getCellKey(cell)) && !!shown.add(getCellKey(cell)));
			if (fresh.length) actings.push(animateSymbols({ positions: fresh }));
			void eventEmitter.broadcastAsync({ type: 'winMarksShow', groups: [group], from: index });
		}
		// the last amount has been written on before anything else happens to the amounts
		await waitForTimeout(WAY_SETTLE_MS / stateBetDerived.timeScale());
		const acting = Promise.all(actings);
		if (multiplied) {
			// a copy of the reel's value flies onto EVERY amount it multiplies (Evtim, 2026-12-01: "the
			// multiplier flying towards the wins should fly towards every win amount"), one after another;
			// each amount takes it in as its copy arrives
			await Promise.all(
				groups.map(async ({ label }, index) => {
					if (!label.mult) return;
					await waitForTimeout((index * 160) / stateBetDerived.timeScale());
					// two ways that start on one cell: the second amount stands under the first (WinMarks)
					const stack = groups.slice(0, index).filter((other) => other.label.reel === label.reel && other.label.row === label.row).length;
					const at = cellCentre(label);
					await eventEmitter.broadcastAsync({ type: 'multiplierReelApply', to: { x: at.x, y: at.y + stack * WIN_LABEL_STACK } });
					await eventEmitter.broadcastAsync({ type: 'winMarksMultiply', index });
				}),
			);
		}
		// the amounts stay up at least this long, however short the symbols' own animations are
		await Promise.all([acting, waitForTimeout(WIN_HOLD_MS / stateBetDerived.timeScale())]);
		// the ways leave one by one too (WinMarks)
		await eventEmitter.broadcastAsync({ type: 'winMarksHide' });
	},
	// MEASURED (the first real response, 2026-12-01): the pot symbols in view go into their
	// bags. On a spin that TRIGGERS, the pots that opened are kept for the freeSpinTrigger
	// that is expected to follow (no triggering round has been seen yet).
	potTrigger: async (bookEvent: BookEventOfType<'potTrigger'>) => {
		const pots = (bookEvent.pots ?? []).flatMap((entry) => {
			const pot = potSymbol(entry.potType);
			if (!pot) console.warn('potTrigger: unknown potType', entry);
			return pot ? [{ reel: entry.reel, row: entry.row, pot }] : [];
		});
		// (only in the base game: in free spins the bags are not on screen, so nothing can fly to them)
		if (pots.length && stateGame.gameType !== 'freegame') {
			await Promise.all([animateSymbols({ positions: pots }), eventEmitter.broadcastAsync({ type: 'potFly', pots })]);
		}
		triggeredFeatures = bookEvent.triggered ? potFeatures(bookEvent) : undefined;
		// MEASURED: openPots = [{ reel, row, potType }] of the pots that opened
		const opened = (bookEvent.openPots ?? []).filter(
			(entry): entry is Position => typeof entry === 'object' && !!entry && 'reel' in entry && 'row' in entry,
		);
		triggeredPots = bookEvent.triggered ? (opened.length ? opened : pots).map(({ reel, row }) => ({ reel, row })) : [];
	},
	// MADE UP (the mock rounds only). Pot symbols in view go into their bags.
	potLand: async (bookEvent: BookEventOfType<'potLand'>) => {
		await Promise.all([
			animateSymbols({ positions: bookEvent.pots }),
			eventEmitter.broadcastAsync({ type: 'potFly', pots: bookEvent.pots }),
		]);
	},
	// MEASURED (2026-12-01). Every Collect takes every Coin's value; what that pays lands on
	// the counter line. BoardFx counts the coins up in x bet, the book sends book units.
	// MEASURED (pot 3): the bar's stop for the spin just revealed. The reveal has already played it
	// (it is looked up ahead there, so the bar turns and stops WITH the reels): nothing is left to do.
	multiplierBar: async () => {},
	collectCoins: async (bookEvent: BookEventOfType<'collectCoins'>) => {
		// MEASURED (pot 2): with the roaming Collector the event comes on every free spin, also with no Coin
		// in view (coins [], totalWin 0): there is nothing to collect then
		if (!bookEvent.coins?.length || !bookEvent.collectors?.length) return;
		// a value is taken only once it is up: the last Coin to land may still be taking its crown off
		await stateGameDerived.coinsRevealed();
		const coins = bookEvent.coins.map((coin) => ({ reel: coin.reel, row: coin.row, value: coin.prize / BOOK_UNITS_PER_BET }));
		// a Collect that stands on the board acts with its coins (the free spins' roaming one is drawn by Collector)
		const standing = bookEvent.collectors.filter((collector) => !collector.roaming).map(({ reel, row }) => ({ reel, row }));
		// the Coins and the Collect are framed while the values fly (their landings shake the board: BoardFx)
		eventEmitter.broadcast({ type: 'winMarksShow', groups: [{ cells: [...coins, ...standing] }], shake: false });
		eventEmitter.broadcast({ type: 'frameFx', kind: 'collect' });
		await Promise.all([
			animateSymbols({ positions: [...coins, ...standing] }),
			eventEmitter.broadcastAsync({
				type: 'coinCollect',
				// MEASURED: each collector carries its own `amount` (coinSum x multiplier, book units); totalWin is their sum.
				// Each Collect shows, multiplies and pays its own (Evtim, 2026-12-02)
				collectors: bookEvent.collectors.map(({ reel, row, amount }) => ({ reel, row, amount: amount ?? bookEvent.totalWin / bookEvent.collectors.length })),
				coins,
				// pot 3: the bar's value is in what the collect pays (MEASURED: multiplier 5, coinSum 200, totalWin 1000)
				multiplier: stateGame.features.multiplier ? bookEvent.multiplier : 1,
				to: counterTarget(),
				// a Collect's amount has landed on the counter line: the line takes it at once and its figure punches up
				// (Evtim, 2026-12-02: "the amount of the counter should have some scale up animation to show it was bumped up")
				onland: (amount) => {
					spinWin += amount;
					if (stateGame.gameType === 'basegame') {
						eventEmitter.broadcast({ type: 'winCounterShow' });
						eventEmitter.broadcast({ type: 'winCounterUpdate', amount: spinWin });
					}
					eventEmitter.broadcast({ type: 'counterBump', amount });
				},
			}),
		]);
		await eventEmitter.broadcastAsync({ type: 'winMarksHide' });
	},
	setTotalWin: async (bookEvent: BookEventOfType<'setTotalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
	},
	freeSpinTrigger: async (bookEvent: BookEventOfType<'freeSpinTrigger'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_scatter_win' });
		eventEmitter.broadcast({ type: 'sceneShake', preset: 'featureTrigger' });
		// which pots opened (triggerFeatures: the measured flags, else `features`, else the potTrigger)
		const features = triggerFeatures(bookEvent);
		const positions = bookEvent.positions ?? triggeredPots;
		triggeredFeatures = undefined;
		triggeredPots = [];
		// the bags of the pots that opened play their win; the pot symbols act with them
		const opened = BAG_KEYS.filter((bag) => features?.some((key) => POTS[FEATURE_POT[key]].bag === bag));
		await Promise.all([
			animateSymbols({ positions }),
			...opened.map((bag) => eventEmitter.broadcastAsync({ type: 'bagWin', bag })),
		]);
		await enterFreeSpins({ totalFs: bookEvent.totalFs, features });
	},
	updateFreeSpin: async (bookEvent: BookEventOfType<'updateFreeSpin'>) => {
		freeSpinsTotal = bookEvent.total;
		// one tick per spin played (the 0 / total that opens the round is silent)
		if (bookEvent.amount > 0) eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_fs_counter' });
		eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
		// the book sends this BEFORE each spin's reveal with the spins already played
		// (0 ... total - 1): the counter shows the spin in play, 1 / 10 to 10 / 10
		eventEmitter.broadcast({
			type: 'freeSpinCounterUpdate',
			current: bookEvent.amount + 1,
			total: bookEvent.total,
		});
	},
	freeSpinRetrigger: async (bookEvent: BookEventOfType<'freeSpinRetrigger'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_fs_retrigger' });
		await animateSymbols({ positions: bookEvent.positions });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_fs_counter' });
		eventEmitter.broadcast({ type: 'freeSpinCounterUpdate', total: bookEvent.totalFs, pop: true });
	},
	freeSpinEnd: async (bookEvent: BookEventOfType<'freeSpinEnd'>) => {
		const winLevelData = winLevelMap[bookEvent.winLevel as WinLevel];

		// the bar fades out as the outro builds, not before it
		eventEmitter.broadcast({ type: 'uiHide' });
		// the outro plays over the free-spins scene; gameType flips to base only once
		// the curtains are closed, so the dressing swap is never seen
		eventEmitter.broadcast({ type: 'freeSpinOutroShow' });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_fs_outro' });
		const countSounds = outroCountSounds(winLevelData);
		await eventEmitter.broadcastAsync({
			type: 'freeSpinOutroCountUp',
			amount: bookEvent.amount,
			winLevelData,
			spins: freeSpinsTotal,
			oncountstart: countSounds.start,
			oncountend: countSounds.end,
		});
		eventEmitter.broadcast({ type: 'freeSpinOutroHide' });
		eventEmitter.broadcast({ type: 'freeSpinCounterHide' });
		await eventEmitter.broadcastAsync({ type: 'transitionClose' });
		stateGame.gameType = 'basegame';
		endFeatures();
		winLevelSoundsStop();
		await eventEmitter.broadcastAsync({ type: 'transitionOpen' });
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
	},
	setWin: async (bookEvent: BookEventOfType<'setWin'>) => {
		const winLevelData = winLevelMap[bookEvent.winLevel as WinLevel];
		// The win box is for big wins only: the WIN line already holds every other win,
		// and those end in silence (Evtim, 2026-11-18: no jingle after the round, in any
		// game; the wins were heard as they paid).
		if (winLevelData?.type !== 'big') return;

		eventEmitter.broadcast({ type: 'winShow' });
		winLevelSoundsPlay({ winLevelData });
		await eventEmitter.broadcastAsync({
			type: 'winUpdate',
			amount: bookEvent.amount,
			winLevelData,
			oncountend: () => {
				if (!winLevelData?.presentDuration) return;
				countEndSounds({ bed: winLevelData.sound?.bgm, music: gameMusic });
			},
		});
		winLevelSoundsStop();
		eventEmitter.broadcast({ type: 'winHide' });
	},
	// the WIN line stays up with the round's win until the next spin
	finalWin: async () => {},
	// customised
	createBonusSnapshot: async (bookEvent: BookEventOfType<'createBonusSnapshot'>) => {
		const { bookEvents } = bookEvent;

		function findLastBookEvent<T>(type: T) {
			return _.findLast(bookEvents, (bookEvent) => bookEvent.type === type) as
				| BookEventOfType<T>
				| undefined;
		}

		const entry = findLastBookEvent('freeSpinTrigger' as const);
		const lastUpdateFreeSpinEvent = findLastBookEvent('updateFreeSpin' as const);
		const lastSetTotalWinEvent = findLastBookEvent('setTotalWin' as const);
		const lastReveal = findLastBookEvent('reveal' as const);

		if (lastSetTotalWinEvent) playBookEvent(lastSetTotalWinEvent, { bookEvents });
		if (!entry) {
			if (lastReveal) eventEmitter.broadcast({ type: 'boardSettle', board: lastReveal.board });
			return;
		}
		// the features as they stood, then the board in their shape
		stageProgress.bags.set(0, { duration: 0 });
		const lastBar = findLastBookEvent('multiplierBar' as const);
		await startFeatures(triggerFeatures(entry), {
			instant: true,
			collector: roamingCell(lastReveal?.gameType === 'freegame' ? lastReveal.board : undefined),
			multiplier: lastBar?.multiplier,
		});
		if (lastReveal) eventEmitter.broadcast({ type: 'boardSettle', board: lastReveal.board });

		// Reloaded inside the free spins: straight back into the spin that was
		// interrupted. No base game, curtains or intro: the scene is dressed at once
		// (Game.svelte already switched gameType behind the intro's exit), the counter,
		// total win and music are restored, and the next event is that spin's reveal
		// (the client records each bonus reveal as the cursor).
		stateGame.gameType = 'freegame';
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_bs_freespin' });
		eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
		if (lastUpdateFreeSpinEvent) playBookEvent(lastUpdateFreeSpinEvent, { bookEvents });
		else eventEmitter.broadcast({ type: 'freeSpinCounterUpdate', current: 1, total: entry.totalFs });
	},
};
