<script lang="ts">
	import { Container, ParticleContainer, Particles, PixiRectangle, Texture } from 'pixi-svelte';
	import { sceneIsTall } from '../game/scene';
	import type { Particle } from 'pixi.js';

	import { getContext } from '../game/context';
	import { SCENE_LIFE, type SceneLifeArt } from '../game/sceneLife';
	import { SHAKE_PRESETS } from './SceneShake.svelte';

	/**
	 * The two scenes are alive (Evtim, 2026-12-02: "do some background animations of the base game and free
	 * spins backgrounds. Analyze what the backgrounds are containing and animate the elements where and how
	 * appropriate"). Nothing in a painting is cut or moved: light and particles are drawn over it, at places
	 * read off the art (game/sceneLife.ts).
	 * The corridor (base game):
	 * - the caged ALARM LAMP turns: its glow swells and sinks, its red light swings over the wall and lies on
	 *   the wet floor
	 * - the open vault breathes gold light, its bars glint
	 * - dust drifts in the moonlight that falls through the barred window
	 * - what the wet floor mirrors shimmers, and a drop falls on it now and then (a ripple)
	 * Inside the vault (free spins):
	 * - the two blue TUBE LAMPS hum and stutter now and then, their light falling in cones
	 * - the gold piles glow and glint, the diamonds sparkle
	 * - the polished floor shimmers; warm dust rises
	 * - (2026-12-03, Evtim: "create some animations to the free spins background, right now its too static")
	 *   what moves is LARGE and never stops: beams of torch light come in through the vault door and search the
	 *   room (upright cut: the tube lamps' light swings), the door swells with light as a beam turns to the
	 *   viewer; big out-of-focus dust floats near the viewer.
	 *   TURNED DOWN the same day and removed: banknotes drifting down through the air ("they are very very AI and
	 *   not smooth, not realistic") and a slow drift of the painting itself ("background is moving - i dont want
	 *   that"). Do not bring either back
	 * A shake of the board (SceneShake) is answered: the lamps flare or stutter, a handful of glints, the dust
	 * jumps.
	 * One additive ParticleContainer on a six-cell atlas (art-review/3-pots-heist/scene/build_scene_fx.py),
	 * stepped on the Pixi ticker: no Svelte state per particle. Mounted once (Background) and kept:
	 * pixi-svelte's Particles never removes its ticker callback. Drawn in the painting's px about its centre,
	 * inside a container that cover-fits exactly as the painting does. Still under prefers-reduced-motion.
	 */
	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const scene = $derived<'base' | 'free'>(context.stateGame.gameType === 'freegame' ? 'free' : 'base');
	// the same choice Background makes (game/scene.ts)
	const art = $derived(SCENE_LIFE[scene][sceneIsTall(canvas) ? 'tall' : 'wide']);
	const scale = $derived(Math.max(canvas.width / art.width, canvas.height / art.height));

	const CELL = 128;
	const [GLOW, STAR, MOTE, STREAK, RING, CONE, BOKEH] = [0, 1, 2, 3, 4, 5, 6];
	// Pixi 8.8's Particle reads a NUMBER tint as blue-green-red: every tint goes through this
	const bgr = (rgb: number) => ((rgb & 0xff) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 0xff);
	const rand = (a: number, b: number) => a + Math.random() * (b - a);
	const hide = (p: Particle) => {
		p.alpha = 0;
		p.scaleX = p.scaleY = 0;
	};
	const still = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

	// the pool: what each stretch of it is
	const ALARM = 4;
	const TUBES = 4; // two lamps: a cone and a bar each
	const WARM = 5;
	const MIRROR = 8;
	const GLINTS = 14;
	const MOTES = 46;
	const RIPPLES = 4;
	const AT = { alarm: 0, tubes: ALARM, warm: ALARM + TUBES, mirror: ALARM + TUBES + WARM, glints: ALARM + TUBES + WARM + MIRROR };
	const MOTE0 = AT.glints + GLINTS;
	const RIPPLE0 = MOTE0 + MOTES;
	const BEAMS = 3; // two beams and the light they come from
	const BOKEHS = 12;
	const BEAM0 = RIPPLE0 + RIPPLES;
	const BOKEH0 = BEAM0 + BEAMS;
	const SIZE = BOKEH0 + BOKEHS;
	type Speck = { x: number; y: number; vy: number; size: number; phase: number; tint: number; level: number };
	let specks: Speck[] = [];
	/**
	 * What of the painting the canvas shows (the painting is cover-fitted, so on most screens its sides or its top
	 * and bottom are cut off), in the painting's px. What floats in the air is kept inside it: spread over the
	 * whole painting, most of the notes and the dust were off the screen or behind the board, and nothing showed.
	 */
	const view = (now: SceneLifeArt) => {
		const width = Math.min(now.width, canvas.width / scale);
		const height = Math.min(now.height, canvas.height / scale);
		return { left: (now.width - width) / 2, top: (now.height - height) / 2, width, height, wide: canvas.width > canvas.height };
	};
	type Glint = { age: number; life: number; x: number; y: number; size: number; tint: number; spin: number };
	type Mote = { x: number; y: number; vx: number; vy: number; size: number; phase: number; lit: boolean; box: [number, number, number, number] };
	type Ripple = { age: number; life: number; x: number; y: number; reach: number };
	const glints: Glint[] = Array.from({ length: GLINTS }, () => ({ age: 1, life: 0, x: 0, y: 0, size: 0, tint: 0, spin: 0 }));
	const ripples: Ripple[] = Array.from({ length: RIPPLES }, () => ({ age: 1, life: 0, x: 0, y: 0, reach: 0 }));
	let motes: Mote[] = [];
	const tubes = [0, 1].map((i) => ({ phase: i * 1.7, stutter: 0, next: rand(4, 9) }));
	let glintWait = 0;
	let dropWait = 2;
	let jolt = 0;
	let flare = 0;
	let clock = 0;
	let last = 0;
	let shown: SceneLifeArt | undefined;
	let cells: Texture[] = [];

	context.eventEmitter.subscribeOnMount({
		sceneShake: ({ preset }) => {
			const spec = SHAKE_PRESETS[preset] as { trauma?: number; kick?: number };
			jolt = Math.max(jolt, spec.trauma ?? spec.kick ?? 0.3);
		},
	});

	const seed = (now: SceneLifeArt) => {
		shown = now;
		for (const glint of glints) glint.age = glint.life = 0;
		for (const ripple of ripples) ripple.age = ripple.life = 0;
		const whole: [number, number, number, number] = [0, 0, now.width, now.height];
		motes = Array.from({ length: MOTES }, (_, i) => {
			// in the corridor most of the dust that shows is in the moonlight
			const lit = !!now.shaft && i < MOTES * 0.55;
			const box = lit ? now.shaft! : whole;
			return {
				x: rand(box[0], box[2]),
				y: rand(box[1], box[3]),
				vx: rand(-9, 9),
				vy: now.shaft ? rand(3, 12) : -rand(5, 16),
				size: rand(5, 13) * (lit ? 1.15 : 1),
				phase: rand(0, 6.28),
				lit,
				box,
			};
		});
		const seen = view(now);
		specks = Array.from({ length: Math.min(BOKEHS, now.bokeh ?? 0) }, () => ({
			x: seen.left + rand(0, seen.width),
			y: seen.top + rand(0, seen.height),
			vy: -rand(6, 16),
			size: rand(56, 150),
			phase: rand(0, 6.28),
			tint: Math.random() < 0.7 ? 0xffc878 : 0x9ccfff,
			level: rand(0.1, 0.22),
		}));
	};

	const startGlint = () => {
		const now = shown!;
		const slot = glints.find((glint) => glint.age >= glint.life);
		if (!slot) return;
		// diamonds sparkle more than gold glints
		const gem = now.gems.length > 0 && (now.gold.length === 0 || Math.random() < 0.6);
		const list = gem ? now.gems : now.gold;
		if (!list.length) return;
		const [x, y] = list[Math.floor(Math.random() * list.length)];
		Object.assign(slot, {
			age: 0,
			life: rand(0.45, 0.85),
			x: x + rand(-14, 14),
			y: y + rand(-10, 10),
			size: gem ? rand(46, 78) : rand(40, 70),
			tint: gem ? 0xdff3ff : 0xffe9a0,
			spin: rand(-1.2, 1.2),
		});
	};

	const init = (particles: Particle[]) => {
		const source = particles[0].texture.source;
		cells = [0, 1, 2, 3, 4, 5, 6].map((i) => new Texture({ source, frame: new PixiRectangle(i * CELL, 0, CELL, CELL) }));
		for (const particle of particles) {
			particle.anchorX = particle.anchorY = 0.5;
			particle.texture = cells[GLOW];
			hide(particle);
		}
	};

	const update = (particles: Particle[]) => {
		const stamp = performance.now();
		const dt = still ? 0 : Math.min(0.05, last ? (stamp - last) / 1000 : 0.016);
		last = stamp;
		clock += dt;
		const now = art;
		if (now !== shown) seed(now);
		const cx = now.width / 2;
		const cy = now.height / 2;
		const t = clock;
		const put = (i: number, cell: number, x: number, y: number, width: number, height: number, tint: number, alpha: number, rotation = 0) => {
			const p = particles[i];
			p.texture = cells[cell];
			p.anchorX = 0.5;
			p.anchorY = 0.5;
			p.x = x - cx;
			p.y = y - cy;
			p.scaleX = width / CELL;
			p.scaleY = height / CELL;
			p.rotation = rotation;
			p.tint = bgr(tint);
			p.alpha = Math.max(0, Math.min(1, alpha));
		};
		// a shake of the board: the lamps answer, glints jump, the dust is thrown
		if (jolt > 0) {
			flare = Math.max(flare, jolt);
			for (const tube of tubes) tube.stutter = Math.max(tube.stutter, 0.25 + 0.5 * jolt);
			for (let i = Math.round(2 + jolt * 5); i > 0; i--) startGlint();
			for (const mote of motes) {
				mote.vx += rand(-40, 40) * jolt;
				mote.vy += rand(-50, 20) * jolt;
			}
			jolt = 0;
		}
		flare = Math.max(0, flare - dt * 1.8);

		// ---- the alarm lamp: it turns, about once in 2.4 s
		if (now.alarm) {
			const [x, y] = now.alarm.at;
			const turn = (2 * Math.PI * t) / 2.4;
			const level = Math.min(1, 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(turn)) ** 2 + 0.6 * flare);
			put(AT.alarm, GLOW, x, y, 600, 600, 0xff2a1e, 0.36 * level);
			put(AT.alarm + 1, GLOW, x + 4, y + 8, 150, 190, 0xffc8b4, 0.75 * level);
			// its light swings over the wall
			put(AT.alarm + 2, GLOW, x + 60 + Math.cos(turn) * 190, y + 150 + Math.sin(turn) * 40, 900, 760, 0xff2a1e, 0.13 * level);
			put(AT.alarm + 3, GLOW, now.alarm.floor[0] + Math.cos(turn) * 60, now.alarm.floor[1], 640, 150, 0xff3a2a, 0.22 * level);
		} else for (let i = 0; i < ALARM; i++) hide(particles[AT.alarm + i]);

		// ---- the tube lamps: a hum, and now and then a stutter
		for (let i = 0; i < 2; i++) {
			const at = now.tubes?.[i];
			if (!at) {
				hide(particles[AT.tubes + i * 2]);
				hide(particles[AT.tubes + i * 2 + 1]);
				continue;
			}
			const tube = tubes[i];
			tube.next -= dt;
			if (tube.next <= 0) {
				tube.next = rand(5, 12);
				tube.stutter = rand(0.25, 0.55);
			}
			tube.stutter = Math.max(0, tube.stutter - dt);
			const hum = 0.86 + 0.07 * Math.sin(t * 13 + tube.phase) + 0.05 * Math.sin(t * 2.1 + tube.phase * 2);
			const level = tube.stutter > 0 ? (Math.sin(t * 115 + tube.phase) > 0.1 ? 1 : 0.18) : hum;
			const p = particles[AT.tubes + i * 2];
			put(AT.tubes + i * 2, CONE, at[0], at[1] + 10, 520, 470, 0x58b4ff, 0.3 * level);
			p.anchorY = 0;
			put(AT.tubes + i * 2 + 1, STREAK, at[0], at[1], 300, 110, 0xcfeaff, 0.75 * level);
		}

		// ---- warm light that breathes: the gold, the doorway
		for (let i = 0; i < WARM; i++) {
			const light = now.warm[i];
			if (!light) {
				hide(particles[AT.warm + i]);
				continue;
			}
			const [x, y, radius, tint] = light;
			put(AT.warm + i, GLOW, x, y, radius * 2, radius * 2, tint, 0.11 + 0.07 * Math.sin(t * 0.9 + i * 1.9) + 0.03 * Math.sin(t * 2.3 + i) + 0.12 * flare);
		}

		// ---- what the floor mirrors: upright streaks that waver
		for (let i = 0; i < MIRROR; i++) {
			const spot = now.mirror[i];
			if (!spot) {
				hide(particles[AT.mirror + i]);
				continue;
			}
			const [x, y, tint] = spot;
			const waver = 0.5 + 0.5 * Math.sin(t * 2.6 + i * 2.3) * Math.sin(t * 1.1 + i * 0.7);
			put(AT.mirror + i, STREAK, x + 5 * Math.sin(t * 1.7 + i), y, 200 + 50 * waver, 46, tint, 0.1 + 0.16 * waver, Math.PI / 2);
		}

		// ---- glints on the gold, sparkles on the diamonds
		glintWait -= dt;
		if (glintWait <= 0 && !still) {
			glintWait = scene === 'free' ? rand(0.12, 0.45) : rand(0.4, 1.1);
			startGlint();
		}
		glints.forEach((glint, i) => {
			if (glint.age >= glint.life) return hide(particles[AT.glints + i]);
			glint.age += dt;
			const k = Math.min(1, glint.age / glint.life);
			const pop = Math.sin(Math.PI * k) ** 0.7;
			put(AT.glints + i, STAR, glint.x, glint.y, glint.size * pop, glint.size * pop, glint.tint, pop, glint.spin * k);
		});

		// ---- the dust in the air
		motes.forEach((mote, i) => {
			mote.x += (mote.vx + 7 * Math.sin(t * 0.6 + mote.phase)) * dt;
			mote.y += mote.vy * dt;
			// a thrown mote settles back to its drift
			mote.vx *= 1 - Math.min(1, dt * 0.9);
			mote.vy += ((now.shaft ? 7 : -10) - mote.vy) * Math.min(1, dt * 0.8);
			const [left, top, right, bottom] = mote.box;
			if (mote.x < left) mote.x = right;
			else if (mote.x > right) mote.x = left;
			if (mote.y < top) mote.y = bottom;
			else if (mote.y > bottom) mote.y = top;
			// it shows as it turns to the light, and never pops at its region's edge
			const edge = Math.min(1, (mote.x - left) / 60, (right - mote.x) / 60, (mote.y - top) / 60, (bottom - mote.y) / 60);
			const twinkle = 0.5 + 0.5 * Math.sin(t * 1.3 + mote.phase * 3);
			put(MOTE0 + i, MOTE, mote.x, mote.y, mote.size, mote.size, mote.lit ? 0xdcebff : now.dust, (mote.lit ? 0.5 : 0.22) * twinkle * Math.max(0, edge));
		});

		// ---- a drop on the wet floor (the corridor only)
		if (scene === 'base' && !still) {
			dropWait -= dt;
			if (dropWait <= 0) {
				dropWait = rand(1.8, 4.5);
				const slot = ripples.find((ripple) => ripple.age >= ripple.life);
				const [left, top, right, bottom] = now.floor;
				if (slot) Object.assign(slot, { age: 0, life: rand(0.9, 1.3), x: rand(left, right), y: rand(top, bottom), reach: rand(60, 120) });
			}
		}
		ripples.forEach((ripple, i) => {
			if (ripple.age >= ripple.life) return hide(particles[RIPPLE0 + i]);
			ripple.age += dt;
			const k = Math.min(1, ripple.age / ripple.life);
			const width = (20 + ripple.reach * 2 * (1 - (1 - k) ** 2)) * 1.25;
			// the floor is seen at a low angle: the ring is a flat ellipse
			put(RIPPLE0 + i, RING, ripple.x, ripple.y, width, width * 0.26, 0xcfe0ff, 0.4 * (1 - k) ** 1.4);
		});

		// ---- beams of light that search the room: each swings between its two directions, never in step with
		// the other; where they come from swells as one turns towards the viewer (the middle of its swing)
		let facing = 0;
		for (let i = 0; i < BEAMS - 1; i++) {
			const beam = now.beams?.[i];
			if (!beam) {
				hide(particles[BEAM0 + i]);
				continue;
			}
			const swing = Math.sin((2 * Math.PI * t) / beam.period + i * 2.1);
			// (it lingers at the ends of its swing, as a hand with a torch does)
			const eased = Math.sign(swing) * Math.abs(swing) ** 0.8;
			const angle = ((beam.from + beam.to) / 2 + ((beam.to - beam.from) / 2) * eased) * (Math.PI / 180);
			const level = 0.27 + 0.05 * Math.sin(t * 1.7 + i * 3) + 0.03 * Math.sin(t * 9.3 + i) + 0.25 * flare;
			put(BEAM0 + i, CONE, beam.at[0], beam.at[1], beam.width, beam.length, beam.tint, level, angle - Math.PI / 2);
			particles[BEAM0 + i].anchorY = 0;
			facing = Math.max(facing, 1 - Math.abs(eased));
		}
		if (now.beamSource && now.beams?.length) {
			const [x, y, width, height] = now.beamSource;
			put(BEAM0 + BEAMS - 1, GLOW, x, y, width * (1 + 0.25 * facing), height * (1 + 0.25 * facing), 0xbfe0ff, 0.2 + 0.3 * facing + 0.2 * flare);
		} else hide(particles[BEAM0 + BEAMS - 1]);

		// ---- big soft dust near the viewer: it rises slowly and swims in and out of the light
		for (let i = 0; i < BOKEHS; i++) {
			const speck = specks[i];
			if (!speck) {
				hide(particles[BOKEH0 + i]);
				continue;
			}
			speck.y += speck.vy * dt;
			speck.x += 9 * Math.sin(t * 0.35 + speck.phase) * dt;
			const seen = view(now);
			if (speck.y < seen.top - speck.size || speck.x < seen.left - speck.size || speck.x > seen.left + seen.width + speck.size) {
				speck.y = seen.top + seen.height + speck.size;
				speck.x = seen.left + rand(0, seen.width);
			}
			const breath = 0.55 + 0.45 * Math.sin(t * 0.7 + speck.phase * 2);
			put(BOKEH0 + i, BOKEH, speck.x, speck.y, speck.size, speck.size, speck.tint, speck.level * breath);
		}
	};

</script>

<Container x={canvas.width / 2} y={canvas.height / 2} {scale}>
	<ParticleContainer blendMode="add">
		<Particles key="phSceneFx" size={SIZE} {init} {update} />
	</ParticleContainer>
</Container>
