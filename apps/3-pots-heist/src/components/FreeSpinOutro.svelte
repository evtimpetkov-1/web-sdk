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
	import { SLAM_RATES } from '../game/constants';
	import { reachesTotalBet } from '../game/utils';
	import { replayFootPx } from '../game/replayStrip';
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
	// something is slammed onto the screen (the rig's `thump`: the plate; its `slam`: the main words): the slam sound, and the scene shakes
	const slam = (weight: keyof typeof SLAM_RATES, preset: 'hit' | 'thump') => {
		context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_slam', forcePlay: true, rate: SLAM_RATES[weight] });
		context.eventEmitter.broadcast({ type: 'sceneShake', preset });
	};
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	// the rig's box (his PSD canvas) in design px; its lettering and amount are in RIG units
	const TITLE_WIDTH = 1080;
	const UNIT = TITLE_WIDTH / POPUP_RIG.width;
	// Upright screens (Evtim, 2026-12-04, from his iPhone: "fs outro in portrait seems small"): the plate is drawn
	// nearly the screen's width (the rig's box 0.98 of it, was 0.85) and the amount 1.4 times larger, lowered
	// (`drop`, rig units) so it still clears the plate
	const tall = $derived(canvas.height > canvas.width * 1.05);
	const AMOUNT = $derived(tall ? { size: 330, width: 1300, height: 420, drop: 60 } : { size: 235, width: 1380, height: 300, drop: 0 });
	// what is seen runs from TOTAL WIN's top to the amount's foot, in rig units from the rig's origin (y down)
	const SEEN = $derived({ top: -POPUP_RIG.total.height / 2 - 40, bottom: POPUP_RIG.amountY + AMOUNT.drop + AMOUNT.height / 2 });
	const BLOCK = $derived({ width: tall ? TITLE_WIDTH / 0.98 : 1200 / 0.94, height: (SEEN.bottom - SEEN.top) * UNIT });
	const RIG_Y = $derived((-(SEEN.top + SEEN.bottom) / 2) * UNIT);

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

	// the screen's height over the replay strip (the whole height outside a replay)
	const room = $derived(canvas.height - replayFootPx());
	const box = $derived({
		x: canvas.width / 2,
		y: room * 0.45,
		scale: Math.min(canvas.width / BLOCK.width, (room * 0.72) / BLOCK.height),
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
											if (event.data.name === 'thump') slam('plate', 'hit');
											else if (event.data.name === 'slam') slam('words', 'thump');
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
										<!-- on the plate's middle, not the slot's: the slot is where his drawn TOTAL WIN stands, high on the
										     plate (Evtim, 2026-12-04: "PREMIO TOTAL on the fs outro is not vertically centered") -->
										<Lettering
											text={i18nDerived.totalWin()}
											y={POPUP_RIG.totalToPlate}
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
										y={AMOUNT.drop}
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
