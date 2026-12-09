<script lang="ts" module>
	/** what the board tells the lights: pins touched (key `${row}:${offset}` -> when) and chases to run (start times) */
	export type PinLightCues = { flashes: Map<string, number>; chases: number[] };
</script>

<script lang="ts">
	/**
	 * THE PINS ARE THE TREE'S LIGHTS (Evtim, 2026-12-08: "the pins should act a bit like glowing lamps"). Each pin has
	 * a soft halo and a hot core in its own colour (gold, or the multiplier pin's red / green / purple), added over
	 * it: they breathe slowly out of step, now and then one flares and fades like a bulb that twinkles, every
	 * CHASE_EVERY s a band of light runs down the tree row by row like a light string chasing (and at once on a
	 * landing of 10x or more: `cues.chases`), and a pin a ball touches flashes and swells (`cues.flashes`).
	 * One additive ParticleContainer on one code-drawn glow (fx/glow.png), stepped on the Pixi ticker: no Svelte
	 * state per light. Mounted once with the board (pixi-svelte's Particles never removes its ticker callback).
	 * Board units, inside PlinkoBoard's container.
	 */
	import { ParticleContainer, Particles } from 'pixi-svelte';
	import type { Particle } from 'pixi.js';

	import config from '../game/config';
	import { FIRST_ROW_Y, MULT_PIN_SIZE, PEG_GAP, PIN_LIGHTS, PIN_SIZE, ROW_H } from '../game/constants';

	/** `pins`: the board's multiplier pins (0-based row, offset from the centre, `base` = the pin's own x2 / x3 / x5, whose
	 *  colour its light takes); read once, so PlinkoBoard mounts this again when the risk changes */
	type Props = { cues: PinLightCues; pins: { row: number; x: number; base: number }[] };
	const props: Props = $props();

	// Pixi 8.8's Particle reads a NUMBER tint as blue-green-red (memory project_pixi_particle_tint_bgr)
	const bgr = (rgb: number) => ((rgb & 0xff) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 0xff);
	const TEX = 128;

	type Light = { key: string; row: number; x: number; y: number; size: number; halo: number; core: number; phase: number; speed: number; twinkle: number; twinkleAt: number };
	const lights: Light[] = [];
	const rows = config.rows;
	for (let row = 0; row < rows; row++) {
		for (let j = 0; j < row + 3; j++) {
			const off = j - (row + 2) / 2;
			const pin = props.pins.find((p) => p.row === row && p.x === off);
			const tone = pin ? PIN_LIGHTS.tones[pin.base] : undefined;
			lights.push({
				key: `${row}:${off}`,
				row,
				x: off * PEG_GAP,
				y: FIRST_ROW_Y + row * ROW_H,
				size: pin ? MULT_PIN_SIZE : PIN_SIZE,
				halo: tone?.halo ?? PIN_LIGHTS.gold.halo,
				core: tone?.core ?? PIN_LIGHTS.gold.core,
				phase: Math.random() * Math.PI * 2,
				speed: 0.6 + Math.random() * 0.9,
				twinkle: 0,
				twinkleAt: 0,
			});
		}
	}
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	let nextChase = performance.now() + PIN_LIGHTS.chaseEvery * 1000 * 0.5;

	const init = (particles: Particle[]) => {
		lights.forEach((light, i) => {
			for (const [p, color] of [
				[particles[i * 2], light.halo],
				[particles[i * 2 + 1], light.core],
			] as const) {
				p.anchorX = p.anchorY = 0.5;
				p.x = light.x;
				p.y = light.y;
				p.tint = bgr(color);
				p.alpha = 0;
			}
		});
	};

	/** a band of light running down the rows: 0..1 for this row at this time */
	const chaseLevel = (row: number, now: number) => {
		let level = 0;
		for (const start of props.cues.chases) {
			const head = (now - start) / PIN_LIGHTS.chaseRowMs; // the row the band is on
			const d = head - row;
			if (d > -1 && d < 3) level = Math.max(level, d < 0 ? 1 + d : 1 - d / 3);
		}
		return level;
	};

	const update = (particles: Particle[]) => {
		const now = performance.now();
		const t = now / 1000;
		if (!still) {
			if (now > nextChase) {
				props.cues.chases.push(now);
				nextChase = now + PIN_LIGHTS.chaseEvery * 1000 * (0.8 + Math.random() * 0.4);
			}
			// a few random bulbs twinkle every second
			if (Math.random() < PIN_LIGHTS.twinklesPerSecond / 60) {
				const light = lights[Math.floor(Math.random() * lights.length)];
				light.twinkleAt = now;
			}
		}
		const chaseSpan = (rows + 4) * PIN_LIGHTS.chaseRowMs;
		props.cues.chases = props.cues.chases.filter((start) => now - start < chaseSpan);
		for (const [key, at] of props.cues.flashes) if (now - at > PIN_LIGHTS.flashMs) props.cues.flashes.delete(key);

		lights.forEach((light, i) => {
			const breathe = still ? 0.6 : 0.5 + 0.22 * Math.sin(t * light.speed + light.phase);
			const tw = light.twinkleAt ? Math.max(0, 1 - (now - light.twinkleAt) / 650) : 0;
			const twinkle = tw > 0 ? Math.sin(Math.min(1, (1 - tw) * 6) * Math.PI * 0.5) * tw : 0;
			const chase = still ? 0 : chaseLevel(light.row, now);
			const hitAt = props.cues.flashes.get(light.key);
			const hit = hitAt === undefined ? 0 : Math.max(0, 1 - (now - hitAt) / PIN_LIGHTS.flashMs);
			const level = Math.min(1.6, breathe + 0.6 * twinkle + 0.55 * chase + 1.1 * hit);
			const halo = particles[i * 2];
			const core = particles[i * 2 + 1];
			const haloSize = light.size * PIN_LIGHTS.haloScale * (1 + 0.25 * chase + 0.6 * hit);
			halo.scaleX = halo.scaleY = haloSize / TEX;
			halo.alpha = Math.min(1, PIN_LIGHTS.haloAlpha * level);
			const coreSize = light.size * PIN_LIGHTS.coreScale * (1 + 0.35 * hit);
			core.scaleX = core.scaleY = coreSize / TEX;
			core.alpha = Math.min(1, PIN_LIGHTS.coreAlpha * level);
		});
	};
</script>

<ParticleContainer blendMode="add">
	<Particles key="pkGlow" size={lights.length * 2} {init} {update} />
</ParticleContainer>
