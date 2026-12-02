<script lang="ts" module>
	// when each cell's landing began (performance.now()), shared by the cell's two layer
	// copies: the one that takes a top-row landing over enters it at the time already played
	const landStart = new Map<string, number>();
</script>

<script lang="ts">
	import Symbol from './Symbol.svelte';
	import SymbolWrap from './SymbolWrap.svelte';
	import WinCharge from './WinCharge.svelte';
	import CloneFx from './CloneFx.svelte';
	import { getCellKey, getSymbolInfo, getSymbolX, getSymbolZIndex } from '../game/utils';
	import { BOARD_DIMENSIONS, REST_IDLE, WIN_CHARGE_EXCLUDED } from '../game/constants';
	import { getContext } from '../game/context';
	import type { ReelSymbol } from '../game/stateGame.svelte';
	import type { SymbolState } from '../game/types';

	type Props = {
		reelIndex: number;
		/** index in the reel's padded symbols array — the book's row for this cell */
		symbolIndex: number;
		reelSymbol: ReelSymbol;
	};

	const props: Props = $props();
	const context = getContext();

	/**
	 * The idle loop. While a round is in play (reveal through the last cascade)
	 * a landed symbol with an idle rig — the scatter's lamp sway, the bomb's
	 * armed fuse — idles instead of sitting on its static plate. The reel state
	 * itself stays 'static'; only what is DRAWN changes. When the round ends the
	 * loop is released at its next loop boundary (the rig's rest pose, see
	 * oncomplete), so the swap back to the sprite never jumps mid-swing.
	 *
	 * The hold is shared per cell (stateGame.idleHold): this component is mounted
	 * once per board layer, and only the layer drawing the rig gets its oncomplete.
	 * With a local flag the other copy kept 'idle' forever — each layer left the
	 * cell to the other and the symbol vanished once the round ended.
	 */
	const cellKey = $derived(getCellKey({ reel: props.reelIndex, row: props.symbolIndex }));
	const hasIdle = $derived(
		getSymbolInfo({ rawSymbol: props.reelSymbol.rawSymbol, state: 'idle' }).type === 'spine',
	);
	// the Scatters' anticipation loop while anticipated columns fall in, one
	// Scatter short of a trigger (stateGame.scatterPending; same rule as TumbleSymbol)
	const hasPending = $derived(
		getSymbolInfo({ rawSymbol: props.reelSymbol.rawSymbol, state: 'pending' }).type === 'spine',
	);
	// the characters keep their idle loop between rounds too (REST_IDLE)
	const restIdle = $derived(REST_IDLE.includes(props.reelSymbol.rawSymbol.name));
	$effect(() => {
		if (props.reelSymbol.symbolState !== 'static') context.stateGame.idleHold[cellKey] = false;
		else if (hasIdle && context.stateGame.roundActive) context.stateGame.idleHold[cellKey] = true;
	});

	/**
	 * The padding cells above and below the window are not part of the board the
	 * player sees, but the shared reel moves them with the column: the top one
	 * slid out from under the pipe behind row 1 as the reel fell out, and the
	 * bottom one dropped through the whole window ahead of the new symbols as the
	 * reel fell in (Evtim, 2026-10-26). They are never drawn. The reel still lands
	 * them like any cell, so their land settles straight away (the reel never
	 * waits for it).
	 */
	const isPadding = $derived(props.symbolIndex === 0 || props.symbolIndex > BOARD_DIMENSIONS.y);
	$effect(() => {
		if (isPadding && props.reelSymbol.symbolState === 'land') props.reelSymbol.symbolState = 'static';
	});

	/**
	 * A symbol that is still FALLING shows its plain picture, never a rig. The reel
	 * sets every new symbol 'static' while it hangs above the window, so a character
	 * (whose idle also runs at rest) was already idling on its way down, in the layer
	 * that is not clipped: the whole tile fell in over the top beam (Evtim,
	 * 2026-11-26). Falling, it is a sprite in the masked layer (`atRest` below).
	 */
	const falling = $derived(props.reelSymbol.symbolY.current !== props.reelSymbol.symbolY.target);

	const displayState = $derived.by<SymbolState>(() => {
		const { symbolState } = props.reelSymbol;
		if (falling && symbolState === 'static') return 'static';
		if (hasPending && symbolState === 'static' && context.stateGame.scatterPending) return 'pending';
		return hasIdle &&
			symbolState === 'static' &&
			(context.stateGame.roundActive || context.stateGame.idleHold[cellKey] || restIdle)
			? 'idle'
			: symbolState;
	});

	const symbolInfo = $derived(
		getSymbolInfo({ rawSymbol: props.reelSymbol.rawSymbol, state: displayState }),
	);
	const x = $derived(getSymbolX(props.reelIndex));
	const y = $derived(props.reelSymbol.symbolY.current);
	const zIndex = $derived(getSymbolZIndex({ rawSymbol: props.reelSymbol.rawSymbol }));

	// The generic win FX (overload charge) plays ALONGSIDE the symbol's own prewin,
	// starting on the same frame. The win state ends with the prewin alone: the
	// charge is never waited for — it drops into its residual hold and keeps
	// playing through postWinStatic until the board tumbles, cut by the board hide.
	// (The cluster waits for the longest prewin.)
	// Scatters and multipliers keep their own presentation.
	const fxEligible = $derived(!WIN_CHARGE_EXCLUDED.includes(props.reelSymbol.rawSymbol.name));
	let chargeDone = $state(false);

	$effect(() => {
		if (props.reelSymbol.symbolState !== 'win') chargeDone = false;
	});

	const fxPhase = $derived.by(() => {
		if (!fxEligible) return undefined;
		if (props.reelSymbol.symbolState === 'win') return chargeDone ? ('hold' as const) : ('charge' as const);
		if (props.reelSymbol.symbolState === 'postWinStatic') return 'hold' as const;
		return undefined;
	});

	// Cloner goo cover registered for this cell by the clonerActivate handler
	// (splat: the cell becomes a cloner; flood: the cloner becomes the paying symbol)
	const cloneFx = $derived(context.stateGame.cloneFx[cellKey]);

	// Which of the board's two layers draws this cell (Board.svelte). Both lie over the
	// reel frame's timber. The MASKED layer clips to the reel window: a symbol goes there
	// while it would otherwise show outside the window, i.e. while it falls out or in.
	// Everything else is in the unmasked layer, picture or rig, and may stand in front of
	// the frame: a top-row hat over the beam, the Scatter's coins over a post (Evtim,
	// 2026-11-27: "the statics are below the frame, ideally we want them on top").
	// LANDINGS. The reel stops a symbol half a cell ABOVE its cell, marks it 'land' and
	// slides it home (the bounce). In rows 2-5 that slide is inside the window, so the
	// landing is unclipped from its first frame. In the TOP row the tile is above the
	// window for the length of the slide: it is clipped until the slide ends, then moves
	// to the unclipped layer in front of the frame (Evtim, 2026-11-27: "they should land
	// on top of the frame, but not be visible outside of the frame during landing").
	// Moving layers mounts a new rig, so the landing is entered at the time already
	// played (`landResume`, TrackStart) instead of starting again.
	const topRow = $derived(props.symbolIndex === 1);
	const atRest = $derived(
		props.reelSymbol.symbolState !== 'spin' && !(falling && (displayState !== 'land' || topRow)),
	);
	$effect(() => {
		if (props.reelSymbol.symbolState === 'land') {
			if (!landStart.has(cellKey)) landStart.set(cellKey, performance.now());
		} else landStart.delete(cellKey);
	});
	const landResume = () => {
		const began = landStart.get(cellKey);
		return began === undefined ? 0 : (performance.now() - began) / 1000;
	};

