<script lang="ts" module>
	import type { FeatureKey } from '../game/types';

	export type EmitterEventFreeSpinIntro =
		| { type: 'freeSpinIntroShow' }
		| { type: 'freeSpinIntroHide' }
		/** `features`: the pots that opened; resolves when the player has pressed through */
		| { type: 'freeSpinIntroUpdate'; totalFreeSpins: number; features?: FeatureKey[] };

	/**
	 * The popup rig's figures (art-review/3-pots-heist/popup/out/fspopup_info.json): its box is
	 * Evtim's PSD canvas, origin at the canvas centre, y down here. `top` / `main` / `total` are
	 * the centres and sizes of YOU WON, 10 FREE SPINS and TOTAL WIN; `amountY` the outro's amount row.
	 */
	export const POPUP_RIG = {
		width: 1336,
		height: 466,
		amountY: 330,
		top: { width: 913, height: 227 },
		main: { width: 989, height: 238 },
		total: { width: 965, height: 284 },
		/** how far below TOTAL WIN's slot the plate's middle is (fspopup_info.json: slot_total y -32, plate y -61, y up
		 *  there): his drawn TOTAL WIN stands high on the plate, a translated line is centred on the plate instead */
		totalToPlate: 29,
	};
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut, cubicIn, cubicOut } from 'svelte/easing';

	import { CanvasSizeRectangle } from 'components-layout';
	import { FadeContainer } from 'components-pixi';
	import { waitForResolve, waitForTimeout } from 'utils-shared/wait';
	import { Container, SpineProvider, SpineSlot, SpineTrack, Sprite } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { SLAM_RATES } from '../game/constants';
	import { UI_ART } from '../game/heistArt';
	import { replayFootPx } from '../game/replayStrip';
	import { FEATURE_KEYS } from '../game/types';
	import { i18nDerived, showsBakedArt } from '../i18n/i18nDerived';
	import PressToContinue from './PressToContinue.svelte';
	import Lettering from './Lettering.svelte';
	import PotRow, { potRowSize } from './PotRow.svelte';

	/**
	 * The free spins intro: over the dimmed game, YOU WON 10 FREE SPINS, WITH, and the pots
	 * that opened as the game intro shows them (PotRow: the bag on a stone plate with its
	 * feature in his lettering).
	 * The title is a RIG since 2026-12-02 (Evtim: "change free spins intro outro animations",
	 * with his layered psds/intro_outro_plates.psd): spines/fspopup, built by
	 * art-review/3-pots-heist/popup/build_popup.py.
	 *   intro_in    the paint is brushed on, the plate is thrown on and rings, YOU WON then
	 *               10 FREE SPINS are punched on, loot is blown out, the crown is sprayed on
	 *   intro_idle  loops: the words hop, a light crosses the letters, twinkles, the crown rocks
	 *   intro_out   the words are thrown at the viewer, the plate drops, the paint is drawn back
	 * Its events: `thump` (the plate hits) and `slam` (10 FREE SPINS hits) shake the scene,
	 * `pots` brings WITH and the pots in one by one. A press sends it all away and resolves
	 * the book event.
	 * His art bakes the figure 10 and the English words: any other count or language plays
	 * the `_txt` animations (the same moves without the word art) and the game's lettering
	 * rides the rig's `slot_top` / `slot_main`; WITH is then text too.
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

	let show = $state(false);
	let total = $state(0);
	let features = $state<FeatureKey[]>([]);
	let oncomplete = $state(() => {});
	// the rig is mounted while a phase is set, so every show starts it from its first frame
	let phase = $state<'in' | 'idle' | 'out' | null>(null);
	// presses count once the title stands (a press mid-slam would cut to the exit)
	let ready = false;
	let leaving = false;

	// 0 = not there yet, 1 = in place
	const tab = new Tween(0);
	const plates = FEATURE_KEYS.map(() => new Tween(0));
	const exit = new Tween(0);
	let run = 0;
	let potsRun = 0;

	const pots = async () => {
		if (potsRun === run) return;
		const mine = (potsRun = run);
		ready = true;
		for (let index = 0; index < features.length && mine === run; index++) {
			if (index === 0) tab.set(1, { duration: 220, easing: cubicOut });
			plates[index].set(1, { duration: 300, easing: backOut });
			context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_reel_land', forcePlay: true, rate: 1 + index * 0.08 });
			await waitForTimeout(190);
		}
	};

	const enter = async () => {
		const mine = ++run;
		leaving = false;
		ready = false;
		phase = null;
		exit.set(0, { duration: 0 });
		for (const tween of [tab, ...plates]) tween.set(0, { duration: 0 });
		await waitForTimeout(160);
		if (mine !== run) return;
		phase = 'in';
		// the rig's `pots` event brings the pots in (0.87 s); should it never come, they come anyway
		await waitForTimeout(2500);
		if (mine === run) void pots();
	};

	context.eventEmitter.subscribeOnMount({
		freeSpinIntroShow: () => (show = true),
		freeSpinIntroHide: () => {
			show = false;
			phase = null;
		},
		freeSpinIntroUpdate: async (emitterEvent) => {
			total = emitterEvent.totalFreeSpins;
			// in the pots' order, whatever order the book lists them in
			features = FEATURE_KEYS.filter((key) => emitterEvent.features?.includes(key));
			void enter();
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
	});

	const onpress = async () => {
		if (leaving || !show || !ready) return;
		leaving = true;
		run += 1;
		phase = 'out';
		// intro_out is 0.5 s; the pots leave with it
		await exit.set(1, { duration: 420, easing: cubicIn });
		oncomplete();
	};

	// ---- layout, in the design's px (origin = the block's centre) ----
	const baked = $derived(showsBakedArt() && total === 10);
	const animationName = $derived(`intro_${phase ?? 'in'}${baked ? '' : '_txt'}`);
	const tall = $derived(canvas.height > canvas.width * 1.05);
	const plan = $derived.by(() => {
		const count = Math.max(1, features.length);
		const width = tall ? 900 : 1350;
		const gap = tall ? 22 : 50;
		// three pots fill the block's width; fewer keep that size on a wide screen and grow a little on a tall one
		const plateWidth = Math.min(tall ? 400 : 416, (width - (count - 1) * gap) / count);
		const row = potRowSize(count, plateWidth, gap);
		// the rig's box (his PSD canvas) at this width
		const titleWidth = tall ? 880 : 1060;
		const titleHeight = titleWidth * (POPUP_RIG.height / POPUP_RIG.width);
		const withWidth = tall ? 220 : 250;
		const withHeight = withWidth * (UI_ART.txt_with[1] / UI_ART.txt_with[0]);
		// WITH stands between the title and the bags, lapping both a little
		const between = features.length ? withHeight * 0.62 : 0;
		const height = titleHeight + between + (features.length ? row.height : 0);
		const top = -height / 2;
		return {
			size: { width, height },
			title: { y: top + titleHeight / 2, width: titleWidth },
			with: { y: top + titleHeight + between * 0.42, width: withWidth, height: withHeight },
			pots: { plateTop: top + titleHeight + between + row.plateTop, plateWidth, gap },
		};
	});
	// the screen's height over the replay strip (the whole height outside a replay): the block and its prompt fit in it
	const room = $derived(canvas.height - replayFootPx());
	const block = $derived.by(() => ({
		x: canvas.width / 2,
		// the prompt keeps the room's foot
		y: room * 0.46,
		scale: Math.min((canvas.width * 0.96) / plan.size.width, (room * 0.8) / plan.size.height),
	}));
</script>

<FadeContainer {show}>
	<!-- over the scene, which is out of focus behind it (stateGame sceneBlur): lighter than it was (0.74), so the
	     blurred vault and board still show -->
	<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.58} />

	<Container x={block.x} y={block.y} scale={block.scale}>
		<!-- YOU WON n FREE SPINS: the rig -->
		<Container y={plan.title.y}>
			{#if phase}
				<SpineProvider key="phFsPopup" width={plan.title.width}>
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
								else if (event.data.name === 'pots') void pots();
							},
						}}
					/>
					{#if !baked}
						<SpineSlot slotName="slot_top">
							<Lettering text={i18nDerived.youWon()} look="cream" size={230} maxWidth={POPUP_RIG.top.width} maxHeight={POPUP_RIG.top.height * 1.5} />
						</SpineSlot>
						<SpineSlot slotName="slot_main">
							<Lettering
								text={`${total} ${i18nDerived.freeSpins()}`}
								look="orange"
								size={205}
								maxWidth={POPUP_RIG.main.width * 0.94}
								maxHeight={POPUP_RIG.main.height * 1.3}
							/>
						</SpineSlot>
					{/if}
				</SpineProvider>
			{/if}
		</Container>

		{#if features.length}
			<!-- the pots that opened, then WITH over the bags' tops -->
			<Container scale={1 - 0.12 * exit.current} alpha={1 - exit.current}>
				<Container y={plan.pots.plateTop}>
					<PotRow {features} plateWidth={plan.pots.plateWidth} gap={plan.pots.gap} pops={plates.map((tween) => tween.current)} alive={show} />
				</Container>
				<Container y={plan.with.y - 26 * (1 - tab.current)} alpha={tab.current}>
					{#if showsBakedArt()}
						<Sprite key="txt_with.png" anchor={0.5} width={plan.with.width} height={plan.with.height} />
					{:else}
						<Lettering text={i18nDerived.popupWith()} look="cream" size={plan.with.height * 0.62} maxWidth={plan.with.width * 1.4} />
					{/if}
				</Container>
			</Container>
		{/if}
	</Container>

	<PressToContinue {onpress} />
</FadeContainer>
