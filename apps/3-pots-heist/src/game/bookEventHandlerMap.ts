import _ from 'lodash';

import { recordBookEvent, checkIsMultipleRevealEvents, type BookEventHandlerMap } from 'utils-book';
import { stateBet, stateBetDerived, stateUi } from 'state-shared';
import { waitForTimeout } from 'utils-shared/wait';
import { COLLECT_ANTICIPATION_X, FS_INTRO_MUSIC, FS_INTRO_MUSIC_LEVEL, MIN_SPIN_MS, NOTE_SPRAY_X, POTS_WAIT, WAYS_FLY_TO_TOTAL, WAY_HITS, WAY_HIT_GAP_MIN_MS, WAY_HIT_GAP_MS, WAY_RATES, WIN_LABEL_STACK, ladderRate } from './constants';

import { eventEmitter } from './eventEmitter';
import { playBookEvent, cellCentre, coinValue, getCellKey, isRoaming, BOOK_UNITS_PER_BET } from './utils';
import { winLevelMap, type WinLevel, type WinLevelData } from './winLevelMap';
import { stateGame, stateGameDerived, stageProgress, sceneBlur, counterAmountOffset, withoutRoaming, NO_FEATURES } from './stateGame.svelte';
import type { BookEvent, BookEventOfType, BookEventContext } from './typesBookEvent';
import { BAG_KEYS, FEATURE_KEYS, FEATURE_POT, POTS, type BagKey, type FeatureKey, type Position, type PotSymbol, type RawSymbol } from './types';
import { SOUNDS_OFF_FOR_NOW, type MusicName } from './sound';

/**
 * How the book's events are played: the reels spin and land, pot symbols fill their
 * bags, Collects take the Coins, ways wins act, the totals are kept, free spins open
 * with the features of the pots that opened and close again. The events marked MADE UP
 * in typesBookEvent.ts are the front end's own until there is math.
 * Every sound and piece of music is the game's own set (sfx_ph_ / bgm_ph_, src/game/sound.ts).
 */

const winLevelSoundsPlay = ({ winLevelData }: { winLevelData: WinLevelData }) => {
	if (winLevelData?.alias === 'max') eventEmitter.broadcastAsync({ type: 'uiHide' });
	if (winLevelData?.sound?.sfx) {
		eventEmitter.broadcast({ type: 'soundOnce', name: winLevelData.sound.sfx });
	}
	if (winLevelData?.sound?.bgm) {
		eventEmitter.broadcast({ type: 'soundMusic', name: winLevelData.sound.bgm });
	}
	// a big count-up runs over the count loop; Win / FreeSpinOutro stop it with the end hit
	// (the free spins total always counts over it: outroCountSounds)
	if (winLevelData?.type === 'big') {
		eventEmitter.broadcast({ type: 'soundLoop', name: 'sfx_ph_count_loop' });
	}
};

