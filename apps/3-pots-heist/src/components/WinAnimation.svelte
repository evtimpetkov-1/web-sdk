<script lang="ts" module>
	export type WinTier = 'big' | 'mega' | 'epic';
	/** climb order; a presentation always starts at big and upgrades one step at a time */
	export const WIN_TIERS: WinTier[] = ['big', 'mega', 'epic'];
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	import { SpineProvider, SpineTrack, SpineSlot } from 'pixi-svelte';

	import { getContext } from '../game/context';

	/**
	 * The big-win titles: Evtim's BIG WIN / MEGA WIN / EPIC WIN as ONE RIG
	 * (spines/bigwin, built by art-review/3-pots-heist/bigwin/build_bigwin.py from his
	 * three pieces cut into plate, paint, top word, WIN and crown).
	 *   big_in            the plate is thrown on and rings, the paint splats out behind it,
	 *                     BIG then WIN are punched on, the loot is blown out, rays open
	 *   <tier>_idle       loops: the words bob, a light crosses the letters, twinkles
	 *   to_mega / to_epic the title on show is blown to pieces, the next one is built
	 *   <tier>_out        the words are thrown at the viewer, the plate drops away
	 * The rig's events drive the scene shake: `thump` as a plate hits, `slam` as WIN
	 * lands. The count-up amount is mounted in the rig's `slot_win_count`, so it takes
	 * every punch with the title.
	 * The code-only version this replaces (2026-12-01, one flat picture per title):
	 * art-review/3-pots-heist/app/alt/bigwin_code_slam_2026-12-01/restore.sh
	 */
	type Props = {
		/** the tier to show now; raising it while idling plays the upgrade(s) */
		tier: WinTier;
		requestExit?: boolean;
		onexit?: () => void;
		/** the count-up amount; `amountMaxWidth` and `amountSize` are in rig units */
		children: Snippet<[{ amountMaxWidth: number; amountSize: number }]>;
	};

	const props: Props = $props();
	const context = getContext();

	type Phase = 'in' | 'idle' | 'to' | 'out';
	let shown = $state<WinTier>('big');
	let phase = $state<Phase>('in');

	// The rig's box and what stands where in it (bigwin_info.json): EPIC WIN is 1000 rig
	// units wide (MEGA 880, BIG 740), the titles' middle row is 124 above the box's
	// centre and the amount's row 190 below it.
	// epicHeight 389 since the titles are Evtim's own PSD layers (2026-12-01; his EPIC canvas is 1256 x 488)
	const RIG = { width: 1600, epicWidth: 1000, epicHeight: 389 };
	// EPIC's width on screen, main units: wider than the board, inside the screen
	const WIDE_FILL = 0.62;
	const TALL_FILL = 0.94;
	const epicWidth = $derived.by(() => {
		const main = context.stateLayoutDerived.mainLayout();
		const canvas = context.stateLayoutDerived.canvasSizes();
		const visible = { width: canvas.width / main.scale, height: canvas.height / main.scale };
		const tall = visible.height > visible.width;
		return Math.min(visible.width * (tall ? TALL_FILL : WIDE_FILL), (visible.height * 0.46 * RIG.epicWidth) / RIG.epicHeight);
	});
	const width = $derived((epicWidth * RIG.width) / RIG.epicWidth);

	const animationName = $derived(phase === 'in' ? 'big_in' : phase === 'to' ? `to_${shown}` : `${shown}_${phase}`);
	const idx = (tier: WinTier) => WIN_TIERS.indexOf(tier);
	// An upgrade is 1.9 s. When the count-up is skipped the win jumps to its top title and
	// the upgrades play back to back: they run faster then, and faster still once the
	// player has asked to close, so EPIC WIN is always seen and nobody waits long for it.
	const behind = $derived(idx(props.tier) - idx(shown));
	const timeScale = $derived(phase !== 'to' ? 1 : props.requestExit ? 2 : behind > 0 ? 1.4 : 1);

	const SHAKES = { big: 'bigWin', mega: 'megaWin', epic: 'epicWin' } as const;

	// decided whenever an animation completes, and at once when the inputs move while idling
	const advance = () => {
		if (phase === 'out') return;
		// the title the win has earned is shown before anything closes
		if (idx(props.tier) > idx(shown)) {
			shown = WIN_TIERS[idx(shown) + 1];
			phase = 'to';
			// BIG's stinger opened the presentation (winLevelMap); each upgrade stamps its own
			context.eventEmitter.broadcast({ type: 'soundOnce', name: shown === 'epic' ? 'sfx_bs_win_epic' : 'sfx_bs_win_mega' });
			return;
		}
		if (props.requestExit) {
			phase = 'out';
			context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_win_end' });
			return;
		}
		phase = 'idle';
	};

	$effect(() => {
		void props.requestExit;
		void props.tier;
		if (phase === 'idle') advance();
	});
</script>

<SpineProvider key="phBigwin" {width}>
	<SpineTrack
		trackIndex={0}
		{animationName}
		{timeScale}
		loop={phase === 'idle'}
		listener={{
			complete: () => {
				if (phase === 'out') props.onexit?.();
				else if (phase !== 'idle') advance();
			},
			event: (_entry, event) => {
				if (event.data.name === 'slam') context.eventEmitter.broadcast({ type: 'sceneShake', preset: SHAKES[shown] });
				else if (event.data.name === 'thump') context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'thump' });
			},
		}}
	/>
	<SpineSlot slotName="slot_win_count">
		{@render props.children({ amountMaxWidth: RIG.epicWidth * 0.96, amountSize: RIG.epicHeight * 0.4 })}
	</SpineSlot>
</SpineProvider>
