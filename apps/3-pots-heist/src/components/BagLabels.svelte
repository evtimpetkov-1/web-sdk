<script lang="ts">
	import { Container, Sprite } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { BAG_KEYS, POTS, type BagKey, type FeatureKey } from '../game/types';
	import { BAG_LABEL, BAG_LAYOUT, EXPAND_HEIGHT } from '../game/constants';
	import { UI_ART } from '../game/heistArt';
	import { stageProgress } from '../game/stateGame.svelte';
	import { i18nDerived, showsBakedArt } from '../i18n/i18nDerived';
	import Lettering from './Lettering.svelte';
	import { labelPunch } from './Bags.svelte';

	/**
	 * The bags' feature names in the base game, in Evtim's lettering (static/labels: +2 ROWS, MOVING COLLECT,
	 * MULTIPLIER REEL): each lies across the foot of its bag, just over the frame's top bar, with nothing behind
	 * it (his mock-up of 2026-12-02; constants.ts BAG_LABEL). Mounted right after the bags (Board.svelte). His
	 * lettering bakes the English words: other languages draw them as text. A name punches up when its bag fills
	 * a level and harder when it opens (Bags.svelte labelPunch).
	 */
	const context = getContext();
	const FEATURE = Object.fromEntries(Object.values(POTS).map((pot) => [pot.bag, pot.feature])) as Record<BagKey, FeatureKey>;
	const LABEL_TEXT: Record<FeatureKey, () => string> = {
		expand: i18nDerived.introPotExpand,
		collector: i18nDerived.introPotCollector,
		multiplier: i18nDerived.introPotMultiplier,
	};
	const baked = $derived(showsBakedArt());
	const text = BAG_LABEL.text;
	// a name on a bag's foot is one short line: without its bracketed part ("MOVING COLLECT (WILD)" -> "MOVING
	// COLLECT", as his own bag lettering reads; in other languages the full name was shrunk to a sliver)
	const short = (name: string) => name.replace(/\s*[（(][^）)]*[）)]\s*$/, '');
</script>

<!-- with the bags: they ride up with the frame when it grows, and are off the screen in free spins -->
<Container y={-EXPAND_HEIGHT * stageProgress.expand.current} visible={context.stateGame.gameType !== 'freegame'}>
	{#each BAG_KEYS as bag (bag)}
		{@const hit = labelPunch[bag].current}
		{@const words = UI_ART[`label_txt_${FEATURE[bag]}`]}
		<Container x={BAG_LAYOUT[bag].centre} y={text.y} scale={1 + 0.16 * hit}>
			{#if baked}
				<!-- his three letterings are one hand at one scale: sized by the +2 ROWS one, each at its own length -->
				{@const k = Math.min(text.height / UI_ART.label_txt_expand[1], text.maxWidth / words[0])}
				<Sprite key={`label_txt_${FEATURE[bag]}.png`} anchor={0.5} width={words[0] * k} height={words[1] * k} />
				<Sprite key={`label_txt_${FEATURE[bag]}.png`} anchor={0.5} width={words[0] * k} height={words[1] * k} alpha={0.7 * hit} blendMode="add" />
			{:else}
				<Lettering text={short(LABEL_TEXT[FEATURE[bag]]())} look="gold" size={text.height * 0.72} maxWidth={text.maxWidth} maxHeight={text.height} />
			{/if}
		</Container>
	{/each}
</Container>
