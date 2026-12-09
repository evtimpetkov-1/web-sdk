<script lang="ts">
	/**
	 * THE VILLAGE IS ALIVE (Evtim, 2026-12-09: "Next step is Village animation: chimney smoke, lit windows, snowfall,
	 * the street lamp"; "the background is too static" is the reviewers' most frequent note on our games). Drawn OVER
	 * the painting, which itself never moves and is not repainted (his rule: a background's life is light, glints,
	 * smoke and dust, not a moving painting); every place is measured off the painting (game/villageLife.ts, written
	 * by art-review/christmas-plinko/village_life_2026-12-09/build_village_life.py):
	 * - SNOW falls over the whole screen in three depths (small and slow far away, large and soft close by), leaning
	 *   with one shared wind that rises and drops; `front` = a few large soft flakes for a second mount IN FRONT of
	 *   the board.
	 * - CHIMNEY SMOKE: soft puffs leave each chimney, rise, widen, lean with the wind and thin out.
	 * - WINDOWS glow like rooms with a fire: each breathes at its own pace and flickers; now and then someone walks
	 *   past a window and it dims for a moment.
	 * - THE STREET LAMP: a halo and a hot core that flicker like a flame, sometimes guttering, and the pool of its
	 *   light on the snow following it.
	 * - THE SKY: the stars twinkle, each on its own, the moon's halo breathes, a shooting star crosses now and then.
	 * Two ParticleContainers on the code-drawn glow (fx/glow.png): one additive (light), one normal (smoke, snow).
	 * Mounted ONCE (pixi-svelte's Particles never removes its ticker callback), so it serves both paintings: the
	 * pools hold the larger painting's counts and `view` says which painting is up and how it is laid on the canvas.
	 * prefers-reduced-motion: the lights stand still, no snow, no smoke.
	 */
	import { ParticleContainer, Particles } from 'pixi-svelte';
	import type { Particle } from 'pixi.js';

	import { VILLAGE_LIFE } from '../game/villageLife';
	import { VILLAGE_LIFE_ON } from '../game/constants';

	type View = { plate: keyof typeof VILLAGE_LIFE; scale: number; width: number; height: number };
	/** `front`: only the nearest snowflakes (a second mount, over the board) */
	type Props = { view: () => View; front?: boolean };
	const props: Props = $props();

	// Pixi 8.8's Particle reads a NUMBER tint as blue-green-red (memory project_pixi_particle_tint_bgr)
	const bgr = (rgb: number) => ((rgb & 0xff) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 0xff);
	const TEX = 128;
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	const fast = typeof location !== 'undefined' && new URLSearchParams(location.search).get('ambient') === 'fast' ? 4 : 1;
	const plates = Object.values(VILLAGE_LIFE);
	const most = (count: (plate: (typeof plates)[number]) => number) => Math.max(...plates.map(count));

	// ------------------------------------------------------------------ the wind: one value for snow and smoke
	let clock = 0;
	let last = 0;
	const wind = () => 0.35 + 0.45 * Math.sin(clock * 0.11) + 0.3 * Math.sin(clock * 0.29 + 1.7);
	const tick = () => {
		const now = performance.now();
		const dt = Math.min(0.1, (now - (last || now)) / 1000) * fast;
		last = now;
		clock += dt;
		return dt;
	};

	// ------------------------------------------------------------------ light (additive)
	const WINDOWS = most((p) => p.windows.length);
	const STARS = most((p) => p.stars.length);
	const TRAIL = 9;
	// lamp halo, lamp core, pool, moon, then the windows, the stars, the shooting star's trail
	const LIGHTS = 4 + WINDOWS + STARS + TRAIL;
	const seeds = Array.from({ length: LIGHTS }, () => ({ phase: Math.random() * 6.28, speed: 0.6 + Math.random() * 1.2, dimAt: 6 + Math.random() * 18, flick: 0 }));
	let gutterAt = 5 + Math.random() * 9;
	let gutter = 0;
	let shootAt = 6 + Math.random() * 10;
	let shoot: null | { x0: number; y0: number; x1: number; y1: number; born: number } = null;

	const initLights = (particles: Particle[]) => {
		for (const particle of particles) {
			particle.anchorX = particle.anchorY = 0.5;
			particle.alpha = 0;
		}
	};
	const put = (particle: Particle, x: number, y: number, w: number, h: number, alpha: number, tint: number) => {
		particle.x = x;
		particle.y = y;
		particle.scaleX = w / TEX;
		particle.scaleY = h / TEX;
		particle.alpha = Math.max(0, Math.min(1, alpha));
		particle.tint = bgr(tint);
	};
	const updateLights = (particles: Particle[]) => {
		tick();
		const view = props.view();
		const plate = VILLAGE_LIFE[view.plate];
		const s = view.scale;
		const at = (point: { x: number; y: number }) => ({ x: view.width / 2 + (point.x - plate.width / 2) * s, y: view.height / 2 + (point.y - plate.height / 2) * s });
		const t = still ? 0 : clock;

		// the lamp: a flame's unsteady light; it gutters every few seconds
		if (!still && clock > gutterAt) {
			gutter = 1;
			gutterAt = clock + 5 + Math.random() * 11;
		}
		gutter = Math.max(0, gutter - 0.045 * fast);
		const flame = 0.86 + 0.07 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 13.1 + 1) - 0.38 * gutter * (0.5 + 0.5 * Math.sin(t * 41));
		const lamp = at(plate.lamp);
		const lw = plate.lamp.w * s;
		put(particles[0], lamp.x, lamp.y, lw * 11, lw * 11, 0.34 * flame, 0xffb04a);
		put(particles[1], lamp.x, lamp.y, lw * 3.2, lw * 3.2, 0.5 * flame, 0xffe2a8);
		const pool = at(plate.pool);
		put(particles[2], pool.x, pool.y, lw * 13, lw * 3.6, 0.2 * flame, 0xffb86a);
		const moon = at(plate.moon);
		const mr = plate.moon.r * s;
		put(particles[3], moon.x, moon.y, mr * 8.5, mr * 8.5, 0.15 + 0.04 * Math.sin(t * 0.45), 0xbcd4ff);

		// the windows: a fire inside (slow breath + quick flicker); someone passes now and then
		for (let i = 0; i < WINDOWS; i++) {
			const particle = particles[4 + i];
			const window = plate.windows[i];
			if (!window) {
				particle.alpha = 0;
				continue;
			}
			const seed = seeds[4 + i];
			if (!still && clock > seed.dimAt) {
				seed.flick = 1;
				seed.dimAt = clock + 9 + Math.random() * 22;
			}
			seed.flick = Math.max(0, seed.flick - 0.03 * fast);
			const pass = Math.sin(Math.min(1, seed.flick * 1.2) * Math.PI);
			const fire = 0.3 + 0.07 * Math.sin(t * seed.speed + seed.phase) + 0.04 * Math.sin(t * seed.speed * 5.3 + seed.phase * 2) - 0.2 * pass;
			const p = at(window);
			const size = Math.max(window.w, window.h) * s * 3.6;
			put(particle, p.x, p.y, size, size, fire, 0xffaa3c);
		}

		// the stars: each twinkles on its own; the four-point ones (the first three) flare larger
		for (let i = 0; i < STARS; i++) {
			const particle = particles[4 + WINDOWS + i];
			const star = plate.stars[i];
			if (!star) {
				particle.alpha = 0;
				continue;
			}
			const seed = seeds[4 + WINDOWS + i];
			const twinkle = Math.pow(Math.max(0, Math.sin(t * seed.speed * 0.9 + seed.phase)), 4);
			const p = at(star);
			const size = Math.max(16, star.size * (i < 3 ? 3.4 : 4.2)) * s * (0.8 + 0.5 * twinkle);
			put(particle, p.x, p.y, size, size, still ? 0.2 : (i < 3 ? 0.55 : 0.75) * twinkle, 0xe6efff);
		}

		// a shooting star, high in the sky, now and then
		if (!still && !shoot && clock > shootAt) {
			const x0 = plate.width * (0.12 + Math.random() * 0.6);
			const y0 = plate.height * (0.03 + Math.random() * 0.1);
			const length = plate.width * (0.1 + Math.random() * 0.08);
			const side = Math.random() < 0.5 ? -1 : 1;
			shoot = { x0, y0, x1: x0 + side * length, y1: y0 + length * 0.42, born: clock };
			shootAt = clock + 11 + Math.random() * 17;
		}
		for (let i = 0; i < TRAIL; i++) {
			const particle = particles[4 + WINDOWS + STARS + i];
			if (!shoot) {
				particle.alpha = 0;
				continue;
			}
			const q = (clock - shoot.born) / 0.75 - i * 0.035;
			if (q < 0 || q > 1) {
				particle.alpha = 0;
				continue;
			}
			const p = at({ x: shoot.x0 + (shoot.x1 - shoot.x0) * q, y: shoot.y0 + (shoot.y1 - shoot.y0) * q });
			const size = (26 - i * 2.2) * s * (plate.width / 3072) * 1.6;
			put(particle, p.x, p.y, size, size, (1 - i / TRAIL) * Math.sin(q * Math.PI) * 0.9, 0xffffff);
		}
		if (shoot && clock - shoot.born > 1.2) shoot = null;
	};

	// ------------------------------------------------------------------ smoke and snow (normal blend)
	const CHIMNEYS = most((p) => p.chimneys.length);
	const PUFFS = 13;
	const SNOW = props.front ? [0, 0, 14] : [100, 64, 22];
	const SMOKE = props.front ? 0 : CHIMNEYS * PUFFS;
	const FLAKES = SNOW[0] + SNOW[1] + SNOW[2];
	const puffLife = 7;
	const puffs = Array.from({ length: SMOKE }, (_, i) => ({ age: ((i % PUFFS) / PUFFS) * puffLife, x: 0, curl: Math.random() * 6.28, grow: 0.8 + Math.random() * 0.5 }));
	/** layer: 0 far, 1 mid, 2 near; x, y in 0..1 of the screen */
	const LAYER = [
		{ size: 0.0048, fall: 0.045, drift: 0.012, alpha: 0.55 },
		{ size: 0.0085, fall: 0.075, drift: 0.022, alpha: 0.72 },
		{ size: 0.019, fall: 0.125, drift: 0.04, alpha: 0.3 },
	];
	const flakes = Array.from({ length: FLAKES }, (_, i) => {
		const layer = i < SNOW[0] ? 0 : i < SNOW[0] + SNOW[1] ? 1 : 2;
		return { layer, x: Math.random(), y: Math.random(), phase: Math.random() * 6.28, vary: 0.75 + Math.random() * 0.5 };
	});
	let lastSoft = 0;
	const updateSoft = (particles: Particle[]) => {
		// (the light pass ticks the clock; a front mount has no light pass of its own)
		const now = performance.now();
		const dt = still ? 0 : Math.min(0.1, (now - (lastSoft || now)) / 1000) * fast;
		lastSoft = now;
		if (props.front) clock += dt;
		const view = props.view();
		const plate = VILLAGE_LIFE[view.plate];
		const s = view.scale;
		const blow = wind();

		// smoke: a puff rises fast at first, then drifts off with the wind as it widens and thins
		for (let i = 0; i < SMOKE; i++) {
			const particle = particles[i];
			const chimney = plate.chimneys[Math.floor(i / PUFFS)];
			if (!chimney || still) {
				particle.alpha = 0;
				continue;
			}
			const puff = puffs[i];
			puff.age += dt;
			if (puff.age > puffLife) {
				puff.age -= puffLife;
				puff.x = 0;
				puff.curl = Math.random() * 6.28;
			}
			const q = Math.min(1, puff.age / puffLife);
			puff.x += (0.55 + blow) * chimney.w * 0.34 * dt * (0.3 + q);
			const rise = chimney.w * 5.2 * (1 - Math.pow(1 - q, 1.8));
			const x = view.width / 2 + (chimney.x + puff.x + Math.sin(puff.age * 1.1 + puff.curl) * chimney.w * 0.22 * q - plate.width / 2) * s;
			const y = view.height / 2 + (chimney.y - rise - plate.height / 2) * s;
			const size = chimney.w * (0.9 + 3.6 * q) * puff.grow * s;
			particle.x = x;
			particle.y = y;
			particle.scaleX = particle.scaleY = size / TEX;
			particle.alpha = 0.3 * Math.pow(Math.sin(Math.min(1, q * 1.15) * Math.PI), 0.7);
		}

		// snow
		const unit = Math.min(view.width, view.height);
		for (let i = 0; i < FLAKES; i++) {
			const particle = particles[SMOKE + i];
			const flake = flakes[i];
			const layer = LAYER[flake.layer];
			flake.y += layer.fall * flake.vary * dt;
			flake.x += (blow * layer.drift + Math.sin(clock * 0.9 + flake.phase) * 0.006) * dt * (view.height / view.width);
			if (flake.y > 1.04) {
				flake.y = -0.04;
				flake.x = Math.random();
			}
			if (flake.x > 1.05) flake.x -= 1.1;
			if (flake.x < -0.05) flake.x += 1.1;
			particle.x = flake.x * view.width;
			particle.y = flake.y * view.height;
			particle.scaleX = particle.scaleY = (layer.size * flake.vary * unit) / TEX;
			particle.alpha = still ? 0 : layer.alpha * (props.front ? 0.8 : 1);
		}
	};
	const initSoft = (particles: Particle[]) => {
		particles.forEach((particle, i) => {
			particle.anchorX = particle.anchorY = 0.5;
			particle.alpha = 0;
			particle.tint = bgr(i < SMOKE ? 0xcdd6ee : 0xffffff);
		});
	};
</script>

{#if VILLAGE_LIFE_ON}
	{#if !props.front}
		<ParticleContainer blendMode="add">
			<Particles key="pkGlow" size={LIGHTS} init={initLights} update={updateLights} />
		</ParticleContainer>
	{/if}
	<ParticleContainer>
		<Particles key="pkGlow" size={SMOKE + FLAKES} init={initSoft} update={updateSoft} />
	</ParticleContainer>
{/if}
