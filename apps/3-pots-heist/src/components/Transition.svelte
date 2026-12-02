<script lang="ts" module>
	export type EmitterEventTransition =
		/** the veil closes and opens again in one go */
		| { type: 'transition' }
		/** the veil closes and STAYS closed: swap the scene behind it, then open */
		| { type: 'transitionClose' }
		| { type: 'transitionOpen' }
		/** kept from the curtains' days: the same as transitionClose */
		| { type: 'transitionShowClosed' }
		| { type: 'transitionShowVeil' };

	/**
	 * Above everything on the stage. pixi-svelte appends a (re)mounted child at
	 * the end of its parent, so draw order by mount order put the game, mounted
	 * after the loading screen, over the closed veil. The intro (LoadingScreen)
	 * sits one above and fades out over the veil fading in.
	 */
	export const CURTAIN_Z = 1000;
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';

	import { Container, Rectangle } from 'pixi-svelte';

	import { getContext } from '../game/context';

	/**
	 * The black veil every scene change runs behind: the intro's exit and both ways between the base
	 * game and free spins (fade in, swap the scene, fade out). Blast Drop's curtains, which this
	 * component used to draw, were taken out at Evtim's word (2026-12-02: "Remove the curtains in the
	 * intro/outro") and their art and code deleted in the asset clean-up of the same day.
	 */
	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());

	const FADE_MS = 450;
	const fade = new Tween(0);
	let shut = $state(false);

	const close = async () => {
		if (shut) return;
		shut = true;
		await fade.set(1, { duration: FADE_MS });
	};
	const open = async () => {
		if (!shut) return;
		await fade.set(0, { duration: FADE_MS });
		shut = false;
	};

	// Requests run one after another: the intro opens the veil on the game while a resumed
	// free-spins round may already ask it to close again
	let queue = Promise.resolve();
	const enqueue = (step: () => Promise<void>) => (queue = queue.then(step));

	context.eventEmitter.subscribeOnMount({
		transition: () =>
			enqueue(async () => {
				await close();
				await open();
			}),
		transitionClose: () => enqueue(close),
		transitionOpen: () => enqueue(open),
		transitionShowClosed: () => enqueue(close),
		transitionShowVeil: () => enqueue(close),
	});
</script>

<Container zIndex={CURTAIN_Z} alpha={fade.current}>
	{#if shut}
		<Rectangle width={canvas.width} height={canvas.height} backgroundColor={0x000000} />
	{/if}
</Container>