</script>

{#if !isPadding}
	<!--
		The FX lives in its OWN wraps, not inside the symbol's: every wrap is a sibling
		in the board layer's container, so one zIndex puts ALL outlines under ALL winning
		symbols and zIndex 1 puts ALL sparkles over them, whatever order the cells entered
		their win state (the same reason Kraken's win frame is hoisted).
	-->
	<!--
		The under layer is a gold outline that stands out round the tile, so it has to
		lie OVER every loser and under every winner. Losers that run a rig (the four
		characters' rest idle, an armed dynamite) share this layer with the winners:
		at -1 the outline was hidden wherever a winner's neighbour was one of them and
		showed only next to letters, as loose yellow lines (Evtim, 2026-11-17). So the
		outline sits at 0.5 and a winner is lifted to 0.6 while its charge plays.
	-->
	{#if fxPhase}
		<SymbolWrap {x} {y} animating={true} zIndex={0.5}>
			<WinCharge layer="under" phase={fxPhase} />
		</SymbolWrap>
	{/if}

	<!--
		`animating` picks the unmasked board layer (`atRest`): every cell that is not
		falling, with its win FX and cloner cover, which must share one container with
		the symbol to sort against it. A falling symbol is in the masked layer, clipped to
		the reel window.
	-->
	<SymbolWrap
		{x}
		{y}
		zIndex={fxPhase ? zIndex + 0.6 : zIndex}
		animating={atRest}
	>
		<Symbol
			state={displayState}
			loop={displayState === 'idle' || displayState === 'pending'}
			rawSymbol={props.reelSymbol.rawSymbol}
			startAt={displayState === 'land' && topRow ? landResume : undefined}
			oncomplete={() => {
				const { symbolState } = props.reelSymbol;
				// a loop boundary: the round is over, let the idle rig go static here
				if (displayState === 'idle' && !context.stateGame.roundActive) {
					context.stateGame.idleHold[cellKey] = false;
				}
				// win, the cloner's cast and the land after a cloner flood are awaited by
				// their handlers (a spin's own land calls an already-spent resolver: harmless)
				if (symbolState === 'win' || symbolState === 'cast' || symbolState === 'land') {
					props.reelSymbol.oncomplete();
				}
				// rest-pose one-shots settle onto the static plate; 'out' holds its last
				// frame (sign gone, plate intact) until the flood swaps the symbol
				if (symbolState === 'land' || symbolState === 'cast' || symbolState === 'in') {
					// a landed rig with an idle loop always gets one full pass of it: a
					// no-win spin ends before the later reels finish landing, and only
					// the first bonus used to light up (the rest landed after the round)
					if (symbolState === 'land' && hasIdle) context.stateGame.idleHold[cellKey] = true;
					props.reelSymbol.symbolState = 'static';
				}
			}}
		/>
	</SymbolWrap>

	{#if fxPhase}
		<SymbolWrap {x} {y} animating={true} zIndex={1}>
			<WinCharge
				layer="over"
				phase={fxPhase}
				oncomplete={() => (chargeDone = true)}
			/>
		</SymbolWrap>
	{/if}

	<!-- over the symbol: the swap underneath happens while the cell is fully covered -->
	{#if cloneFx}
		<SymbolWrap {x} {y} animating={true} zIndex={3}>
			<CloneFx kind={cloneFx.kind} onswap={cloneFx.onSwap} oncomplete={cloneFx.oncomplete} />
		</SymbolWrap>
	{/if}
{/if}
