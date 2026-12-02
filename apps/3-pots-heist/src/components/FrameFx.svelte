<script lang="ts" module>
	export type EmitterEventFrameFx =
		/**
		 * the reel frame answers a moment of the round: `win` a ways win starts (gold), `collect` Coin values
		 * start for a Collect (the Collect's purple), `pots` a pot symbol leaves for its bag (warm white)
		 */
		{ type: 'frameFx'; kind: 'win' | 'collect' | 'pots' };
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';

	import { Container, ParticleContainer, Particles, PixiRectangle, Sprite, Texture } from 'pixi-svelte';
	import type { Particle } from 'pixi.js';

	import { getContext } from '../game/context';
	import { EXPAND_HEIGHT, FRAME_BOX, FRAME6_BOX, FRAME_UNIT } from '../game/constants';
	import { FRAME_ART } from '../game/heistArt';
	import { frameKick, stageProgress } from '../game/stateGame.svelte';

	/**
	 * The reel frame does something when the round does (Evtim, 2026-12-02: "we should animate the reelsframe
	 * in base game/free spins somehow - it should do something on start of win and on start of flying symbol
	 * toward bags or coin collection"). On the steel border, nothing redrawn:
	 * - the steel FLASHES in the moment's colour (the border art again, additive) and takes a small KICK
	 *   (stateGame frameKick: BoardFrame swells its border a little and lets it ring back)
	 * - two LIGHTS RACE along the steel: a full lap each from opposite corners for a win (clockwise) and for a
	 *   collect (the other way); for a pot symbol both leave the bottom's middle, climb the sides and meet on
	 *   the top bar, under the bags
	 * - the corner plates GLINT
	 * Board-local units; the lights are particles on the scene's light atlas (phSceneFx). Skipped under
	 * prefers-reduced-motion except the flash.
	 */
	const context = getContext();
	const COLOUR = { win: 0xffd24a, collect: 0xd65cff, pots: 0xfff0b0 } as const;
	const still = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

	// the steel's centre line, board-local (frame.png: the bars are 24-59 px and 832-865 px, the rails as wide)
	const cells = FRAME_ART.cells;
	const LINE = {
		left: FRAME_BOX.x + cells.x / 2 / FRAME_UNIT,
		right: FRAME_BOX.x + (cells.x + cells.width + (FRAME_ART.width - cells.x - cells.width) / 2) / FRAME_UNIT,
		top: FRAME_BOX.y + (FRAME_ART.bar.steelTop + FRAME_ART.bar.steelBottom) / 2 / FRAME_UNIT,
		bottom: FRAME_BOX.y + (848 + FRAME_ART.rise) / FRAME_UNIT,
	};
	const grown = $derived(stageProgress.expand.current >= 1);
	const top = () => LINE.top - EXPAND_HEIGHT * stageProgress.expand.current;

	const flash = new Tween(0);
	let tint = $state<number>(COLOUR.win);

	// ---- the racing lights and the corner glints: particles
	const CELL = 128;
	const [GLOW, STAR, , STREAK] = [0, 1, 2, 3];
	const RUNNERS = 2;
	const TAIL = 5;
	const CORNERS = 4;
	const SIZE = RUNNERS * (TAIL + 1) + CORNERS;
	const bgr = (rgb: number) => ((rgb & 0xff) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 0xff);
	type Run = { kind: 'win' | 'collect' | 'pots'; age: number; life: number };
	let run: Run | undefined;
	let last = 0;
	let textures: Texture[] = [];

	// a point on the steel's centre line: `s` in laps, clockwise from the top-left corner; and its heading
	const along = (s: number) => {
		const y0 = top();
		const w = LINE.right - LINE.left;
		const h = LINE.bottom - y0;
		let d = (((s % 1) + 1) % 1) * 2 * (w + h);
		if (d < w) return { x: LINE.left + d, y: y0, angle: 0 };
		d -= w;
		if (d < h) return { x: LINE.right, y: y0 + d, angle: Math.PI / 2 };
		d -= h;
		if (d < w) return { x: LINE.right - d, y: LINE.bottom, angle: Math.PI };
		d -= w;
		return { x: LINE.left, y: LINE.bottom - d, angle: -Math.PI / 2 };
	};
	// where on the lap a runner is, `k` 0..1 through its run
	const lapAt = (kind: Run['kind'], runner: number, k: number) => {
		const y0 = top();
		const w = LINE.right - LINE.left;
		const h = LINE.bottom - y0;
		const lap = 2 * (w + h);
		if (kind === 'pots') {
			// from the bottom's middle, up a side each, to the top's middle
			const bottomMid = (w + h + w / 2) / lap;
			const half = 0.5;
			return runner === 0 ? bottomMid + half * k : bottomMid - half * k;
		}
		const start = runner === 0 ? 0 : (w + h) / lap;
		return kind === 'win' ? start + k : start - k;
	};

	context.eventEmitter.subscribeOnMount({
		frameFx: ({ kind }) => {
			tint = COLOUR[kind];
			flash.set(0.85, { duration: 0 });
			flash.set(0, { duration: 520, easing: cubicOut });
			if (still) return;
			frameKick.set(1, { duration: 0 });
			frameKick.set(0, { duration: 420, easing: cubicOut });
			run = { kind, age: 0, life: kind === 'pots' ? 0.55 : 0.8 };
		},
	});

	const init = (particles: Particle[]) => {
		const source = particles[0].texture.source;
		textures = [0, 1, 2, 3].map((i) => new Texture({ source, frame: new PixiRectangle(i * CELL, 0, CELL, CELL) }));
		for (const particle of particles) {
			particle.anchorX = particle.anchorY = 0.5;
			particle.alpha = 0;
		}
	};
	const update = (particles: Particle[]) => {
		const stamp = performance.now();
		const dt = Math.min(0.05, last ? (stamp - last) / 1000 : 0.016);
		last = stamp;
		if (!run) {
			if (particles[0].alpha || particles[SIZE - 1].alpha) for (const particle of particles) particle.alpha = 0;
			return;
		}
		run.age += dt;
		const k = Math.min(1, run.age / run.life);
		const colour = bgr(COLOUR[run.kind]);
		const ease = 1 - (1 - k) ** 2;
		const fade = k < 0.82 ? 1 : (1 - k) / 0.18;
		for (let runner = 0; runner < RUNNERS; runner++) {
			for (let j = 0; j <= TAIL; j++) {
				const p = particles[runner * (TAIL + 1) + j];
				// the tail: the same path a little earlier
				const kk = Math.max(0, ease - j * 0.022);
				const at = along(lapAt(run.kind, runner, kk));
				const head = j === 0;
				p.texture = textures[head ? GLOW : STREAK];
				p.x = at.x;
				p.y = at.y;
				p.rotation = head ? 0 : at.angle;
				p.scaleX = (head ? 62 : 120 - j * 12) / CELL;
				p.scaleY = (head ? 62 : 30 - j * 3) / CELL;
				p.tint = head ? bgr(0xffffff) : colour;
				p.alpha = fade * (head ? 0.95 : 0.7 * (1 - j / (TAIL + 1)));
			}
		}
		// the corner plates glint as the lights set off, one after the other
		const y0 = top();
		const corners = [
			[LINE.left, y0],
			[LINE.right, y0],
			[LINE.right, LINE.bottom],
			[LINE.left, LINE.bottom],
		];
		corners.forEach(([x, y], i) => {
			const p = particles[RUNNERS * (TAIL + 1) + i];
			const u = (run!.age - i * 0.07) / 0.42;
			const pop = u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 0.7;
			p.texture = textures[STAR];
			p.x = x;
			p.y = y;
			p.rotation = 0.6 * u;
			p.scaleX = p.scaleY = (74 * pop) / CELL;
			p.tint = bgr(0xfff6d8);
			p.alpha = pop;
		});
		if (run.age >= run.life + 0.3) run = undefined;
	};
</script>

<!-- the steel's flash: the border art again, additive, in the moment's colour -->
<Container alpha={flash.current}>
	{#if grown}
		<Sprite key="phFrameBorder6" {...FRAME6_BOX} blendMode="add" {tint} />
	{:else if stageProgress.expand.current === 0}
		<Sprite key="phFrameBorder" {...FRAME_BOX} blendMode="add" {tint} />
	{/if}
</Container>
<ParticleContainer blendMode="add">
	<Particles key="phSceneFx" size={SIZE} {init} {update} />
</ParticleContainer>
