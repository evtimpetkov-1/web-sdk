<script lang="ts">
	import { onMount } from 'svelte';

	import { Sprite } from 'pixi-svelte';
	import { MainContainer } from 'components-layout';

	import { getContext } from '../game/context';

	/**
	 * The logo (logo/logo_1_row.png, logo_2_rows.png). Where it stands and which of the
	 * two it is comes from the stage (stateGame logoLayout): left of the frame on wide
	 * screens, over the loot bags where the board spans the width; nothing when there is
	 * no room. It breathes a little (a slow swell, never a bounce), still under
	 * prefers-reduced-motion.
	 */
	const context = getContext();
	const layout = $derived(context.stateGameDerived.logoLayout());

	const BREATH_MS = 5200;
	const BREATH = 0.018;
	let swell = $state(1);
	onMount(() => {
		if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
		let frame = 0;
		const start = performance.now();
		const tick = (now: number) => {
			swell = 1 + BREATH * Math.sin(((now - start) / BREATH_MS) * Math.PI * 2);
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	});
</script>

{#if layout}
	<MainContainer>
		<Sprite
			key={layout.key}
			anchor={0.5}
			x={layout.x}
			y={layout.y}
			width={layout.width * swell}
			height={layout.height * swell}
		/>
	</MainContainer>
{/if}
