<script lang="ts">
	import { Container } from 'pixi-svelte';

	import SymbolSpine from './SymbolSpine.svelte';
	import SymbolSprite from './SymbolSprite.svelte';
	import MultiplierSymbolSprite from './MultiplierSymbolSprite.svelte';
	import { getSymbolBackgroundInfo, getSymbolInfo } from '../game/utils';
	import type { SymbolState, RawSymbol } from '../game/types';
	import { getContext } from '../game/context';

	type Props = {
		x?: number;
		y?: number;
		state: SymbolState;
		rawSymbol: RawSymbol;
		oncomplete?: () => void;
		loop?: boolean;
		/** a rig's one-shot enters this many seconds in (TrackStart): a landing carried over between board layers */
		startAt?: () => number;
	};

	const props: Props = $props();
	const context = getContext();
	const symbolInfo = $derived(getSymbolInfo({ rawSymbol: props.rawSymbol, state: props.state }));
	const isSprite = $derived(symbolInfo.type === 'sprite');
	const isMultiplier = $derived(symbolInfo.type === 'multiplier');
	const isEmpty = $derived(symbolInfo.type === 'empty');
</script>

{#if isSprite}
	<SymbolSprite {symbolInfo} x={props.x} y={props.y} oncomplete={props.oncomplete} />
{:else if isEmpty}
	<!-- M_GONE, a multiplier's cell after its tile burst: nothing to see, but its
	     states still complete like a sprite's -->
	<Container visible={false}>
		<SymbolSprite {symbolInfo} oncomplete={props.oncomplete} />
	</Container>
{:else if isMultiplier}
	<MultiplierSymbolSprite
		{symbolInfo}
		multiplier={props.rawSymbol.multiplier ?? 1}
		x={props.x}
		y={props.y}
		oncomplete={props.oncomplete}
	/>
{:else}
	{@const symbolBackgroundInfo = getSymbolBackgroundInfo({
		rawSymbol: props.rawSymbol,
		state: props.state,
	})}
	<SymbolSpine
		loop={props.loop}
		startAt={props.startAt}
		{symbolInfo}
		{symbolBackgroundInfo}
		x={props.x}
		y={props.y}
		listener={{
			complete: props.oncomplete,
			event: (_, event) => {
				// the bomb rig's bang (0.38s into `explode`, 0.72s into `explode_wild`)
				// (base game and Cash Respins); the slot shakes with it (SceneShake)
				if (event.data?.name === 'detonate') {
					context.eventEmitter?.broadcast({ type: 'soundOnce', name: 'sfx_dg_bomb_explode', forcePlay: true });
					context.eventEmitter?.broadcast({ type: 'sceneShake', preset: 'bomb' });
				}
				// the Wild slamming into the bomb's cell (1.45s into `explode_wild`): a thump
				if (event.data?.name === 'wild') {
					context.eventEmitter?.broadcast({ type: 'soundOnce', name: 'sfx_dg_wild_land' });
					context.eventEmitter?.broadcast({ type: 'sceneShake', preset: 'wildSlam' });
				}
			},
		}}
	/>
{/if}
