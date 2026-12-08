<script lang="ts" module>
	export type EmitterEventNoteSpray =
		/** banknotes are sprayed up from under the reels; `strength`: 1 = the least there is, 2 = twice as many */
		{ type: 'noteSpray'; strength?: number };
</script>

<script lang="ts">
	import { ParticleContainer, Particles, PixiRectangle, Texture } from 'pixi-svelte';
	import type { Particle } from 'pixi.js';
	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { BOARD_SIZES, FRAME_BOX, SYMBOL_SIZE } from '../game/constants';

	/**
	 * A win worth celebrating a little (Evtim, 2026-12-03: "if the win is lets say more than 5 times the bet and
	 * is not big win I want you to spray banknotes from below the reels, upwards when we are showing symbols win
	 * animations, it should be a subtle addition to the celebration of the win"): a handful of banknotes is thrown
	 * up from under the frame's foot, across the board, and flutters back down, gone in under two seconds.
	 *
	 * The note is a FLIPBOOK of a real turn (art-review/3-pots-heist/notes/build_notes.py: the note drawn flat in
	 * his cash symbol's design, then turned in 3D with perspective, a curl and light). Banknotes that drifted
	 * through the free-spins background the same day were turned down as "very very AI and not smooth, not
	 * realistic": those were generated pictures flipped by squeezing their width. Here nothing is squeezed: each
	 * note plays the flipbook at its own tumbling speed, and moves as paper does:
	 *   - thrown up fast, it is slowed by the air much more than by its weight (drag grows with speed), so it
	 *     shoots, hangs, and then SINKS slowly instead of falling like a stone;
	 *   - while it sinks it slides from side to side, and tumbles slower and slower.
	 * One un-tinted ParticleContainer, stepped on the Pixi ticker (no Svelte state per note), mounted once and
	 * kept (pixi-svelte's Particles never removes its ticker callback). Board-local units. Nothing under
	 * prefers-reduced-motion.
	 */
	const context = getContext();
	// notes.webp: the grid build_notes.py writes
	const NOTE_SHEET = { frames: 16, cols: 4, cell: { width: 160, height: 120 }, note: 132 };
	const POOL = 34;
	// a note's width on the board, in board units (a cell is ~103 wide)
	const NOTE_WIDTH = 46;
	const GRAVITY = 520;
	// paper in air: the drag grows with the speed (per second: DRAG.base + DRAG.speed x the speed)
	const DRAG = { base: 1.1, speed: 0.0042 };
	// the upward speed that carries a note `reach` units up against that drag (it is not a simple root: found by
	// halving, a few dozen steps of the same sums the ticker does)
	const launchSpeed = (reach: number) => {
		const rise = (speed: number) => {
			let vy = -speed;
			let y = 0;
			for (let step = 0; step < 240 && vy < 0; step++) {
				vy += (GRAVITY - vy * (DRAG.base + DRAG.speed * Math.abs(vy))) / 120;
				y += vy / 120;
			}
			return -y;
		};
		let low = 100;
		let high = 9000;
		for (let i = 0; i < 18; i++) {
			const middle = (low + high) / 2;
			if (rise(middle) < reach) low = middle;
			else high = middle;
		}
		return (low + high) / 2;
	};
	const still = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
	const rand = (a: number, b: number) => a + Math.random() * (b - a);

	type Note = {
		wait: number;
		age: number;
		life: number;
		x: number;
		y: number;
		vx: number;
		vy: number;
		size: number;
		/** where it is in its turn (flipbook frames) and how fast it turns (frames / s) */
		turn: number;
		spin: number;
		tilt: number;
		tiltSpeed: number;
		sway: number;
		swayPhase: number;
		on: boolean;
	};
	const notes: Note[] = Array.from({ length: POOL }, () => ({ wait: 0, age: 0, life: 0, x: 0, y: 0, vx: 0, vy: 0, size: 1, turn: 0, spin: 0, tilt: 0, tiltSpeed: 0, sway: 0, swayPhase: 0, on: false }));
	let frames: Texture[] = [];
	let last = 0;

	context.eventEmitter.subscribeOnMount({
		noteSpray: ({ strength = 1 }) => {
			if (still) return;
			const count = Math.round(12 * Math.min(2, Math.max(1, strength)));
			// the frame's foot, and how high the board is now (four rows, or six)
			const foot = FRAME_BOX.y + FRAME_BOX.height - 6;
			const height = context.stateGame.rows * SYMBOL_SIZE;
			let made = 0;
			for (const note of notes) {
				if (note.on || made >= count) continue;
				made += 1;
				// from all along the foot, a little more from its middle; thrown up and fanned outwards
				const across = 0.5 + (Math.random() - 0.5) * (0.35 + 0.65 * Math.random());
				const reach = height * rand(0.4, 0.95);
				Object.assign(note, {
					// they do not leave together
					wait: rand(0, 0.32),
					age: 0,
					life: rand(1.35, 1.9),
					x: BOARD_SIZES.width * across,
					y: foot + rand(0, 14),
					vx: (across - 0.5) * rand(120, 420) + rand(-70, 70),
					vy: -launchSpeed(reach),
					size: rand(0.8, 1.2),
					turn: rand(0, NOTE_SHEET.frames),
					spin: rand(18, 34) * (Math.random() < 0.5 ? -1 : 1),
					tilt: rand(-0.6, 0.6),
					tiltSpeed: rand(-3.2, 3.2),
					sway: rand(26, 60),
					swayPhase: rand(0, 6.28),
					on: true,
				});
			}
		},
	});

	const hide = (p: Particle) => {
		p.alpha = 0;
		p.scaleX = p.scaleY = 0;
	};
	const init = (particles: Particle[]) => {
		const source = particles[0].texture.source;
		const { cell, cols } = NOTE_SHEET;
		frames = Array.from({ length: NOTE_SHEET.frames }, (_, i) => new Texture({ source, frame: new PixiRectangle((i % cols) * cell.width, Math.floor(i / cols) * cell.height, cell.width, cell.height) }));
		for (const particle of particles) {
			particle.anchorX = particle.anchorY = 0.5;
			particle.texture = frames[0];
			hide(particle);
		}
	};
	const update = (particles: Particle[]) => {
		const stamp = performance.now();
		const dt = Math.min(0.05, last ? (stamp - last) / 1000 : 0.016) * stateBetDerived.timeScale();
		last = stamp;
		notes.forEach((note, i) => {
			const p = particles[i];
			if (!note.on) return hide(p);
			if (note.wait > 0) {
				note.wait -= dt;
				return hide(p);
			}
			note.age += dt;
			if (note.age >= note.life) {
				note.on = false;
				return hide(p);
			}
			// paper in air: the drag grows with the speed, so the throw dies quickly and the fall is slow
			const speed = Math.hypot(note.vx, note.vy);
			const drag = DRAG.base + DRAG.speed * speed;
			note.vx -= note.vx * drag * dt;
			note.vy += (GRAVITY - note.vy * drag) * dt;
			// once it sinks it slides from side to side
			const sinking = Math.min(1, Math.max(0, (note.vy + 40) / 160));
			note.swayPhase += 3.1 * dt;
			note.x += (note.vx + note.sway * sinking * Math.cos(note.swayPhase)) * dt;
			note.y += note.vy * dt;
			// it tumbles fast while it flies and ever slower as the air takes it
			const pace = 0.3 + 0.7 * Math.min(1, speed / 500);
			note.turn += note.spin * pace * dt;
			note.tilt += note.tiltSpeed * pace * dt + 0.9 * sinking * Math.cos(note.swayPhase) * dt;
			const frame = ((Math.floor(note.turn) % NOTE_SHEET.frames) + NOTE_SHEET.frames) % NOTE_SHEET.frames;
			const scale = (NOTE_WIDTH * note.size) / NOTE_SHEET.note;
			p.texture = frames[frame];
			p.x = note.x;
			p.y = note.y;
			p.scaleX = p.scaleY = scale;
			p.rotation = note.tilt;
			p.tint = 0xffffff;
			// in at once as it leaves the frame's foot, out over its last third
			p.alpha = Math.min(1, note.age / 0.07) * Math.min(1, (note.life - note.age) / (note.life * 0.32));
		});
	};
</script>

<ParticleContainer>
	<Particles key="phNotes" size={POOL} {init} {update} />
</ParticleContainer>
