<script lang="ts">
	import { onMount } from 'svelte';
	import { getContextSpine } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	/**
	 * Mounted inside a symbol's SpineProvider: enters its one-shot animation PART WAY
	 * through. A top-row landing starts in the board's clipped layer (its tile is still
	 * sliding in from above the reel window) and moves to the unclipped one, in front of
	 * the reel frame, the moment the tile is in its cell. Moving layers mounts a new rig,
	 * which would play the landing again from its first frame: this carries the time
	 * already played over (ReelSymbol `landResume`). `seconds` is real time; the track
	 * runs at the bet's time scale.
	 */
	type Props = { animation: string; seconds: () => number };

	const props: Props = $props();
	const spine = getContextSpine();

	const enter = () => {
		const track = spine.state.tracks[0];
		if (track?.animation?.name !== props.animation) return false;
		const played = props.seconds() * stateBetDerived.timeScale();
		// never past the end: the track must still cross it, or `complete` is not sent
		if (played > 0.02) track.trackTime = Math.min(played, Math.max(0, track.animationEnd - 0.04));
		return true;
	};

	// the track switches to the animation in SpineTrack's own effect: if it has not yet,
	// enter on the next frame
	onMount(() => {
		if (enter()) return;
		const frame = requestAnimationFrame(() => enter());
		return () => cancelAnimationFrame(frame);
	});
</script>
