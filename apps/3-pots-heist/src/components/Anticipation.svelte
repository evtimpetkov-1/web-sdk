<script lang="ts" module>
	export type EmitterEventAnticipation =
		/** this spin's last reel is waited for (the handler, before the reels land); `hit`: a Collect does land on it */
		{ type: 'anticipationArm'; hit: boolean };
</script>

<script lang="ts">
	import { Container, SpineProvider, SpineTrack } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { BOARD_DIMENSIONS, SYMBOL_SIZE } from '../game/constants';
	import { getSymbolX } from '../game/utils';
	import { anticipation, sceneZoom } from '../game/stateGame.svelte';
	import { cubicInOut, cubicOut } from 'svelte/easing';

	/**
	 * The COLLECT ANTICIPATION on the last reel (Evtim, 2026-12-01: "In base game when the sum of all coins on
	 * reels 1-5 is >= x5, there should be anticipation on reel 6 for collect symbol"). The handler decides
	 * (bookEventHandlerMap reveal: it marks the reveal's `anticipation` so the shared reel runs the last reel
	 * longer, and arms this component); the shared reel raises `reelState.anticipating` on that reel as the
	 * reel before it lands. From then until the reel itself lands, the rig plays over its column:
	 * `in`, then `loop` (lightning down both edges, sparkles climbing, and the Collect beating over the whole
	 * board in its own rig: see `layer`), and on the
	 * landing `hit` when the Collect is there or `out` when it is not. Meanwhile the camera leans in on the
	 * reel (sceneZoom: the board group zooms about reel 6, the scene behind it a little less).
	 * Rig phAnticipation (spines/anticipation, art-review/3-pots-heist/anticipation/build_anticipation.py: one
	 * Scenario sheet of bolts, a beam and sparkles + his Collect picture).
	 * The shared reel never lowers `anticipating` again: it is lowered here.
	 */
	/**
	 * `layer`: 'under' (the default) = the lightning, in the board's layer under the frame's steel; it also runs
	 * the whole presentation (the phase, the sounds, the camera). 'over' = the beating Collect alone, mounted in
	 * the board's top layer, over the reels, the acting symbols, the steel and the lightning, so nothing cuts it
	 * (Evtim, 2026-12-02: "it should be on top of reelsboard, symbols, lightnings and not be cut off anywhere").
	 * The two rigs have the same four animations at the same lengths and start on the same frame.
	 */
	type Props = { layer?: 'under' | 'over' };
	const props: Props = $props();
	const drives = (props.layer ?? 'under') === 'under';
	const context = getContext();
	const LAST = BOARD_DIMENSIONS.x - 1;
	// the skeleton's box is 320 rig px wide at 2 rig px per board unit
	const WIDTH = 320 / 2;

	// the phase is shared by the two layers (stateGame anticipation)
	const phase = $derived(anticipation.phase);
	const setPhase = (to: typeof anticipation.phase) => (anticipation.phase = to);
	let armed = false;
	let hits = false;
	const speed = () => stateBetDerived.timeScale();
	const reelState = $derived(context.stateGame.board[LAST]?.reelState);

	context.eventEmitter.subscribeOnMount({
		anticipationArm: ({ hit }) => {
			if (!drives) return;
			armed = true;
			hits = hit;
		},
	});

	// ONE sound, made from the reel spin loop itself (the same reel running faster, higher and louder): it takes the
	// loop's place as the wait begins and is cut off as the reel lands (a Collect that lands has its own sound)
	const stopSound = () => context.eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_ph_anticipation' });

	// the camera leans in on the reel that is waited for, and back as it lands (stateGame sceneZoom)
	const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
	const lean = (on: boolean) => {
		if (on && reducedMotion()) return;
		sceneZoom.focus = { x: getSymbolX(LAST), y: (BOARD_DIMENSIONS.y * SYMBOL_SIZE) / 2 };
		sceneZoom.k.set(on ? 1 : 0, { duration: (on ? 1100 : 420) / speed(), easing: on ? cubicOut : cubicInOut });
	};

	// it starts as the reel before it lands ...
	$effect(() => {
		if (!drives || !reelState?.anticipating || phase !== 'off') return;
		// a STOP press ends the spin at once: nothing to wait for
		if (!armed || context.stateGameDerived.reelsStopPressed()) {
			reelState.anticipating = false;
			armed = false;
			return;
		}
		setPhase('in');
		lean(true);
		context.eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_ph_reel_spin' });
		context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_anticipation', forcePlay: true });
	});
	// ... and ends as the reel itself lands (its bounce begins)
	$effect(() => {
		if (!drives || !reelState || (phase !== 'in' && phase !== 'loop')) return;
		if (reelState.motion === 'spinning') return;
		reelState.anticipating = false;
		armed = false;
		stopSound();
		// the wait paid off: a Collect landed on reel 6 (Evtim, 2026-12-07: "i want a new sound after anticipation sound - if
		// collects lands"). Its own landing sound plays with it (stateGame specialLandSound)
		if (hits) context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_anticipation_hit', forcePlay: true });
		setPhase(hits ? 'hit' : 'out');
		lean(false);
	});
</script>

<!-- one container that stays (a remounted child would be appended over its siblings) -->
<Container x={getSymbolX(LAST)} y={(BOARD_DIMENSIONS.y * SYMBOL_SIZE) / 2}>
	{#if phase !== 'off'}
		{#if drives}
			<SpineProvider key="phAnticipation" width={WIDTH}>
				<SpineTrack
					trackIndex={0}
					animationName={phase}
					loop={phase === 'loop'}
					timeScale={speed()}
					listener={{
						complete: () => {
							if (phase === 'in') setPhase('loop');
							else if (phase === 'hit' || phase === 'out') setPhase('off');
						},
						event: (_entry, event) => {
							if (event.data.name === 'hit') context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'hit' });
						},
					}}
				/>
			</SpineProvider>
		{:else}
			<!-- the Collect alone: the same animation names, in step with the lightning below -->
			<SpineProvider key="phAnticipationTop" width={WIDTH}>
				<SpineTrack trackIndex={0} animationName={phase} loop={phase === 'loop'} timeScale={speed()} />
			</SpineProvider>
		{/if}
	{/if}
</Container>
