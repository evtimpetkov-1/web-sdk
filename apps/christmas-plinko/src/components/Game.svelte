<script lang="ts">
	/**
	 * CHRISTMAS PLINKO (working name), started 2026-12-08 from Dynamite Gulch's plumbing
	 * (approved and live that day): the generic HTML bar, bonus shop and info page,
	 * replay (card + HUD), resume, the shared modals. Everything of Dynamite Gulch's own
	 * game (cascade board, Cash Respins, scenery, art, sounds) was removed.
	 * Sound: the game's own set (game/sound.ts, Sound.svelte). Until Evtim's picks from the review page are in, only the
	 * intro's two sounds play; every other trigger is wired and dropped (SOUNDS_OFF_FOR_NOW).
	 */
	import { onMount, tick } from 'svelte';

	import { EnablePixiExtension } from 'components-pixi';
	import { EnableHotkey } from 'components-shared';
	import { App } from 'pixi-svelte';
	import { stateBet, stateUrlDerived } from 'state-shared';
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
	import EnableSound from './EnableSound.svelte';
	import Sound from './Sound.svelte';
	import ResumeBet from './ResumeBet.svelte';
	import Background from './Background.svelte';
	import VillageLife from './VillageLife.svelte';
	import LoadingScreen from './LoadingScreen.svelte';
	import PlinkoBoard from './PlinkoBoard.svelte';
	import DropFace from './DropFace.svelte';
	import BallHistory from './BallHistory.svelte';
	import PlinkoActions from './PlinkoActions.svelte';
	import PaidConfirm from './PaidConfirm.svelte';
	import PayTable from './PayTable.svelte';
	import GameRules from './GameRules.svelte';
	import ReplayHud from './ReplayHud.svelte';
	import ReplayOverlay from './ReplayOverlay.svelte';
	import { applyBetModeMeta } from '../game/betModeMeta';
	import { ANTE_OPTIONS, BUY_OPTIONS } from '../game/buyOptions';
	import { DROP_BUTTON, FRONT_SNOW, HISTORY_IN_BAR, RISK_TONES, UI_RAIL } from '../game/constants';
	import { modeName } from '../game/modeNames';
	import { RISK_MODES, modeKey, type RiskMode } from '../game/stateGame.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';

	const context = getContext();

	// the risk switch inside the bar: a round's risk never changes under it, so it is locked
	// while any ball is still falling or a request is out
	const riskPicker = $derived({
		label: i18nDerived.risk(),
		value: context.stateGameDerived.mode(),
		options: RISK_MODES.map((key) => ({ key, text: modeName(key) ?? key, ...RISK_TONES[key] })),
		locked: context.stateGame.ballsInFlight > 0 || !context.stateXstateDerived.isIdle(),
		// the risk keeps the ante as it is (the 12 modes: risk x ante x 1 / 100 balls)
		onpick: (key: string) => {
			stateBet.activeBetModeKey = modeKey(key as RiskMode, context.stateGameDerived.ante(), context.stateGameDerived.hundred());
		},
	});
	const riskTone = $derived(RISK_TONES[context.stateGameDerived.mode()]?.tone);

	onMount(() => {
		context.stateLayout.showLoadingScreen = true;
		applyBetModeMeta();
		// (the display face too: a Pixi Text drawn before its face has loaded keeps the fallback)
		for (const face of ['700 32px Inter', '400 32px Inter', '400 32px "Lilita One"']) {
			document.fonts?.load(face).catch(() => undefined);
		}
	});

	const frontView = () => {
		const canvas = context.stateLayoutDerived.canvasSizes();
		return { plate: canvas.height > canvas.width ? ('upright' as const) : ('wide' as const), scale: 1, width: canvas.width, height: canvas.height };
	};

	// the press on the intro is the gesture browsers want before audio: <Sound /> mounts with it
	let soundReady = $state(false);
	const startGame = async () => {
		soundReady = true;
		context.stateLayout.showLoadingScreen = false;
		await tick();
	};
</script>

<App>
	<EnableSound />
	<EnableHotkey />
	<EnableGameActor />
	<EnablePixiExtension />

	<Background />

	{#if soundReady || !context.stateLayout.showLoadingScreen}
		<Sound />
	{/if}

	{#if context.stateLayout.showLoadingScreen}
		<!-- its pictures exist only once the assets are in (the HTML loader covers the wait) -->
		{#if context.stateApp.loaded}
			<LoadingScreen onstart={startGame} />
		{/if}
	{:else}
		<ResumeBet />
		<PlinkoBoard />
		{#if FRONT_SNOW}
			<!-- a few large soft snowflakes in front of the board -->
			<VillageLife front view={frontView} />
		{/if}
		{#if stateUrlDerived.replay()}
			<ReplayHud />
		{/if}
	{/if}
</App>

<ModalError />
<ModalAutoSpinMessage />
<ModalInsufficientFunds />
{#snippet dropFace()}
	<DropFace />
{/snippet}
{#snippet ballHistory()}
	<BallHistory />
{/snippet}
{#snippet plinkoActions()}
	<PlinkoActions />
{/snippet}
{#if !context.stateLayout.showLoadingScreen && !stateUrlDerived.replay()}
	<GenericUI
		picker={riskPicker}
		spinFace={DROP_BUTTON ? dropFace : undefined}
		spinTone={DROP_BUTTON ? riskTone : undefined}
		rail={UI_RAIL}
		railInfo={HISTORY_IN_BAR ? ballHistory : undefined}
		actions={plinkoActions}
		bonus={false}
		turboShown={stateBet.isTurbo}
		enterDelay={0}
		music={false}
	/>
	<PaidConfirm />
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
		/* no double-tap zoom on a phone (Engine guideline 223): a fast second press on DROP is a second ball, not a zoom.
		   Scrolling and pinch still work; it applies to everything inside (the value is combined down the tree). */
		touch-action: manipulation;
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
