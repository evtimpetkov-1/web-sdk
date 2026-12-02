<script lang="ts" module>
	import type { WinLevelData } from '../game/winLevelMap';

	export type EmitterEventFreeSpinOutro =
		| { type: 'freeSpinOutroShow' }
		| { type: 'freeSpinOutroHide' }
		| {
				type: 'freeSpinOutroCountUp';
				amount: number;
				winLevelData: WinLevelData;
				/** how many free spins were played: the plate's tab reads "n FREE SPINS" */
				spins?: number;
				/** the count's sounds, started and ended with the count itself */
				oncountstart?: () => void;
				oncountend?: () => void;
		  };
</script>

<script lang="ts">
	import { Container, SpineProvider, SpineSlot, SpineTrack } from 'pixi-svelte';
	import { OnMount } from 'components-shared';
	import { FadeContainer, WinCountUpProvider } from 'components-pixi';
	import { bookEventAmountToWinCurrencyString } from 'utils-shared/amount';
	import { waitForResolve, waitForTimeout } from 'utils-shared/wait';
	import { CanvasSizeRectangle } from 'components-layout';

	import { getContext } from '../game/context';
	import { reachesTotalBet } from '../game/utils';
	import { i18nDerived, showsBakedArt } from '../i18n/i18nDerived';
	import { drawnOrder } from '../i18n/format';
	import PressToContinue from './PressToContinue.svelte';
	import WinCoins from './WinCoins.svelte';
	import Lettering from './Lettering.svelte';
	import { POPUP_RIG } from './FreeSpinIntro.svelte';

	/**
	 * The free spins' end: TOTAL WIN over the dimmed game, the total counting up under it.
	 * A RIG since 2026-12-02 (Evtim: "change free spins intro outro animations", with his
	 * layered psds/intro_outro_plates.psd): spines/fspopup, the intro's rig
	 * (art-review/3-pots-heist/popup/build_popup.py).
	 *   outro_in    the paint is brushed on, the plate is thrown on and rings, TOTAL WIN is
	 *               punched on, loot is blown out, the crown is sprayed on, the amount is
	 *               punched in under the plate
	 *   outro_idle  loops: the words hop, a light crosses the letters, twinkles, the crown rocks
	 *   outro_hit   track 1, as the count lands: the amount is punched, a burst, sparks, loot
	 *   outro_out   the words are thrown at the viewer, the plate drops, the paint is drawn back
	 * Its events: `thump` / `slam` shake the scene, `count` starts the count-up (the amount
	 * rides the rig's `slot_amount`; it is the gold of the art's WIN: Evtim, 2026-12-02, "the amount
	 * in the total win should not be white, it should be the color of the WIN"). A press finishes the count first, then sends it all away.
	 * His art bakes the English words: other languages play the `_txt` animations and
	 * TOTAL WIN is lettering in the rig's `slot_total`.
	 * The count's sounds (the handler's oncountstart / oncountend) start and end with the
	 * count, not with the popup.
	 * The code-slammed flat title this replaced: art-review/3-pots-heist/app/alt/
	 * mult_reel_and_fs_popups_before_2026-12-02/restore.sh
	 */
	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	// the rig's box (his PSD canvas) in design px; its lettering and amount are in RIG units
	const TITLE_WIDTH = 1080;
	const UNIT = TITLE_WIDTH / POPUP_RIG.width;
	const AMOUNT = { size: 235, width: 1380, height: 300 };
	// what is seen runs from TOTAL WIN's top to the amount's foot, in rig units from the rig's origin (y down)
	const SEEN = { top: -POPUP_RIG.total.height / 2 - 40, bottom: POPUP_RIG.amountY + AMOUNT.height / 2 };
	const BLOCK = { width: 1200, height: (SEEN.bottom - SEEN.top) * UNIT };
	const RIG_Y = (-(SEEN.top + SEEN.bottom) / 2) * UNIT;

	let show = $state(false);
	let amount = $state(0);
	let spins = $state(0);
	let winLevelData = $state<WinLevelData>();
	let oncomplete = $state(() => {});
	let oncountstart = () => {};
	let oncountend = () => {};
	let counting = $state(false);
	// the rig is mounted while a phase is set, so every show starts it from its first frame
	let phase = $state<'in' | 'idle' | 'out' | null>(null);
	let hit = $state(false);
	let leaving = false;
	let run = 0;

	const txt = $derived(!showsBakedArt());
	const animationName = $derived(`outro_${phase ?? 'in'}${txt ? '_txt' : ''}`);

	const box = $derived({
		x: canvas.width / 2,
		y: canvas.height * 0.45,
		scale: Math.min((canvas.width * 0.94) / BLOCK.width, (canvas.height * 0.72) / BLOCK.height),
	});

	let startCount = () => {};
	const begin = () => {
		if (counting) return;
		counting = true;
		oncountstart();
		startCount();
	};

	const enter = async (startCountUp: () => Promise<void>) => {
		const mine = ++run;
		leaving = false;
		counting = false;
		hit = false;
		phase = null;
		startCount = () => void startCountUp();
		await waitForTimeout(160);
		if (mine !== run) return;
		phase = 'in';
		// the rig's `count` event starts the count (0.73 s); should it never come, it starts anyway
		await waitForTimeout(2500);
		if (mine === run) begin();
	};

	context.eventEmitter.subscribeOnMount({
		freeSpinOutroShow: () => (show = true),
		freeSpinOutroHide: () => {
			run += 1;
			show = false;
			phase = null;
		},
		freeSpinOutroCountUp: async (emitterEvent) => {
			amount = emitterEvent.amount;
			spins = emitterEvent.spins ?? 0;
			winLevelData = emitterEvent.winLevelData;
			oncountstart = emitterEvent.oncountstart ?? (() => {});
			oncountend = emitterEvent.oncountend ?? (() => {});
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
	});

	const leave = async () => {
		if (leaving) return;
		leaving = true;
		context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_popup_out' });
		phase = 'out';
		// outro_out is 0.5 s
		await waitForTimeout(440);
		oncomplete();
	};
</script>

<FadeContainer {show}>
	{#if winLevelData}
		{@const duration = winLevelData.presentDuration}
		<WinCountUpProvider
			{amount}
			{duration}
			oncomplete={() => {
				// the total lands (or was skipped to): the tickup ends on its hit, the bed fades, the amount is punched
				oncountend();
				hit = true;
			}}
		>
			{#snippet children({ countUpAmount, startCountUp, finishCountUp, countUpCompleted })}
				<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.74} />
				<OnMount onmount={() => void enter(startCountUp)} />

				<Container x={box.x} y={box.y} scale={box.scale}>
					<Container y={RIG_Y}>
						{#if phase}
							<SpineProvider key="phFsPopup" width={TITLE_WIDTH}>
								<SpineTrack
									trackIndex={0}
									{animationName}
									loop={phase === 'idle'}
									listener={{
										complete: () => {
											if (phase === 'in') phase = 'idle';
										},
										event: (_entry, event) => {
											if (event.data.name === 'thump') context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'hit' });
											else if (event.data.name === 'slam') context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'thump' });
											else if (event.data.name === 'count') begin();
										},
									}}
								/>
								{#if hit && phase !== 'out'}
									<SpineTrack
										trackIndex={1}
										animationName="outro_hit"
										listener={{
											event: (_entry, event) => {
												if (event.data.name === 'slam') context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'thump' });
											},
										}}
									/>
								{/if}
								{#if txt}
									<SpineSlot slotName="slot_total">
										<Lettering
											text={i18nDerived.totalWin()}
											look="gold"
											size={215}
											maxWidth={POPUP_RIG.total.width}
											maxHeight={POPUP_RIG.total.height * 1.2}
										/>
									</SpineSlot>
								{/if}
								<SpineSlot slotName="slot_amount">
									<Lettering
										text={drawnOrder(bookEventAmountToWinCurrencyString(countUpAmount))}
										look="gold"
										size={AMOUNT.size}
										maxWidth={AMOUNT.width}
										maxHeight={AMOUNT.height}
									/>
								</SpineSlot>
							</SpineProvider>
						{/if}
					</Container>
				</Container>

				<!-- no coins for a free-spins total below the total bet (Evtim, 2026-10-24) -->
				{#if reachesTotalBet(amount)}
					<WinCoins emit={counting && !countUpCompleted} levelAlias={winLevelData?.alias} />
				{/if}

				<PressToContinue
					onpress={() => {
						// presses wait for the count; the first one after it has started ends it
						if (!counting) return;
						if (!countUpCompleted) finishCountUp();
						else void leave();
					}}
				/>
			{/snippet}
		</WinCountUpProvider>
	{/if}
</FadeContainer>
