<script lang="ts">
	/**
	 * THE SNOW-GLOBE DISPENSER on the treetop (constants GLOBE). The globe is ONE painted piece with its base drawn
	 * again OVER what is inside (`front`, cut by a Scenario SAM mask), so a ball can go in behind it. The glass is
	 * painted EMPTY and holds a PILE of the game's own snowballs moved by PHYSICS (Evtim, 2026-12-09: "would be great
	 * to spread it across the rest of the balls, right now only one column of balls is moving down"): every ball
	 * falls, rolls and rests against the others, the glass and the base's rim. On each ball let out
	 * (stateGame.released) the lowest ball in the middle drops out through the base behind its front, the base gives
	 * the pile a knock that throws every ball up a little, they all come down and settle into the gap, and a fresh
	 * one falls in on top. The globe squashes on its base as the ball goes in, the snow in the glass swirls, and
	 * GLOBE_FEED_MS after the release the board's ball comes out of the painted hole with a flash and the star
	 * glints. Board units, inside PlinkoBoard's container; origin = the mouth.
	 *
	 * UNDER PRESSURE (100 BALLS, GLOBE_PRESSURE; Evtim, 2026-12-09: "it needs to expand a bit and be under
	 * pressure/tention. Think and do a good animation of it"). The whole globe swells about its base (no part of the
	 * painting is cut out: it grows as one piece), and:
	 * - armed (100 BALLS on, nothing falling): a little swollen, breathing, its balls stirring, a shiver now and then;
	 *   switching it on pumps it up.
	 * - charge (stateGame.charge): the swell grows in three pumps, each bigger; the globe shivers harder and harder; the
	 *   balls are blown up off the base and swirl like a lottery drum; the glass strains (light runs along its rim, an
	 *   icy glow fills it); snow hisses out of the seam where the glass meets the base.
	 * - burst (the pour starts): the glass gives, the globe squashes on its base, a blast of snow and a shock ring out
	 *   of the opening, a flash.
	 * - pour (stateGame.pouring): still swollen and shaking, snow streaming from the opening with the balls, the pile
	 *   churning; it settles back with a wobble when the last ball is out.
	 */
	import { onDestroy } from 'svelte';
	import { Container, Graphics, Sprite } from 'pixi-svelte';

	import { stateBetDerived } from 'state-shared';

	import { GLOBE, GLOBE_FEED_MS, GLOBE_PRESSURE } from '../game/constants';
	import { getContext } from '../game/context';

	const context = getContext();
	const globe = GLOBE;
	const { glass } = globe;
	const R = glass.r;
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

	// ------------------------------------------------------------------ snow drifting in the glass (behind the pile)
	type Flake = { x: number; y: number; r: number; v: number; phase: number; sx: number };
	const inGlass = (x: number, y: number) => Math.hypot(x, y) < R * 0.86 && y < R * 0.3;
	const newFlake = (top = false): Flake => {
		for (;;) {
			const x = (Math.random() - 0.5) * R * 1.6;
			const y = top ? -R * 0.8 + Math.random() * R * 0.2 : (Math.random() - 0.7) * R * 1.5;
			if (inGlass(x, y)) return { x, y, r: 1.2 + Math.random() * 1.8, v: 5 + Math.random() * 9, phase: Math.random() * 6, sx: 0 };
		}
	};
	let flakes = $state<Flake[]>(Array.from({ length: 14 }, () => newFlake()));

	// ------------------------------------------------------------------ the pile (globes a / a6): physics, glass coords
	const PILE = globe.pile;
	const B = PILE.ball;
	/** the lowest a ball's bottom may go: the base's rim (the glass's bottom lies behind the base) */
	const FLOOR = PILE.floor;
	const G = 900; // units / s^2: a ball falls its own height in about 0.2 s
	const STEP = 1 / 120;
	const DRAG = 0.985; // velocity kept per step: the pile settles in well under a second
	const SOLVE = 3;
	type Body = { id: number; x: number; y: number; px: number; py: number; r: number; size: number; spin: number; alpha: number; leaving: number; lx: number; ly: number; sinkMs: number };
	let pileId = 0;
	const body = (x: number, y: number, vy = 0): Body => {
		const size = B * (0.94 + Math.random() * 0.12);
		return { id: pileId++, x, y, px: x, py: y - vy * STEP, r: size / 2, size, spin: Math.random() * 6, alpha: 1, leaving: 0, lx: 0, ly: 0, sinkMs: 0 };
	};
	const bodies: Body[] = [];
	/** 0..1: how hard the pressure blows the balls about (lighter than air at 1, swirling like a lottery drum) */
	let blow = 0;

	/** one step: move (Verlet), then push apart, keep inside the glass and on the rim */
	const integrate = () => {
		const g = G * (1 - 1.45 * blow);
		const turb = blow * 5200;
		const swirl = blow * 14;
		for (const b of bodies) {
			if (b.leaving) continue;
			const vx = (b.x - b.px) * DRAG;
			const vy = (b.y - b.py) * DRAG;
			b.px = b.x;
			b.py = b.y;
			b.x += vx + ((Math.random() - 0.5) * turb - b.y * swirl) * STEP * STEP;
			b.y += vy + (g + (Math.random() - 0.5) * turb + b.x * swirl) * STEP * STEP;
			b.spin += vx * 0.08;
		}
		for (let k = 0; k < SOLVE; k++) {
			for (let i = 0; i < bodies.length; i++) {
				const a = bodies[i];
				if (a.leaving) continue;
				for (let j = i + 1; j < bodies.length; j++) {
					const c = bodies[j];
					if (c.leaving) continue;
					const dx = c.x - a.x;
					const dy = c.y - a.y;
					const min = (a.r + c.r) * 0.97;
					const d2 = dx * dx + dy * dy;
					if (d2 >= min * min || d2 === 0) continue;
					const d = Math.sqrt(d2);
					const push = (min - d) / d / 2;
					a.x -= dx * push;
					a.y -= dy * push;
					c.x += dx * push;
					c.y += dy * push;
				}
			}
			for (const b of bodies) {
				if (b.leaving) continue;
				if (b.y > FLOOR - b.r) {
					b.y = FLOOR - b.r;
					b.px += (b.x - b.px) * 0.2; // friction on the rim
				}
				const lim = R - b.r - 1;
				const d = Math.hypot(b.x, b.y);
				if (d > lim) {
					b.x *= lim / d;
					b.y *= lim / d;
				}
			}
		}
	};

	// dropped in from over the glass and settled before the first frame, so the pile is at rest when it is seen
	for (let i = 0; i < PILE.count; i++) bodies.push(body((Math.random() - 0.5) * R * 1.1, -R * 0.6 + (Math.random() - 0.5) * R * 0.9));
	for (let i = 0; i < 600; i++) integrate();

	type View = { id: number; x: number; y: number; size: number; spin: number; alpha: number; z: number };
	const view = (): View[] => bodies.map((b) => ({ id: b.id, x: b.x, y: b.y, size: b.size, spin: b.spin, alpha: b.alpha, z: b.leaving ? 500 : b.y }));
	let pile = $state.raw<View[]>(view());

	/**
	 * a ball leaves the pile: the lowest in the middle drops out, the base knocks the rest (`knock` of the full knock),
	 * a fresh one falls in. It sinks out of sight in `sinkMs`.
	 */
	const releaseFromPile = (now: number, knock = 1, sinkMs = (GLOBE_FEED_MS * SINK) / stateBetDerived.timeScale()) => {
		const leaving = bodies
			.filter((b) => !b.leaving)
			.sort((a, b) => b.y - Math.abs(b.x) * 0.7 - (a.y - Math.abs(a.x) * 0.7))[0];
		if (!leaving) return;
		leaving.leaving = now;
		leaving.lx = leaving.x;
		leaving.ly = leaving.y;
		leaving.sinkMs = sinkMs;
		if (!still && knock > 0) {
			for (const b of bodies) {
				if (b.leaving) continue;
				// the knock comes up from the base: the lower a ball, the harder it is thrown (units / s)
				const low = Math.min(1, Math.max(0, (b.y + R) / (FLOOR + R)));
				const vy = -(60 + 160 * low) * (0.6 + Math.random() * 0.4) * knock;
				const vx = ((Math.random() - 0.5) * 120 + (b.x - leaving.x) * 1.2) * knock;
				b.px -= vx * STEP;
				b.py -= vy * STEP;
			}
		}
		const fresh = body((Math.random() - 0.5) * R * 0.5, -R * 0.62, 120);
		fresh.alpha = 0;
		bodies.push(fresh);
	};

	// ------------------------------------------------------------------ the squash, the flash and the glint
	let j = $state(0);
	let jv = 0;
	let side = 1;
	let flash = $state(0);
	let glint = $state(0);
	let nextGlint = performance.now() + 2500;
	let raf = 0;
	let last = 0;

	// each release, until its ball is out of the mouth: born, how long it takes (turbo halves it)
	type Feeding = { id: number; born: number; ms: number; spin: number; went: boolean; out: boolean };
	let feeding = $state<Feeding[]>([]);
	let feedId = 0;

	let seen = context.stateGame.released;
	$effect(() => {
		const released = context.stateGame.released;
		if (released === seen) return;
		seen = released;
		const now = performance.now();
		if (context.stateGame.pouring) {
			// a 100-ball pour: a ball every few frames, no squash or flash of its own (the pour has its own motion)
			releaseFromPile(now, 0.3, GLOBE_PRESSURE.pourFeedMs / stateBetDerived.timeScale());
			return;
		}
		feeding = [...feeding, { id: feedId++, born: now, ms: GLOBE_FEED_MS / stateBetDerived.timeScale(), spin: Math.random() * 6, went: false, out: false }];
		releaseFromPile(now);
	});

	/** a pile ball on its way out: it sinks through the base behind its front, slowly at first */
	const SINK = 0.5; // of the feed time: hidden by then
	const sinkTo = { x: 0, y: FLOOR + 26 };
	const goesIn = () => {
		glint = Math.max(glint, 0.5);
		if (still) return;
		jv += 7;
		side = -side;
		for (const flake of flakes) flake.sx += (Math.random() - 0.5) * 70 + side * 30;
	};

	let carry = 0;
	const stepPile = (now: number, dt: number) => {
		// whole steps of physics for the time passed (at most 6 a frame: a stalled tab does not explode the pile)
		carry = Math.min(carry + dt, STEP * 6);
		while (carry >= STEP) {
			integrate();
			carry -= STEP;
		}
		for (const b of bodies) {
			if (b.leaving) {
				// down to the rim's middle, then out through the base, behind its front
				const t = Math.min(1, (now - b.leaving) / b.sinkMs);
				const e = t * t;
				b.x = b.lx + (sinkTo.x - b.lx) * Math.min(1, t * 1.6);
				b.y = b.ly + (sinkTo.y - b.ly) * e;
				b.spin += 0.2;
			} else b.alpha = Math.min(1, b.alpha + dt * 10);
		}
		for (let i = bodies.length - 1; i >= 0; i--) if (bodies[i].leaving && now - bodies[i].leaving > bodies[i].sinkMs) bodies.splice(i, 1);
		pile = view();
	};

	// ------------------------------------------------------------------ under pressure (100 BALLS)
	const P = GLOBE_PRESSURE;
	/** how much bigger the globe is drawn (a share of its size, about its base) and how fast that changes */
	let swell = $state(0);
	let sv = 0;
	let shake = $state({ x: 0, y: 0, r: 0 });
	/** 0..1: the glass's strain: its icy glow, the light running along its rim */
	let tension = $state(0);
	let burstFor = -1;
	let nextShiver = performance.now() + 3000;
	let shiverUntil = 0;
	/** snow blown out of the globe (mouth coords): leaks at the seam while it charges, a blast at the burst, the pour's stream */
	type Puff = { x: number; y: number; vx: number; vy: number; r: number; born: number; life: number; soft: boolean };
	let puffs = $state.raw<Puff[]>([]);
	let rings = $state.raw<number[]>([]);
	/** short arcs of light on the glass's rim (glass coords, angle + length in radians), redrawn every few frames */
	let strain = $state.raw<{ a: number; len: number; alpha: number }[]>([]);
	let nextStrain = 0;
	/** the seam where the glass meets the base, in mouth coords (snow hisses out of it under pressure) */
	const SEAM = { y: glass.y + PILE.floor - 6, half: R * 0.62 };

	const spray = (now: number, from: { x: number; y: number }, angle: number, fan: number, speed: number, soft: boolean) => {
		const a = angle + (Math.random() - 0.5) * fan;
		const v = speed * (0.55 + Math.random() * 0.7);
		puffs.push({
			x: from.x,
			y: from.y,
			vx: Math.cos(a) * v,
			vy: Math.sin(a) * v,
			r: soft ? 4 + Math.random() * 6 : 1.1 + Math.random() * 2.2,
			born: now,
			life: (soft ? 520 : 380) + Math.random() * 420,
			soft,
		});
	};
	/** snow hissing out of the seam, both sides, harder with `k` (0..1) */
	const leak = (now: number, k: number, dt: number) => {
		const n = k * 110 * dt;
		for (let i = 0; i < Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i++) {
			const sideOf = Math.random() < 0.5 ? -1 : 1;
			spray(now, { x: sideOf * SEAM.half, y: SEAM.y }, sideOf > 0 ? -0.15 : Math.PI + 0.15, 0.5, 90 + 110 * k, Math.random() < 0.25);
		}
	};
	/** the pressure lets go: the glass gives, the globe squashes on its base, snow and a ring blast out of the opening */
	const letGo = (now: number) => {
		sv -= 1.5;
		jv += 16;
		flash = 1;
		glint = 1;
		rings = [...rings, now];
		for (let i = 0; i < 26; i++) spray(now, { x: (Math.random() - 0.5) * 10, y: 0 }, Math.PI / 2, 2.4, 260, false);
		for (let i = 0; i < 10; i++) spray(now, { x: (Math.random() - 0.5) * 14, y: -2 }, Math.PI / 2, 2.0, 150, true);
		for (const flake of flakes) flake.sx += (Math.random() - 0.5) * 180;
	};

	// switching 100 BALLS on pumps the globe up; off lets it down
	let wasArmed = context.stateGameDerived.hundred();
	$effect(() => {
		const armed = context.stateGameDerived.hundred();
		if (armed === wasArmed) return;
		wasArmed = armed;
		if (still) return;
		if (armed) {
			sv += 1.3;
			jv -= 5;
			glint = 1;
		} else sv -= 0.5;
	});

	const pressure = (now: number, dt: number) => {
		const charge = context.stateGame.charge;
		const pouring = context.stateGame.pouring;
		const armed = context.stateGameDerived.hundred() ? P.armed : 0;
		let target = armed;
		let amp = 0;
		let tense = armed ? 0.14 : 0;
		let wind = armed ? 0.14 : 0;
		if (charge && !pouring) {
			// (never below 0: a frame's timestamp can be a little EARLIER than the performance.now() the charge was
			// stamped with, and a negative q made Math.pow(q, 1.5) NaN: the swell, and with it the globe's scale, stayed
			// NaN for good and the globe was gone; seen in the replay of a 100-ball round, 2026-12-09)
			const q = Math.max(0, Math.min(1, (now - charge.at) / charge.ms));
			// three pumps, each bigger, on a swell that keeps growing
			const pump = Math.max(0, Math.sin(q * q * Math.PI * 6)) * 0.25 * q;
			target = armed + P.swell * (Math.pow(q, 1.5) + pump);
			amp = 0.3 + 2.9 * q * q;
			tense = 0.2 + 0.8 * q;
			wind = 0.35 + 0.65 * q;
			if (q > 0.35) leak(now, (q - 0.35) / 0.65, dt);
		} else if (pouring) {
			target = armed + P.swell * P.pourSwell;
			amp = 1.2;
			tense = 0.55;
			wind = 0.6;
			// the stream of snow out of the opening with the balls
			if (Math.random() < 30 * dt) spray(now, { x: (Math.random() - 0.5) * 12, y: 0 }, Math.PI / 2, 1.1, 170, Math.random() < 0.3);
			leak(now, 0.3, dt);
		} else if (armed) {
			target = armed + 0.007 * Math.sin(now / 560);
			if (now > nextShiver) {
				shiverUntil = now + 280;
				nextShiver = now + 3200 + Math.random() * 2800;
			}
			if (now < shiverUntil) amp = 0.8;
		}
		if (charge && pouring && burstFor !== charge.at) {
			burstFor = charge.at;
			letGo(now);
		}
		sv += (170 * (target - swell) - 10 * sv) * dt;
		swell = Math.max(-0.04, swell + sv * dt);
		// a number that is not a number must never reach the globe's scale
		if (!Number.isFinite(swell) || !Number.isFinite(sv)) {
			swell = armed;
			sv = 0;
		}
		tension += (tense - tension) * Math.min(1, dt * 6);
		blow += (wind - blow) * Math.min(1, dt * 4);
		if (amp > 0 || shake.x || shake.y)
			shake = {
				x: amp * (Math.sin(now * 0.091) * 0.55 + (Math.random() - 0.5) * 0.9),
				y: amp * (Math.sin(now * 0.127 + 1.3) * 0.35 + (Math.random() - 0.5) * 0.6),
				r: amp * 0.0045 * Math.sin(now * 0.113),
			};
		// the snow blown out: falls, slows, thins
		if (puffs.length) {
			for (const puff of puffs) {
				puff.vy += (puff.soft ? 60 : 300) * dt;
				puff.vx *= 1 - 2.2 * dt;
				puff.vy *= 1 - (puff.soft ? 2.4 : 1.2) * dt;
				puff.x += puff.vx * dt;
				puff.y += puff.vy * dt;
			}
			puffs = puffs.filter((puff) => now - puff.born < puff.life);
		}
		if (rings.length) rings = rings.filter((born) => now - born < 700);
		if (now > nextStrain) {
			nextStrain = now + 60 + Math.random() * 60;
			const n = tension > 0.3 ? 2 + Math.floor(tension * 4 * Math.random()) : 0;
			// on the upper glass only: its lower part is behind the base
			strain = Array.from({ length: n }, () => ({ a: -Math.PI * (0.08 + Math.random() * 0.84), len: 0.12 + Math.random() * 0.35, alpha: (0.35 + Math.random() * 0.65) * tension }));
		}
	};

	const loop = (now: number) => {
		const dt = Math.min(0.05, (now - (last || now)) / 1000);
		last = now;
		if (!still) pressure(now, dt);
		else swell = context.stateGameDerived.hundred() ? P.armed : 0;
		if (!still) {
			jv += (-260 * j - 11 * jv) * dt;
			j += jv * dt;
			for (const flake of flakes) {
				flake.y += flake.v * dt;
				flake.x += (Math.sin(now / 900 + flake.phase) * 5 + flake.sx) * dt;
				flake.sx *= 1 - 1.6 * dt;
				if (!inGlass(flake.x, flake.y)) Object.assign(flake, newFlake(true));
			}
			if (now > nextGlint) {
				glint = 1;
				nextGlint = now + 3500 + Math.random() * 3500;
			}
		}
		stepPile(now, dt);
		for (const ball of feeding) {
			const q = (now - ball.born) / ball.ms;
			if (!ball.went && q >= SINK * 0.7) {
				ball.went = true;
				goesIn();
			}
			if (!ball.out && q >= 1) {
				ball.out = true;
				flash = 1;
				glint = Math.max(glint, 0.8);
			}
		}
		if (feeding.some((ball) => now - ball.born > ball.ms + 50)) feeding = feeding.filter((ball) => now - ball.born <= ball.ms + 50);
		flash = Math.max(0, flash - dt * 3.2);
		glint = Math.max(0, glint - dt * 1.6);
		raf = requestAnimationFrame(loop);
	};
	raf = requestAnimationFrame(loop);
	onDestroy(() => cancelAnimationFrame(raf));

	const drawFlakes = (graphics: import('pixi.js').Graphics) => {
		for (const flake of flakes) graphics.circle(flake.x, flake.y, flake.r).fill({ color: 0xffffff, alpha: 0.8 });
	};
	/** the glass's own sheen again over the pile, so the balls read as INSIDE it */
	const drawSheen = (graphics: import('pixi.js').Graphics) => {
		graphics
			.moveTo(Math.cos(Math.PI * 0.62) * R * 0.86, Math.sin(Math.PI * 0.62) * R * 0.86)
			.arc(0, 0, R * 0.86, Math.PI * 0.62, Math.PI * 0.92)
			.stroke({ color: 0xffffff, width: 4, alpha: 0.22, cap: 'round' });
		graphics.circle(0, 0, R - 1).stroke({ color: 0xcfe2ff, width: 2, alpha: 0.25 });
	};
	/** the strain on the glass: its rim catching light, short arcs flickering along it */
	const drawStrain = (graphics: import('pixi.js').Graphics) => {
		if (tension <= 0.02) return;
		graphics.circle(0, 0, R - 1.5).stroke({ color: 0xe8f6ff, width: 3, alpha: 0.4 * tension });
		for (const arc of strain) {
			for (const [width, alpha] of [
				[9, 0.25],
				[3.6, 1],
			]) {
				graphics
					.moveTo(Math.cos(arc.a) * (R - 2), Math.sin(arc.a) * (R - 2))
					.arc(0, 0, R - 2, arc.a, arc.a + arc.len)
					.stroke({ color: 0xffffff, width, alpha: arc.alpha * alpha, cap: 'round' });
			}
		}
	};
	const drawPuffs = (graphics: import('pixi.js').Graphics) => {
		const now = performance.now();
		for (const puff of puffs) {
			const t = (now - puff.born) / puff.life;
			const fade = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
			if (puff.soft) graphics.circle(puff.x, puff.y, puff.r * (1 + t * 1.4)).fill({ color: 0xffffff, alpha: 0.22 * fade });
			else graphics.circle(puff.x, puff.y, puff.r).fill({ color: 0xffffff, alpha: 0.9 * fade });
		}
		for (const born of rings) {
			const t = (now - born) / 700;
			const r = 14 + 120 * (1 - Math.pow(1 - t, 3));
			graphics.ellipse(0, 6, r, r * 0.45).stroke({ color: 0xeaf6ff, width: 5 * (1 - t) + 1, alpha: 0.7 * (1 - t) });
		}
	};
	const drawFlash = (graphics: import('pixi.js').Graphics) => {
		if (flash <= 0) return;
		graphics.circle(0, -4, 16 + 14 * (1 - flash)).fill({ color: 0xfff1b8, alpha: 0.45 * flash });
		graphics.circle(0, -4, 8).fill({ color: 0xffffff, alpha: 0.7 * flash });
	};
	const drawGlint = (graphics: import('pixi.js').Graphics) => {
		if (glint <= 0) return;
		const k = Math.sin(glint * Math.PI);
		const r = 30 * k;
		const w = 3.2 * k;
		graphics.poly([0, -r, w, 0, 0, r, -w, 0]).fill({ color: 0xffffff, alpha: 0.9 * k });
		graphics.poly([-r, 0, 0, w, r, 0, 0, -w]).fill({ color: 0xffffff, alpha: 0.9 * k });
		graphics.circle(0, 0, 9 * k).fill({ color: 0xfff3c0, alpha: 0.6 * k });
	};
