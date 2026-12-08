<script lang="ts">
	/**
	 * CHRISTMAS PLINKO (working name), started 2026-12-08 from Dynamite Gulch's plumbing
	 * (approved and live that day): the generic HTML bar, bonus shop and info page,
	 * replay (card + HUD), resume, the shared modals. Everything of Dynamite Gulch's own
	 * game (cascade board, Cash Respins, scenery, art, sounds) was removed.
	 * No sound yet: <Sound /> and <EnableSound /> mount again once the game has a set.
	 */
	import { onMount, tick } from 'svelte';

	import { EnablePixiExtension } from 'components-pixi';
	import { EnableHotkey } from 'components-shared';
	import { App } from 'pixi-svelte';
	import { stateUrlDerived } from 'state-shared';
	import {
		ModalError,
		ModalAutoSpinMessage,
		ModalInsufficientFunds,
		GenericUI,
		GenericShop,
		GenericInfo,
	} from 'components-ui-html';

	import { getContext } from '../game/context';
	import EnableGameActor from './EnableGameActor.svelte';
	import ResumeBet from './ResumeBet.svelte';
	import Background from './Background.svelte';
	import LoadingScreen from './LoadingScreen.svelte';
	import PlinkoBoard from './PlinkoBoard.svelte';
	import ModeSwitch from './ModeSwitch.svelte';
	import PayTable from './PayTable.svelte';
	import GameRules from './GameRules.svelte';
	import ReplayHud from './ReplayHud.svelte';
	import ReplayOverlay from './ReplayOverlay.svelte';
	import { applyBetModeMeta } from '../game/betModeMeta';
	import { ANTE_OPTIONS, BUY_OPTIONS } from '../game/buyOptions';

	const context = getContext();

	onMount(() => {
		context.stateLayout.showLoadingScreen = true;
		applyBetModeMeta();
		for (const face of ['700 32px Inter', '400 32px Inter']) {
			document.fonts?.load(face).catch(() => undefined);
		}
	});

	const startGame = async () => {
		context.stateLayout.showLoadingScreen = false;
		await tick();
	};
</script>

<App>
	<EnableHotkey />
	<EnableGameActor />
	<EnablePixiExtension />

	<Background />

	{#if context.stateLayout.showLoadingScreen}
		<!-- its pictures exist only once the assets are in (the HTML loader covers the wait) -->
		{#if context.stateApp.loaded}
			<LoadingScreen onstart={startGame} />
		{/if}
	{:else}
		<ResumeBet />
		<PlinkoBoard />
		{#if stateUrlDerived.replay()}
			<ReplayHud />
		{/if}
	{/if}
</App>

<ModalError />
<ModalAutoSpinMessage />
<ModalInsufficientFunds />
{#if !context.stateLayout.showLoadingScreen && !stateUrlDerived.replay()}
	<GenericUI />
	<ModeSwitch />
{/if}
<GenericShop switches={ANTE_OPTIONS} buys={BUY_OPTIONS} />
<GenericInfo name="Christmas Plinko">
	{#snippet paytable()}
		<PayTable embedded />
	{/snippet}
	{#snippet rules()}
		<GameRules embedded />
	{/snippet}
</GenericInfo>
<ReplayOverlay />

<style lang="scss">
	:global(html) {
		font-size: 16px;
		-webkit-text-size-adjust: 100%;
		text-size-adjust: 100%;
		@media screen and (max-width: 500px) {
			font-size: 110%;
		}
		@media screen and (orientation: landscape) and (max-height: 450px) {
			font-size: 75%;
		}
		@media screen and (max-height: 300px) {
			font-size: 62.5%;
		}
	}
</style>
