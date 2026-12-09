<script lang="ts" module>
	/** a rocket: from (x0, y0) up to (x1, y1) in `ms`, starting at `born` (may lie in the future), then a burst */
	export type Shell = { x0: number; y0: number; x1: number; y1: number; born: number; ms: number; color: number; second: number; count: number; power: number; willow: boolean; done?: boolean };
	/** what the board hands over (not reactive: read on the Pixi ticker) */
	export type FireworkCues = { shells: Shell[] };
</script>

<script lang="ts">
	/**
	 * FIREWORKS over the tree for a ball that lands in a yellow, orange or red present (Evtim, 2026-12-09: "we should do
	 * some celebration if we land a ball in the orange or red, right now there are some confetti, but these are not enough
	 * ... some bigger confetti and some fireworks"). The board decides how many rockets a landing gets and where
	 * (PlinkoBoard `celebrate`); here each rocket climbs with a trail of sparks and bursts into a round of glowing sparks
	 * in its two colours, which slow, sink and flicker out; a `willow` burst hangs and droops. One additive
	 * ParticleContainer on the code-drawn glow (fx/glow.png), stepped on the Pixi ticker: no Svelte state per spark.
	 * Board units, inside PlinkoBoard's container. Nothing under prefers-reduced-motion.
	 */
	import { ParticleContainer, Particles } from 'pixi-svelte';
	import type { Particle } from 'pixi.js';

	type Props = { cues: FireworkCues };
	const props: Props = $props();

	// Pixi 8.8's Particle reads a NUMBER tint as blue-green-red (memory project_pixi_particle_tint_bgr)
	const bgr = (rgb: number) => ((rgb & 0xff) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 0xff);
	const TEX = 128;
	const POOL = 2200;
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

	type Spark = { x: number; y: number; vx: number; vy: number; born: number; life: number; size: number; color: number; drag: number; gravity: number; flicker: number; trail?: boolean };
	let sparks: Spark[] = [];
	let last = 0;

	const add = (spark: Spark) => {
		if (sparks.length < POOL) sparks.push(spark);
	};
	const burst = (shell: Shell, now: number) => {
		// the flash, then the round of sparks: most on the rim of the ball of fire, some inside it
		add({ x: shell.x1, y: shell.y1, vx: 0, vy: 0, born: now, life: 260, size: shell.power * 0.85, color: 0xffffff, drag: 0, gravity: 0, flicker: 0 });
		add({ x: shell.x1, y: shell.y1, vx: 0, vy: 0, born: now, life: 520, size: shell.power * 0.6, color: shell.color, drag: 0, gravity: 0, flicker: 0 });
		for (let i = 0; i < shell.count; i++) {
			const angle = (i / shell.count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
			const rim = Math.random() < 0.7;
			const speed = shell.power * (rim ? 0.86 + Math.random() * 0.2 : 0.25 + Math.random() * 0.5);
			add({
				x: shell.x1,
				y: shell.y1,
				vx: Math.cos(angle) * speed,
				vy: Math.sin(angle) * speed,
				born: now,
				life: (shell.willow ? 1500 : 950) + Math.random() * 450,
				size: 30 + Math.random() * 14,
				color: rim ? shell.color : shell.second,
				trail: rim,
				drag: shell.willow ? 1.5 : 2.3,
				gravity: shell.willow ? 150 : 70,
				flicker: Math.random() * 6,
			});
		}
	};

	const init = (particles: Particle[]) => {
		for (const particle of particles) {
			particle.anchorX = particle.anchorY = 0.5;
			particle.alpha = 0;
		}
	};
	const update = (particles: Particle[]) => {
		const now = performance.now();
		// by the clock, in small steps: a slow frame moves the sparks as far as the time that passed (they live by the clock)
		const dt = Math.min(0.5, (now - (last || now)) / 1000);
		const steps = Math.max(1, Math.ceil(dt / 0.034));
		const h = dt / steps;
		last = now;
		const { shells } = props.cues;
		if (still) shells.length = 0;
		for (const shell of shells) {
			if (now < shell.born) continue;
			const t = (now - shell.born) / shell.ms;
			if (t >= 1) {
				shell.done = true;
				burst(shell, now);
				continue;
			}
			// the rocket's head and the sparks it sheds on the way up (it slows as it climbs)
			const e = 1 - (1 - t) * (1 - t);
			const x = shell.x0 + (shell.x1 - shell.x0) * e + Math.sin(t * 9 + shell.born) * 3;
			const y = shell.y0 + (shell.y1 - shell.y0) * e;
			add({ x, y, vx: 0, vy: 0, born: now, life: 60, size: 26, color: 0xfff3c4, drag: 0, gravity: 0, flicker: 0 });
			add({ x, y, vx: (Math.random() - 0.5) * 50, vy: 60 + Math.random() * 80, born: now, life: 260 + Math.random() * 200, size: 9 + Math.random() * 5, color: 0xffc65a, drag: 1, gravity: 200, flicker: 0 });
		}
		if (shells.some((shell) => shell.done)) props.cues.shells = shells.filter((shell) => !shell.done);

		let live = 0;
		const trails: Spark[] = [];
		for (const spark of sparks) {
			const k = 1 - (now - spark.born) / spark.life;
			if (k <= 0) continue;
			for (let n = 0; n < steps; n++) {
				spark.vx *= 1 - spark.drag * h;
				spark.vy = spark.vy * (1 - spark.drag * h) + spark.gravity * h;
				spark.x += spark.vx * h;
				spark.y += spark.vy * h;
			}
			// a spark of the rim draws a line of light behind it while it is fast
			if (spark.trail && k > 0.45 && Math.random() < 0.5) {
				trails.push({ x: spark.x, y: spark.y, vx: 0, vy: 0, born: now, life: 230 + Math.random() * 120, size: spark.size * 0.5, color: spark.color, drag: 0, gravity: 40, flicker: 0 });
			}
			sparks[live] = spark;
			const particle = particles[live++];
			// bright for most of its life, then it flickers out
			const twinkle = spark.flicker && k < 0.45 ? 0.55 + 0.45 * Math.sin(now / 38 + spark.flicker) : 1;
			particle.x = spark.x;
			particle.y = spark.y;
			particle.tint = bgr(spark.color);
			particle.alpha = Math.min(1, k * 2.2) * twinkle;
			particle.scaleX = particle.scaleY = (spark.size * (0.55 + 0.45 * k)) / TEX;
		}
		for (let i = live; i < sparks.length && i < POOL; i++) particles[i].alpha = 0;
		sparks.length = live;
		// shown from the next frame on
		for (const trail of trails) add(trail);
	};
</script>

<ParticleContainer blendMode="add">
	<Particles key="pkGlow" size={POOL} {init} {update} />
</ParticleContainer>
