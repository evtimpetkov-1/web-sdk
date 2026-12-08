<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { cubicIn } from 'svelte/easing';

	import { Container, SpineProvider, SpineTrack } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	/**
	 * The win frame round one winning cell (Evtim, 2026-12-01: "instead of this line thing which is
	 * going through symbols on win I want some winframes animation around every winning symbol").
	 * Rig `phWinFrameFx` (spines/winframe, art-review/3-pots-heist/winframe/build_winframe.py):
	 *   in    the gold frame is thrown on and snaps to the cell's edge with a flash and corner glints
	 *   loop  two lights chase round it, the glow breathes
	 * The way out is done here, not in the rig: SpineTrack sends whatever the next animation does
	 * not key back to the setup pose, so the lights would jump; instead the rig fades and swells
	 * while its loop keeps running. `onleft` fires once it is gone.
	 */
	/** `size`: 1 = a board cell; the multiplier reel's cell is smaller (MultiplierReel) */
	type Props = { x: number; y: number; leaving: boolean; size?: number; onleft?: () => void };
	const props: Props = $props();

	// the skeleton's box is 440 rig px wide at 3 rig px per board unit. It is drawn BEHIND the winner
	// (WinMarks `under`), whose tile fills about 92% of its cell: at 1.08 the whole gold bar stands
	// outside the tile, on the cell's edge and a little over it; neighbours' bars lie on each other
	const WIDTH = (440 / 3) * 1.08;
	const OUT_MS = 220;

	let phase = $state<'in' | 'loop'>('in');
	const out = new Tween(0);
	const speed = () => stateBetDerived.timeScale();

	$effect(() => {
		if (!props.leaving) return;
		out.set(1, { duration: OUT_MS / speed(), easing: cubicIn }).then(() => props.onleft?.());
	});
</script>

<Container x={props.x} y={props.y} alpha={1 - out.current} scale={1 + 0.08 * out.current}>
	<SpineProvider key="phWinFrameFx" width={WIDTH * (props.size ?? 1)}>
		<SpineTrack
			trackIndex={0}
			animationName={phase}
			loop={phase === 'loop'}
			timeScale={speed()}
			listener={{
				complete: () => {
					if (phase === 'in') phase = 'loop';
				},
			}}
		/>
	</SpineProvider>
</Container>