</script>

<Container
	x={globe.mouth.x + shake.x}
	y={globe.mouth.y + shake.y}
	scale={{ x: (1 + swell) * (1 + 0.035 * j), y: (1 + swell * 0.9) * (1 - 0.055 * j) }}
	rotation={0.012 * j * side + shake.r}
>
	<Sprite key={globe.key} anchor={{ x: 0, y: 0 }} x={globe.left} y={globe.top} width={globe.width} height={globe.height} />
	<!-- sorted by zIndex: the lower balls lie over the upper ones whatever order they were mounted in (a remounted
	     pixi-svelte child is appended at the end) -->
	<Container x={glass.x} y={glass.y} sortableChildren>
		<Graphics draw={drawFlakes} blendMode="add" zIndex={-1000} />
		{#each pile as ball (ball.id)}
			<Sprite
				key="pkSnowball"
				anchor={0.5}
				x={ball.x}
				y={ball.y}
				zIndex={ball.z}
				rotation={ball.spin}
				width={ball.size}
				height={ball.size}
				alpha={ball.alpha}
				tint={0xe9f0ff}
			/>
		{/each}
		<Graphics draw={drawSheen} zIndex={1000} />
		{#if tension > 0.02}
			<!-- the pressure's icy glow fills the glass behind the balls; the strain runs along its rim over them -->
			<Sprite key="pkGlow" anchor={0.5} width={R * 2.1} height={R * 2.1} tint={0xbfe4ff} alpha={0.75 * tension} blendMode="add" zIndex={-900} />
			<Graphics draw={drawStrain} blendMode="add" zIndex={1002} />
		{/if}
	</Container>
	<Sprite key={globe.front} anchor={{ x: 0, y: 0 }} x={globe.left} y={globe.top} width={globe.width} height={globe.height} />
	<Graphics draw={drawPuffs} />
	<Graphics draw={drawFlash} blendMode="add" />
	<Container x={globe.star.x} y={globe.star.y}>
		<Graphics draw={drawGlint} blendMode="add" />
	</Container>
</Container>
