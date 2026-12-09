<script lang="ts">
	/**
	 * The DROP button's face (Evtim, 2026-12-08: swap this game's Spin "with something else"; DROP_BUTTON in
	 * constants.ts). Handed to the generic bar as its `spinFace`, so it sits inside Spin's dark disc in place of
	 * the turning arrows and the stop square: the game's own snowball over a down arrow in the risk's colour
	 * (the bar's `spinTone` sets --spin-rim). On every drop asked for (stateGame.dropCount) the snowball falls out
	 * through the bottom of the disc and a fresh one drops in from the top. HTML, no Pixi.
	 */
	import { backOut, cubicIn } from 'svelte/easing';

	import assets from '../game/assets';
	import { getContext } from '../game/context';

	const context = getContext();
	const count = $derived(context.stateGame.dropCount);
	const snowball = assets.pkSnowball.src;

	// % of the ball's own size, so it works at every bar size
	const leave = () => ({
		duration: 240,
		easing: cubicIn,
		css: (t: number) => `transform: translateY(${(1 - t) * 120}%) scale(${0.75 + 0.25 * t}); opacity: ${0.4 + 0.6 * t}`,
	});
	const arrive = () => ({
		delay: 70,
		duration: 300,
		easing: backOut,
		css: (t: number) => `transform: translateY(${(t - 1) * 110}%) scale(${0.7 + 0.3 * t}); opacity: ${Math.min(1, t * 2)}`,
	});
</script>

<span class="face" aria-hidden="true">
	{#key count}
		<img class="ball" src={snowball} alt="" draggable="false" in:arrive out:leave />
	{/key}
	<svg class="arrow" viewBox="0 0 24 14">
		<path d="M3 3 L12 11 L21 3" />
	</svg>
</span>

<style lang="scss">
	.face {
		position: absolute;
		inset: 7%;
		border-radius: 50%;
		overflow: hidden;
		pointer-events: none;
	}

	.ball {
		position: absolute;
		left: 23%;
		top: 12%;
		width: 54%;
		height: 54%;
		user-select: none;
		filter: drop-shadow(0 6% 8% rgba(0, 0, 0, 0.45));
	}

	.arrow {
		position: absolute;
		left: 50%;
		bottom: 9%;
		width: 26%;
		transform: translateX(-50%);
		overflow: visible;
		animation: nudge 1.8s ease-in-out infinite;

		path {
			fill: none;
			stroke: var(--spin-rim, #ffffff);
			stroke-width: 3.6;
			stroke-linecap: round;
			stroke-linejoin: round;
		}
	}

	@keyframes nudge {
		0%,
		60%,
		100% {
			transform: translateX(-50%) translateY(0);
		}
		75% {
			transform: translateX(-50%) translateY(22%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.arrow {
			animation: none;
		}
	}
</style>
