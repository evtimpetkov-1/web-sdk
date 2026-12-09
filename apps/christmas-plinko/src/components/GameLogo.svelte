<script lang="ts">
	/**
	 * THE LOGO, gently alive (Evtim, 2026-12-09: "Ideally we can animate the logo somehow, subtle gentle animation,
	 * nothing crazy"): it floats a little up and down, leans a degree to each side, a warm glow behind it breathes,
	 * and small glints of light come and go on the star's points and letters, one at a time. Used on the board and on
	 * the intro. prefers-reduced-motion: still. `x`, `y` = its centre, `width` its width, in the parent's units.
	 */
	import { onMount } from 'svelte';
	import { Container, Graphics, Sprite } from 'pixi-svelte';

	import { LOGO } from '../game/constants';

	type Props = { x: number; y: number; width: number };
	const props: Props = $props();

	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	let t = $state(0);
	onMount(() => {
		if (still) return;
		let raf = 0;
		const start = performance.now();
		const loop = (now: number) => {
			// (a frame's timestamp can be a moment EARLIER than performance.now() at mount: never below 0, or the glint's
			// spot is looked up at index -1)
			t = Math.max(0, (now - start) / 1000);
			raf = requestAnimationFrame(loop);
		};
		raf = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(raf);
	});

	const height = $derived(props.width / LOGO.ratio);
	// where the glints appear, as shares of the logo's width and height from its centre: the star's top point, its
	// two shoulders, the P of PLINKO, the X of the ribbon
	const SPOTS = [
		[0.02, -0.43],
		[-0.4, -0.12],
		[0.4, -0.13],
		[-0.21, 0.03],
		[0.28, 0.29],
	];
	const EVERY = 1.7; // seconds from one glint to the next
	const spot = $derived(SPOTS[Math.floor(t / EVERY) % SPOTS.length]);
	/** 0 -> 1 -> 0 over the first 0.9 s of each turn */
	const glint = $derived(still ? 0 : Math.sin(Math.min(1, ((t % EVERY) / 0.9)) * Math.PI));
	const drawGlint = (graphics: import('pixi.js').Graphics) => {
		if (glint <= 0.01) return;
		const r = props.width * 0.075 * glint;
		const w = r * 0.13;
		graphics.poly([0, -r, w, 0, 0, r, -w, 0]).fill({ color: 0xffffff, alpha: 0.95 * glint });
		graphics.poly([-r, 0, 0, w, r, 0, 0, -w]).fill({ color: 0xffffff, alpha: 0.95 * glint });
		graphics.circle(0, 0, r * 0.3).fill({ color: 0xfff3c0, alpha: 0.7 * glint });
	};
</script>

<Container x={props.x} y={props.y + Math.sin(t * 1.15) * height * 0.014} rotation={Math.sin(t * 0.8 + 0.6) * 0.016}>
	<Sprite key="pkGlow" anchor={0.5} width={props.width * 1.5} height={height * 1.5} tint={0xffb640} alpha={0.2 + 0.07 * Math.sin(t * 1.4)} blendMode="add" />
	<Sprite key="pkLogo" anchor={0.5} width={props.width * (1 + 0.008 * Math.sin(t * 1.4))} height={height * (1 + 0.008 * Math.sin(t * 1.4))} />
	<Container x={spot[0] * props.width} y={spot[1] * height} rotation={t * 0.6}>
		<Graphics draw={drawGlint} blendMode="add" />
	</Container>
</Container>