// bumped when a presentation's sounds are switched off (winLevelSoundsStop), so a
// late count-end resume (countEndSounds) never fades in music that is already on
let winSoundsRun = 0;
const winLevelSoundsStop = () => {
	winSoundsRun += 1;
	// the count loop normally stops with its end hit; this catches an aborted count-up
	eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_ph_count_loop' });
	if (stateGame.gameType === 'freegame') {
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_ph_freespin' });
	} else {
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_ph_main' });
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
	eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_ph_count_loop' });
	eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_count_end' });
	// (a bed that is switched off never took the music's place: nothing to fade out, nothing to bring back)
	if (!bed || SOUNDS_OFF_FOR_NOW.has(bed)) return;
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
	stateGame.gameType === 'freegame' ? 'bgm_ph_freespin' : 'bgm_ph_main';

/**
 * The free spins OUTRO has its own music (Evtim, 2026-12-08: his "free spins outro music", bgm_ph_totalwin): it
 * starts as the outro arrives (freeSpinEnd) and plays until the outro has been pressed away and the veil is shut,
 * whatever the total is (a big total used to count over its win level's bed, and the free spins music came back
 * under the waiting outro). The count's own sounds run with the count itself, which starts as the amount pops in
 * (FreeSpinOutro calls `start` and `end`): the tick-up loop, and the win end as the figure lands.
 */
const OUTRO_MUSIC: MusicName = 'bgm_ph_totalwin';
const outroCountSounds = (winLevelData: WinLevelData) => {
	const counts = !!winLevelData?.presentDuration;
	return {
		start: () => {
			if (counts) eventEmitter.broadcast({ type: 'soundLoop', name: 'sfx_ph_count_loop' });
		},
		end: () => {
			if (!counts) return;
			eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_ph_count_loop' });
			eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_count_end' });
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
const potFeatures = (bookEvent: BookEventOfType<'potTrigger'>, warn = true): FeatureKey[] => {
	const named = [...(bookEvent.openPots ?? []), ...(bookEvent.features ?? [])];
	const source = named.length ? named : (bookEvent.potTypes ?? []);
	const pots = source.map((value) => {
		const pot = potSymbol(typeof value === 'object' && value ? ((value as { potType?: unknown; type?: unknown }).potType ?? (value as { type?: unknown }).type) : value);
		if (!pot && warn) console.warn('potTrigger: cannot tell which pot this is', value, bookEvent);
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
const triggerFeatures = (
	bookEvent: BookEventOfType<'freeSpinTrigger'>,
	fromPotTrigger = triggeredFeatures,
	warn = true,
): FeatureKey[] | undefined => {
	const flags = { expand: bookEvent.expand, collector: bookEvent.roamingCollector, multiplier: bookEvent.multiplierBar };
	const fromFlags = Object.values(flags).some((flag) => typeof flag === 'boolean')
		? FEATURE_KEYS.filter((key) => flags[key] === true)
		: undefined;
	const fromList = bookEvent.features?.length
		? FEATURE_KEYS.filter((key) => bookEvent.features!.some((value) => potSymbol(value) === FEATURE_POT[key]))
		: undefined;
	if (warn) {
		for (const value of bookEvent.features ?? []) {
			if (!potSymbol(value)) console.warn('freeSpinTrigger: cannot tell which pot this is', value, bookEvent);
		}
		if (fromFlags && fromList && !_.isEqual(fromFlags, fromList)) {
			console.warn('freeSpinTrigger: its flags and its features disagree; the flags are used', bookEvent);
		}
	}
	return fromFlags ?? fromList ?? fromPotTrigger;
};

/**
 * What a round does to the bags' counts (stateGame.bagItems), read off its whole book before it plays, so the
 * progress kept across page loads (bagProgress.ts) can be saved as the round starts: each pot symbol that flies
 * in the base game adds one to its bag (potTrigger -> Bags bagTake), and the bags whose free spins the round
 * triggers start again from empty at its end (endFeatures). Only those bags: a bag that did not open keeps its
 * count (Evtim, 2026-12-07: "only the triggered bags are reset"). A BOUGHT round does neither ("Buy features dont
 * interfere with the progress on the bags"). The same rules the presentation follows.
 */
export const bagItemsAfter = (bookEvents: BookEvent[], start: Record<BagKey, number>, bought: boolean) => {
	const items = { ...start };
	// (the server also marks a bought trigger itself: freeSpinTrigger.bought, false in every natural one seen)
	if (bought || bookEvents.some((bookEvent) => bookEvent.type === 'freeSpinTrigger' && bookEvent.bought === true)) return items;
	let gameType = stateGame.gameType;
	let fromPotTrigger: FeatureKey[] | undefined;
	const opened = new Set<BagKey>();
	const take = (pot: PotSymbol | undefined) => {
		if (pot && gameType !== 'freegame') items[POTS[pot].bag] += 1;
	};
	for (const bookEvent of bookEvents) {
		if (bookEvent.type === 'reveal') gameType = bookEvent.gameType;
		else if (bookEvent.type === 'potLand') bookEvent.pots.forEach(({ pot }) => take(pot));
		else if (bookEvent.type === 'potTrigger') {
			(bookEvent.pots ?? []).forEach((entry) => take(potSymbol(entry.potType)));
			fromPotTrigger = bookEvent.triggered ? potFeatures(bookEvent, false) : undefined;
		} else if (bookEvent.type === 'freeSpinTrigger') {
			for (const key of triggerFeatures(bookEvent, fromPotTrigger, false) ?? []) opened.add(POTS[FEATURE_POT[key]].bag);
		}
	}
	for (const bag of opened) items[bag] = 0;
	return items;
};

/**
 * Does this spin end in a BIG WIN (the title presentation)? The setWin that follows the event, before the next
 * reveal, carries the level.
 */
const bigWinFollows = (bookEvent: { index?: number }, bookEvents: BookEvent[]) => {
	const from = bookEvents.findIndex((other) => other === bookEvent || (bookEvent.index !== undefined && other.index === bookEvent.index));
	for (const next of bookEvents.slice(from + 1)) {
		if (next.type === 'reveal') return false;
		if (next.type === 'setWin') return winLevelMap[next.winLevel as WinLevel]?.type === 'big';
	}
	return false;
};

/**
 * Where what each way pays is shown: one cell of the way per amount, so that no two amounts lie on each other
 * (Evtim, 2026-12-03, with nine amounts piled up on reel 1: "the ways winboxes are overlapping one another ...
 * maybe in case of more than 4 ways wins we can display the ways winbox on different reel").
 * A way's amount goes on its first reel's winning cell, as the reference lines game puts a line's amount on its
 * first symbol: on a cell that is the way's alone before one it shares with other ways (a Wild), then the middle
 * one. UNLESS another amount is in its way: an amount is about one and a quarter cells wide and well under a
 * cell high, so two clash on the same cell and on neighbouring reels of one row, never on neighbouring rows.
 * Then it moves along its own way, reel by reel to the right, to the first of its cells that is clear.
 * The ways with the fewest cells choose first (ten ways through three Wilds: the short ways have nowhere else
 * to go, the long ones do). Only when no cell of a way is clear does it take the one with the fewest amounts
 * round it, and stands that many steps lower (`stack`, WIN_LABEL_STACK each: WinMarks).
 * Returned in the ways' own order.
 */
const wayLabelCells = (ways: Position[][]): (Position & { stack: number })[] => {
	const shared = _.countBy(ways.flatMap((positions) => _.uniq(positions.map(getCellKey))));
	const placed: (Position & { stack: number })[] = [];
	const clashes = (cell: Position) => placed.filter((other) => other && other.row === cell.row && Math.abs(other.reel - cell.reel) <= 1).length;
	// (sortBy is stable: ways of one length keep the order they are shown in)
	for (const way of _.sortBy(_.range(ways.length), (index) => _.uniqBy(ways[index], getCellKey).length)) {
		const positions = ways[way];
		// its cells in the order they are tried: reel by reel from the left; on a reel its own cells first, then the middle one
		const candidates = _.sortBy(_.uniq(positions.map((position) => position.reel))).flatMap((reel) => {
			const rows = _.sortBy(_.uniq(positions.filter((position) => position.reel === reel).map((position) => position.row)));
			const middle = rows[Math.floor((rows.length - 1) / 2)];
			return _.sortBy(rows, [(row) => shared[getCellKey({ reel, row })], (row) => Math.abs(row - middle)]).map((row) => ({ reel, row }));
		});
		const cell = candidates.find((candidate) => !clashes(candidate)) ?? _.minBy(candidates, clashes)!;
		placed[way] = { ...cell, stack: clashes(cell) };
	}
	return placed;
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
	const at = free ? stateGameDerived.totalWinAt() : stateGameDerived.winAt();
	return { x: at.x + counterAmountOffset[free ? 'total' : 'win'], y: at.y };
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
	// the bags that opened start again from empty, unless the round was bought: a buy leaves the bags as they were
	// (Evtim, 2026-12-07: "A bag progress is reset only if free spins from base or antes is trigged and only the
	// triggered bags are reset"; bagItemsAfter follows the same rule)
	for (const key of FEATURE_KEYS) {
		if (stateGame.features[key] && !stateGame.roundBought) eventEmitter.broadcast({ type: 'bagLevelSet', bag: POTS[FEATURE_POT[key]].bag, level: 1 });
	}
	stateGame.features = { ...NO_FEATURES };
	stageProgress.bags.set(1, { duration: 0 });
};

// The way into free spins: the curtains close over the base game, the scene dresses
// for free spins behind them, they part on the intro; the features arrive after it.
const INTRO_MUSIC_FADE_MS = 450;      // the base music leaving as the veil closes
const INTRO_MUSIC_IN_MS = 600;        // the free spins music arriving under the intro, at its low level
const INTRO_MUSIC_RISE_MS = 900;      // ... and rising to full as the intro is pressed away
const enterFreeSpins = async ({ totalFs, features }: { totalFs: number; features?: FeatureKey[] }) => {
	await eventEmitter.broadcastAsync({ type: 'uiHide' });
	// the base music fades out as the veil closes and is stopped behind it, so it starts fresh after the round
	// (a faded track would come back at its faded volume)
	eventEmitter.broadcast({ type: 'soundFade', name: 'bgm_ph_main', from: 1, to: 0, duration: INTRO_MUSIC_FADE_MS });
	await eventEmitter.broadcastAsync({ type: 'transitionClose' });
	eventEmitter.broadcast({ type: 'soundStop', name: 'bgm_ph_main' });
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
	// the music under the intro (FS_INTRO_MUSIC): the free spins music, quiet or at full level, or none
	if (FS_INTRO_MUSIC !== 'none') eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_ph_freespin' });
	if (FS_INTRO_MUSIC === 'quiet') {
		// (the fade is sent in the same tick as the play, so the music is never heard at full level first)
		eventEmitter.broadcast({ type: 'soundFade', name: 'bgm_ph_freespin', from: 0, to: FS_INTRO_MUSIC_LEVEL, duration: INTRO_MUSIC_IN_MS });
	}
	void eventEmitter.broadcastAsync({ type: 'transitionOpen' });
	// resolves once the intro has played out and the player pressed through it
	await eventEmitter.broadcastAsync({ type: 'freeSpinIntroUpdate', totalFreeSpins: totalFs, features: features ?? [] });
	eventEmitter.broadcast({ type: 'freeSpinIntroHide' });
	// as the intro is pressed away the free spins music rises to full, or starts
	if (FS_INTRO_MUSIC === 'quiet') {
		eventEmitter.broadcast({ type: 'soundFade', name: 'bgm_ph_freespin', from: FS_INTRO_MUSIC_LEVEL, to: 1, duration: INTRO_MUSIC_RISE_MS });
	} else if (FS_INTRO_MUSIC === 'none') {
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_ph_freespin' });
	}
	// the scene comes into focus as the intro leaves, and the features arrive on it
	void sceneBlur.set(0, { duration: 520 });
	await startFeatures(features);
	eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
	// the first spin is next (the counter shows the spin in play, see updateFreeSpin)
	eventEmitter.broadcast({ type: 'freeSpinCounterUpdate', current: 1, total: totalFs, left: totalFs });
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
				// the pot symbols this spin lands wait in their `pending` loop until potTrigger sends them to their
				// bags (ReelSymbol); in free spins nothing flies, so nothing waits. Set once the reels are turning,
				// so a pot symbol left from the last spin does not start waiting before it spins away
				stateGame.potsPending = POTS_WAIT && bookEvent.gameType === 'basegame';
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
	winInfo: async (bookEvent: BookEventOfType<'winInfo'>, { bookEvents }: BookEventContext) => {
		// MEASURED: the collect's payout is in here again, as a win of the Collect symbol with
		// meta.collect. collectCoins has shown and counted it already: only the ways wins are left.
		const ways = bookEvent.wins.filter((win) => !win.meta?.collect);
		if (!ways.length) return;
		// the reel frame answers the start of a win (FrameFx)
		eventEmitter.broadcast({ type: 'frameFx', kind: 'win' });
		const waysWin = _.sumBy(ways, (win) => win.win);
		// what the WIN line holds before these ways (a collect of this spin, or nothing)
		let onCounter = spinWin;
		spinWin += waysWin;
		// a good win that gets no title: banknotes are thrown up from under the reels as the winners act
		// (Evtim, 2026-12-03; a big win has its own show: the setWin that follows this spin tells)
		if (NOTE_SPRAY_X > 0 && waysWin >= NOTE_SPRAY_X * BOOK_UNITS_PER_BET && !bigWinFollows(bookEvent, bookEvents)) {
			eventEmitter.broadcast({ type: 'noteSpray', strength: waysWin / (NOTE_SPRAY_X * BOOK_UNITS_PER_BET * 2) + 0.5 });
		}
		// The ways' amounts FLY to the WIN line once the winners have acted, and it grows as each lands (below): it
		// comes up with the first that lands, never as "WIN 0.00" (a collect of this spin has it up already).
		// With the flights off it shows the spin's win at once
		if (stateGame.gameType === 'basegame' && !WAYS_FLY_TO_TOTAL) {
			eventEmitter.broadcast({ type: 'winCounterShow' });
			eventEmitter.broadcast({ type: 'winCounterUpdate', amount: spinWin });
		}
		// the multiplier reel's value is in these wins (the SDK's globalMult): each amount reads "0.10 x4"
		// until the multiplier is taken in
		const multiplied = stateGame.features.multiplier && ways.some((win) => win.meta.globalMult > 1);
		const labelCells = wayLabelCells(ways.map((win) => win.positions));
		const groups = ways.map((win, way) => ({
			cells: win.positions,
			label: {
				...labelCells[way],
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
		const hitGap = Math.max(WAY_HIT_GAP_MIN_MS, WAY_HIT_GAP_MS / stateBetDerived.timeScale());
		let hitsPlayed = 0;
		for (const [index, group] of groups.entries()) {
			if (index) await waitForTimeout(gap / stateBetDerived.timeScale());
			// each way is heard as it lights up: separate hits, each a step higher than the one before over the whole win.
			// The last way gets all WAY_HITS, a way before it as many as fit until the next one lights up (constants.ts)
			const fit = Math.floor(gap / stateBetDerived.timeScale() / hitGap);
			const hits = index === groups.length - 1 ? WAY_HITS : Math.max(1, Math.min(WAY_HITS, fit));
			const rates = _.range(hits).map(() => ladderRate(WAY_RATES, hitsPlayed++));
			// one after the other, each waiting for the one before: a busy frame may delay a hit, never fold two into one
			void (async () => {
				for (const [hit, rate] of rates.entries()) {
					if (hit) await waitForTimeout(hitGap);
					eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_win_way', forcePlay: true, rate });
				}
			})();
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
					// (an amount with no clear cell stands lower: wayLabelCells)
					const at = cellCentre(label);
					await eventEmitter.broadcastAsync({ type: 'multiplierReelApply', to: { x: at.x, y: at.y + label.stack * WIN_LABEL_STACK } });
					await eventEmitter.broadcastAsync({ type: 'winMarksMultiply', index });
				}),
			);
		}
		// the amounts stay up at least this long, however short the symbols' own animations are
		await Promise.all([acting, waitForTimeout(WIN_HOLD_MS / stateBetDerived.timeScale())]);
		// each way's amount flies to the counter under the frame, which takes it as it lands: TOTAL WIN in free
		// spins (the book's own total follows with setTotalWin and agrees with it), WIN in the base game (Evtim,
		// 2026-12-03: "way wins in base game should be flying towards the win below the reels")
		if (WAYS_FLY_TO_TOTAL) {
			const base = stateGame.gameType === 'basegame';
			await eventEmitter.broadcastAsync({
				type: 'winMarksFly',
				to: counterTarget(),
				onland: (amount) => {
					if (base) {
						onCounter += amount;
						eventEmitter.broadcast({ type: 'winCounterShow' });
						eventEmitter.broadcast({ type: 'winCounterUpdate', amount: onCounter });
					}
					eventEmitter.broadcast({ type: 'counterBump', amount });
				},
			});
			// (whatever did not fly, the line still ends on the spin's win)
			if (base && onCounter !== spinWin) {
				eventEmitter.broadcast({ type: 'winCounterShow' });
				eventEmitter.broadcast({ type: 'winCounterUpdate', amount: spinWin });
			}
		}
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
		// the wait is over (ReelSymbol): they grab and fly, or there is nothing to wait for
		stateGame.potsPending = false;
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
		stateGame.potsPending = false;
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
		// MEASURED: `bought` (false on every natural trigger seen): a bought round leaves the bags' progress alone
		if (bookEvent.bought === true) stateGame.roundBought = true;
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_trigger' });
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
		eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
		// the book sends this BEFORE each spin's reveal with the spins already played
		// (0 ... total - 1): the counter shows the spin in play, 1 / 10 to 10 / 10
		eventEmitter.broadcast({
			type: 'freeSpinCounterUpdate',
			current: bookEvent.amount + 1,
			total: bookEvent.total,
			// the spins still to come once this one is under way (the count inside Spin): total - 1 down to 0
			left: bookEvent.total - bookEvent.amount - 1,
		});
	},
	freeSpinRetrigger: async (bookEvent: BookEventOfType<'freeSpinRetrigger'>) => {
		await animateSymbols({ positions: bookEvent.positions });
		eventEmitter.broadcast({ type: 'freeSpinCounterUpdate', total: bookEvent.totalFs, pop: true });
	},
	freeSpinEnd: async (bookEvent: BookEventOfType<'freeSpinEnd'>) => {
		const winLevelData = winLevelMap[bookEvent.winLevel as WinLevel];

		// the bar fades out as the outro builds, not before it
		eventEmitter.broadcast({ type: 'uiHide' });
		// the outro plays over the free-spins scene; gameType flips to base only once
		// the curtains are closed, so the dressing swap is never seen
		eventEmitter.broadcast({ type: 'freeSpinOutroShow' });
		eventEmitter.broadcast({ type: 'soundMusic', name: OUTRO_MUSIC });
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
		// the outro music ends behind the veil (stopped, so the next outro starts it from its top); then the base music
		eventEmitter.broadcast({ type: 'soundStop', name: OUTRO_MUSIC });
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
	finalWin: async () => {
		// (a round whose pot symbols were never sent off must not leave them waiting)
		stateGame.potsPending = false;
	},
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
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_ph_freespin' });
		eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
		if (lastUpdateFreeSpinEvent) playBookEvent(lastUpdateFreeSpinEvent, { bookEvents });
		else eventEmitter.broadcast({ type: 'freeSpinCounterUpdate', current: 1, total: entry.totalFs, left: entry.totalFs });
	},
};
