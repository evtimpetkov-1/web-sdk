<script lang="ts" module>
	import { eventEmitter } from '../game/eventEmitter';

	// The crown bursts off a Coin and its value shows: ONE sound for the Coins of a reel, which reveal in the same instant
	let coinRevealAt = -1e9;
	const coinRevealSound = () => {
		const now = performance.now();
		if (now - coinRevealAt < 80) return;
		coinRevealAt = now;
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_coin_reveal', forcePlay: true });
	};
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut } from 'svelte/easing';

	import { Container, SpineProvider, SpineTrack } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	import SymbolSprite from './SymbolSprite.svelte';
	import CoinValue from './CoinValue.svelte';
	import { coinValue, getSymbolInfo } from '../game/utils';
	import { COIN_REVEAL, SYMBOL_SIZE } from '../game/constants';
	import { COIN_VALUE_POP_MS } from '../game/stateGame.svelte';
	import type { SymbolState, RawSymbol } from '../game/types';

	/**
	 * One symbol about its cell centre (0, 0): the static picture, or the rig when the
	 * state has one (constants.ts SYMBOL_INFO_MAP). `oncomplete` fires when the state's
	 * presentation is over: a rig's animation ending, a still winner's pulse ending, at
	 * once for a still picture in any other state.
	 */
	type Props = {
		state: SymbolState;
		rawSymbol: RawSymbol;
		oncomplete?: () => void;
		/** a Coin whose value has flown to a Collect: its face stays empty */
		valueTaken?: boolean;
		/** an event of the state's rig, by name (a pot symbol's `launch`) */
		onevent?: (name: string) => void;
	};

	const props: Props = $props();
	const symbolInfo = $derived(getSymbolInfo({ rawSymbol: props.rawSymbol, state: props.state }));
	const value = $derived(coinValue(props.rawSymbol));
	const idlePace = 0.82 + Math.random() * 0.36;

	/**
	 * A Coin's value (Evtim, 2026-12-01: "land without the coin value, then the crown animates ... and
	 * reveals the coin amount"): never while it spins; while it LANDS, from its rig's `value` event on
	 * (the crown has burst), popped in; at rest and while it wins, always, unless it has flown away.
	 */
	const VALUE_STATES: SymbolState[] = ['static', 'postWinStatic', 'win'];
	let revealed = $state(false);
	const pop = new Tween(1);
	$effect(() => {
		if (props.state !== 'land') revealed = false;
	});
	const reveal = () => {
		revealed = true;
		coinRevealSound();
		pop.set(0.2, { duration: 0 });
		pop.set(1, { duration: COIN_VALUE_POP_MS / stateBetDerived.timeScale(), easing: backOut });
	};
	const valueUp = $derived(
		value !== undefined &&
			(!COIN_REVEAL ||
				(!props.valueTaken && (props.state === 'land' ? revealed : VALUE_STATES.includes(props.state)))),
	);

	// a state shown by a looping rig (the idle) has nothing to wait for
	$effect(() => {
		if (symbolInfo.type === 'spine' && (symbolInfo.animationName === 'idle' || symbolInfo.animationName === 'pending')) props.oncomplete?.();
	});
</script>

<!-- two containers that stay: a child remounted inside one is appended at ITS end, so the picture (rig <->
     still) never jumps over the Coin's value -->
<Container>
{#if symbolInfo.type === 'sprite'}
	<SymbolSprite {symbolInfo} state={props.state} oncomplete={props.oncomplete} />
{:else}
	<SpineProvider
		key={symbolInfo.assetKey}
		x={symbolInfo.offset.x}
		y={symbolInfo.offset.y}
		width={SYMBOL_SIZE * symbolInfo.sizeRatios.width}
		height={SYMBOL_SIZE * symbolInfo.sizeRatios.height}
	>
		{#if symbolInfo.animationName === 'idle'}
			<!-- at rest: the loop never ends, so the state is over at once; each symbol keeps its own
			     pace, or a row of the same thief would breathe as one -->
			<SpineTrack trackIndex={0} loop animationName="idle" timeScale={idlePace} />
		{:else if symbolInfo.animationName === 'pending'}
			<!-- a pot symbol waiting for its fly: a loop too, on the game's clock so every waiting pot hops on one beat -->
			<SpineTrack trackIndex={0} loop animationName="pending" timeScale={stateBetDerived.timeScale()} />
		{:else}
			<SpineTrack
				trackIndex={0}
				animationName={symbolInfo.animationName}
				timeScale={stateBetDerived.timeScale()}
				listener={{
					complete: props.oncomplete,
					event: (_entry, event) => {
						if (event.data.name === 'value') reveal();
						else props.onevent?.(event.data.name);
					},
				}}
			/>
		{/if}
	</SpineProvider>
{/if}

</Container>

<Container>
	{#if valueUp && value !== undefined}
		<CoinValue {value} scale={pop.current} />
	{/if}
</Container>
