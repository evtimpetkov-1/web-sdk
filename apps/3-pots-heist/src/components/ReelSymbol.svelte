<script lang="ts">
	import Symbol from './Symbol.svelte';
	import SymbolWrap from './SymbolWrap.svelte';
	import { getCellKey, getSymbolInfo, getSymbolX, getSymbolZIndex, isPotSymbol } from '../game/utils';
	import { stateGame, reelTurning, coinsTaken, stageProgress, winFramed } from '../game/stateGame.svelte';
	import type { ReelSymbol } from '../game/stateGame.svelte';
	import { eventEmitter } from '../game/eventEmitter';

	type Props = {
		reelIndex: number;
		reelSymbol: ReelSymbol;
	};

	const props: Props = $props();

	/**
	 * While its reel is moving, a symbol is a SPINNING one whatever its own state says: the
	 * strip a reel builds for its last run (landing symbols + filler) is made of new symbols
	 * that the shared reel leaves 'static'. Shown as such they would be sharp among blurred
	 * ones, and every thief among them would mount an idle rig only to fly past.
	 */
	const spinState = $derived(
		props.reelSymbol.symbolState === 'static' && stateGame.board[props.reelIndex]?.reelState.motion === 'spinning'
			? 'spin'
			: props.reelSymbol.symbolState,
	);
	/**
	 * A pot symbol WAITS for its fly (Evtim, 2026-12-03: "pending/idle animations of the three pots symbols to be
	 * played on idle while any eventual win ways are being played first"): from the end of its landing until
	 * potTrigger makes it grab (`win`), while the spin's collect, ways wins and big win are shown, it plays its
	 * rig's `pending` loop, drawn over the win shade (onTop below) so it is seen to be waiting. Only in view, on a
	 * reel at rest, in the base game (stateGame.potsPending: in free spins no pot flies).
	 */
	const potWaits = $derived(
		stateGame.potsPending &&
			isPotSymbol(props.reelSymbol.rawSymbol) &&
			props.reelSymbol.symbolIndex >= 1 &&
			props.reelSymbol.symbolIndex <= stateGame.rows &&
			!reelTurning[props.reelIndex],
	);
	const state = $derived(potWaits && spinState === 'static' ? 'pending' : spinState);
	// a pot symbol on the last reel is still in its landing (0.55 s) when a win's shade comes on: its landing ends
	// there, or it would go dark under the shade for a moment and then light up again as it starts to wait
	$effect(() => {
		if (potWaits && stateGame.winShade && props.reelSymbol.symbolState === 'land') props.reelSymbol.symbolState = 'static';
	});
	const symbolInfo = $derived(getSymbolInfo({ rawSymbol: props.reelSymbol.rawSymbol, state }));
	// a turning reel's symbols sort under the frame's grid lines (FrameGrid), resting ones over them
	const zIndex = $derived(getSymbolZIndex({ rawSymbol: props.reelSymbol.rawSymbol, moving: reelTurning[props.reelIndex] }));
	// a Coin whose value has flown to a Collect shows its empty face (BoardFx)
	const valueTaken = $derived(!!coinsTaken[getCellKey({ reel: props.reelIndex, row: props.reelSymbol.symbolIndex })]);

	/**
	 * Drawn in the unmasked layer over the frame? A winner always. A symbol at rest when it rests on a rig
	 * (its idle), stands in the reel window (not one of the two padding cells), its reel is fully at rest
	 * (reelTurning: from the press until the bounce is over, so nothing slides out over the steel) and no
	 * win is marked (stateGame.winShade: what does not win rests UNDER the shade then, behind the mask).
	 */
	const inWindow = $derived(props.reelSymbol.symbolIndex >= 1 && props.reelSymbol.symbolIndex <= stateGame.rows);
	// while the frame is growing by its two rows the new rows are still above its rising top: nothing rests over
	// the steel then, everything stays behind the mask that follows the frame (Evtim, 2026-12-02, with a still
	// of two heads standing over the top bar while the grid was enlarging)
	// (the board already has its six rows a few frames BEFORE the frame starts to rise: so "six rows and the frame
	// not fully up", not "the frame is moving")
	const growing = $derived(stateGame.rows === 6 && stageProgress.expand.current < 1);
	// its cell wears a win frame: it stands over the frame for as long as the frame is up (stateGame winFramed)
	const framed = $derived(inWindow && !!winFramed[getCellKey({ reel: props.reelIndex, row: props.reelSymbol.symbolIndex })]);
	const onTop = $derived(
		!growing &&
			(props.reelSymbol.symbolState === 'win' ||
				(framed && !reelTurning[props.reelIndex]) ||
				state === 'pending' ||
				((state === 'static' || state === 'postWinStatic') &&
					symbolInfo.type === 'spine' &&
					inWindow &&
					!reelTurning[props.reelIndex] &&
					!stateGame.winShade)),
	);

	/**
	 * A stopped reel holds [padding, its rows, padding]. The reel lands every
	 * cell of it, the two outside the window too: those settle at once, so a landing
	 * rig never plays unseen (the strip still passes through the window while it spins,
	 * so they are drawn like any other cell).
	 */
	$effect(() => {
		const outside =
			props.reelSymbol.symbolIndex === 0 || props.reelSymbol.symbolIndex > stateGame.rows;
		if (outside && props.reelSymbol.symbolState === 'land') props.reelSymbol.symbolState = 'static';
	});
</script>

<!--
	`animating` picks the unmasked board layer, drawn OVER the frame's steel (Evtim, 2026-12-01, with a
	screenshot of a resting thief's hat cut at the frame's top bar: "Symbol animations should be on top of
	the reels and not being cut of by the mask"). What goes there (onTop above): every WIN, rig or still
	picture, and every symbol that rests on a rig (the thieves and the vault breathe at rest; a head rises
	over its tile, a top-row one over the steel). Anything that moves with its reel stays behind the mask
	and under the steel.
-->
<SymbolWrap
	x={getSymbolX(props.reelIndex)}
	y={props.reelSymbol.symbolY()}
	{zIndex}
	animating={onTop}
>
	<Symbol
		{state}
		{valueTaken}
		onevent={(name) => {
			// a pot symbol's rig is at the top of its jump: a copy of it leaves for its bag from here (BoardFx potFly)
			if (name === 'launch') eventEmitter.broadcast({ type: 'potLaunched', position: { reel: props.reelIndex, row: props.reelSymbol.symbolIndex } });
		}}
		rawSymbol={props.reelSymbol.rawSymbol}
		oncomplete={() => {
			if (props.reelSymbol.symbolState === 'win') props.reelSymbol.oncomplete();
			if (props.reelSymbol.symbolState === 'land') props.reelSymbol.symbolState = 'static';
		}}
	/>
</SymbolWrap>
