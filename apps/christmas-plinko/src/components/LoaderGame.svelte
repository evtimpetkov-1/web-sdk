<script lang="ts">
	/**
	 * The game's own boot loader, from the first frame (no Stake Engine loader: Engine
	 * rule [275]). HTML, so it paints while the Pixi app and every asset load; tied to
	 * the real load (stateApp.loadingProgress / loaded). Placeholder look until the game
	 * has its own: the village painting and his logo, a bar, falling snow.
	 */
	import { fade } from 'svelte/transition';
	import { onMount } from 'svelte';
	import { stateModal } from 'state-shared';

	import { stateApp } from '../game/stateApp';

	// the village the game then shows (its wide painting, the upright one on an upright screen); his first night
	// background, which stood here until 2026-12-09, is parked with the other unused pictures
	const bgImg = new URL('../../assets/plinko/village/wide.webp', import.meta.url).href;
	const bgTallImg = new URL('../../assets/plinko/village/upright.webp', import.meta.url).href;
	const logoImg = new URL('../../assets/plinko/logo.webp', import.meta.url).href;

	let visible = $state(true);
	// the bar holds short of full until the textures are really ready
	const HOLD_SHORT_OF = 96;
	const progress = $derived(stateApp.loaded ? 100 : Math.min(stateApp.loadingProgress, HOLD_SHORT_OF));

	$effect(() => {
		if (!stateApp.loaded) return;
		const timer = setTimeout(() => (visible = false), 320);
		return () => clearTimeout(timer);
	});
	// an error popup must be seen, never hidden behind the loader
	$effect(() => {
		if (stateModal.modal?.name === 'error') visible = false;
	});
	// failsafe: never stay up for good
	onMount(() => {
		const timer = setTimeout(() => (visible = false), 30000);
		return () => clearTimeout(timer);
	});

	const FLAKES = Array.from({ length: 24 }, (_, i) => ({
		left: (i * 37) % 100,
		size: 3 + ((i * 7) % 6),
		delay: (i * 0.73) % 9,
		duration: 7 + ((i * 3) % 6),
	}));
</script>

{#if visible}
	<div class="loader-wrap" style="--bg: url({bgImg}); --bg-tall: url({bgTallImg});" transition:fade={{ duration: 400 }}>
		<div class="vignette"></div>
		{#each FLAKES as flake, i (i)}
			<span
				class="flake"
				style="left: {flake.left}%; width: {flake.size}px; height: {flake.size}px;
				       animation-delay: -{flake.delay}s; animation-duration: {flake.duration}s;"
			></span>
		{/each}
		<div class="lockup">
			<img class="logo" src={logoImg} alt="Christmas Plinko" />
			<div
				class="bar"
				role="progressbar"
				aria-label="Loading"
				aria-valuenow={Math.round(progress)}
				aria-valuemin={0}
				aria-valuemax={100}
			>
				<div class="fill" style="width: {progress}%;"></div>
			</div>
		</div>
	</div>
{/if}

<style>
	.loader-wrap {
		position: absolute;
		inset: 0;
		z-index: 999;
		overflow: hidden;
		background-color: #050b18;
		background-image: var(--bg);
		background-size: cover;
		background-position: center;
		display: flex;
		justify-content: center;
		align-items: center;
	}
	.vignette {
		position: absolute;
		inset: 0;
		background: radial-gradient(ellipse at center, rgba(4, 9, 20, 0.3) 0%, rgba(4, 9, 20, 0.85) 100%);
	}
	.flake {
		position: absolute;
		top: -10px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.8);
		animation: fall linear infinite;
	}
	@keyframes fall {
		to {
			transform: translate3d(30px, 110vh, 0);
		}
	}
	.lockup {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: min(4vh, 28px);
		width: min(80vw, 520px);
	}
	.logo {
		width: min(80vw, 520px);
		filter: drop-shadow(0 6px 18px rgba(0, 0, 0, 0.5));
	}
	.bar {
		width: 100%;
		height: 10px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.12);
		overflow: hidden;
	}
	.fill {
		height: 100%;
		border-radius: 999px;
		background: linear-gradient(90deg, #c8102e, #ffc94a);
		transition: width 0.35s ease-out;
	}
	/* an upright screen: the upright painting (a rule of its own: no nesting in plain CSS, for older browsers) */
	@media (orientation: portrait) {
		.loader-wrap {
			background-image: var(--bg-tall);
		}
	}
</style>
