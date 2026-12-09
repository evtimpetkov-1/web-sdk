<script lang="ts" module>
	import type { PlinkoBall } from '../game/typesBookEvent';

	/** one ball of a round's plinkoDrop (bookEventHandlerMap): resolves when it lands */
	export type EmitterEventPlinko = {
		type: 'plinkoBall';
		ball: PlinkoBall;
		/** its number in the round (0 .. numBalls - 1) */
		number: number;
		/** part of a 100-ball round: it SHOOTS out of the globe under pressure (GLOBE_PRESSURE) */
		pour?: boolean;
	};
</script>

<script lang="ts">
	/**
	 * The board: the painted tree with the gold pins as its lights, the x2 / x3 / x5 multiplier pins of the math's
	 * layout for the risk, the row of presents under it (one per bucket, its prize on its front), the snow globe
	 * on the treetop that lets the snowballs out, the logo.
	 *
	 * A ball does not run on a physics engine: it follows the book's `path` peg by peg (left / right per
	 * row), each hop an arc with a small sideways wobble seeded from the round, so it lands exactly where
	 * the book says and a replay looks the same. Several balls fall at once (rapid drops: game/drop.ts).
	 * Board units = plate px, origin at the plate's top-centre; placed by stateGameDerived.boardStage().
	 */
	import { onDestroy } from 'svelte';
	import { Container, Graphics, Sprite, Text } from 'pixi-svelte';
	import { stateBetDerived, stateUrlDerived } from 'state-shared';

	import config, { boardPin } from '../game/config';
	import PinLights, { type PinLightCues } from './PinLights.svelte';
	import Fireworks, { type FireworkCues } from './Fireworks.svelte';
	import GameLogo from './GameLogo.svelte';
	import { DISPLAY_FACE } from '../game/textStyles';
	import GlobeDispenser from './GlobeDispenser.svelte';
	import { getContext } from '../game/context';
	import { FIREWORK_LEAD_MS, SOUND_GAPS, pinMultRate, pinRate, rocketMaySound, spaced, type SoundEffectName } from '../game/sound';
	import {
		ART,
		BALL_SIZE,
		DROP_IN_MS,
		FIRST_ROW_Y,
		GIFT_KEYS,
		GLOBE_FEED_MS,
		GLOBE_PRESSURE,
		LOGO_OVER,
		GLOBE,
		HISTORY,
		HISTORY_KEEP,
		HOP,
		HOT_BALLS,
		JITTER,
		LAND_MS,
		LOGO,
		MULT_PIN_SIZE,
		PEG_GAP,
		PIN_LIGHTS,
		PIN_SIZE,
		PIN_TONES,
		PLATE,
		ROW_H,
		ROW_MS,
		SLOT,
		SLOT_FILLS,
	} from '../game/constants';

	const context = getContext();
	const stateGame = context.stateGame;
	const stage = $derived(context.stateGameDerived.boardStage());
	const replay = $derived(stateUrlDerived.replay());
	const rows = $derived(context.stateGame.rows);
	const multipliers = $derived(context.stateGameDerived.multipliers());

	// ------------------------------------------------------------------ geometry (plate px, x from the centre)
	const rowY = (row: number) => FIRST_ROW_Y + row * ROW_H;
	const pegX = (row: number, j: number) => (j - (row + 2) / 2) * PEG_GAP;
	const slotX = (k: number) => (k - rows / 2) * PEG_GAP;
	const PIN_KEYS: Record<number, string> = { 2: 'pkPinX2', 3: 'pkPinX3', 5: 'pkPinX5' };
	/** under the ANTE: the same pins without their painted number, the board writes x10 / x15 / x25 on them */
	const BLANK_PIN_KEYS: Record<number, string> = { 2: 'pkPinX2Blank', 3: 'pkPinX3Blank', 5: 'pkPinX5Blank' };
	/** the multiplier pins on the board now: the risk's, x5 under the ante (stateGameDerived.pins) */
	const boardPins = $derived(context.stateGameDerived.pins());
	/** the multiplier pins' size: larger on an upright screen, where the whole board is small (Evtim, 2026-12-09:
	 *  "portrait - can you increase the multiplier pins a bit more") */
	const multPin = $derived(MULT_PIN_SIZE * (stage.history === 'edge' ? 1.22 : 1));
	const pinAt = (row: number, x: number) => boardPins.find((p) => p.row === row && p.x === x);
	/**
	 * A ball of the book as the board plays it: the path as 0 / 1 (R = 1), its bucket, the pins it touched placed on the
	 * board (0-based row, offset from the centre: config boardPin), what it pays in all (x bet; the book's hundredths)
	 */
	type Drop = { ball: number; path: (0 | 1)[]; slot: number; pinHits: { row: number; x: number; multiplier: number }[]; multiplier: number };
	const toDrop = (ball: PlinkoBall, number: number): Drop => ({
		ball: number,
		path: [...ball.path].map((c) => (c === 'R' ? 1 : 0)),
		slot: ball.bucket,
		pinHits: ball.pins.map((pin) => ({ ...boardPin(pin.row, pin.index), multiplier: pin.multiplier })),
		multiplier: ball.win / 100,
	});
	const label = (multiplier: number) => `${Number(multiplier.toFixed(2))}x`;
	const times = (multiplier: number) => `×${Number(multiplier.toFixed(2))}`;
	/** what the multiplier pins a ball collected add up to (multiplied, as the made-up rounds pay) */
	const pinProduct = (drop: Drop) => drop.pinHits.reduce((m, h) => m * h.multiplier, 1);
	const pinTone = (multiplier: number) => (multiplier > 1 ? PIN_TONES.find((tone) => multiplier >= tone.min) : undefined);

	const pegs = $derived(
		Array.from({ length: rows }, (_, row) =>
			Array.from({ length: row + 3 }, (_, j) => ({ row, x: pegX(row, j), off: j - (row + 2) / 2 })),
		)
			.flat()
			.filter((peg) => !pinAt(peg.row, peg.off)),
	);

	// ------------------------------------------------------------------ hot balls (HOT_BALLS)
	/** how many presents a side are coloured (red, orange, yellow) in this table: 3 on Base, 4 on High and Extreme */
	const hotSlots = $derived.by(() => {
		let n = 0;
		while (n < multipliers.length / 2 && slotTier(multipliers[n]) <= 2) n++;
		return n;
	});
	/**
	 * How many corridors in from the edge are hot after `steps` rows (0 = only the outermost, -1 = none yet): see
	 * HOT_BALLS. A ball's corridor = how many times it has stepped away from its nearer edge.
	 */
	const hotReach = (steps: number, total: number, wide: number) => {
		if (!wide || steps < HOT_BALLS.start) return -1;
		if (wide === 1) return 0;
		const every = Math.max(1, (total - HOT_BALLS.settle - HOT_BALLS.start) / (wide - 1));
		return Math.min(wide - 1, Math.floor((steps - HOT_BALLS.start) / every + 1e-9));
	};
	/**
	 * For the STRENGTH of the glow only: the share of the ways down from here (`steps` rows done, `rights` of them to
	 * the right) that end in a coloured present, every pin taken as an even choice. Not the round's result.
	 */
	const hotChance = (steps: number, rights: number, total: number, wide: number) => {
		const left = total - steps;
		let ways = 0;
		let choose = 1;
		for (let j = 0; j <= left; j++) {
			const slot = rights + j;
			if (slot < wide || slot > total - wide) ways += choose;
			choose = (choose * (left - j)) / (j + 1);
		}
		return ways / 2 ** left;
	};
	/** the last positions of each hot ball, by time (not reactive: the frame clock redraws them) */
	const trails = new Map<number, { x: number; y: number; t: number }[]>();
	/** a landed hot ball's trail, fading out where it was */
	let fading: { points: { x: number; y: number; t: number }[]; tone: number; born: number }[] = [];
	const FADE_MS = 380;
	/** sparks shed by hot balls (not reactive either) */
	let sparks: { x: number; y: number; vx: number; vy: number; born: number; life: number; color: number }[] = [];

	// ------------------------------------------------------------------ live state
	/**
	 * `tone` = the colour of the present under a hot ball's corridor (0 = not hot), `heat` 0..1, `aim` = that present
	 * (-1 = none); `mult` = what the multiplier pins it passed so far add up to (1 = none), `multAt` = when that last
	 * grew (the badge pops)
	 */
	type Ball = { id: number; x: number; y: number; spin: number; slot: number; tone: number; heat: number; aim: number; mult: number; multAt: number };
	type Pop = { id: number; x: number; y: number; text: string; ms: number; big: boolean; fill?: number; life?: number; prize?: number };
	let balls = $state<Ball[]>([]);
	/** peg key `${row}:${offset}` -> ms left of its flash */
	let lit = $state<Record<string, number>>({});
	/** slot -> ms left of its bounce */
	let bounced = $state<Record<number, number>>({});
	/**
	 * A PRESENT REACTS when a ball lands in it (Evtim, 2026-12-08 night: "on ball reaching a present, i want the present
	 * to react somehow"): it squashes like jelly, hops (higher for a better value) and lands with a second squash,
	 * throws confetti in its own colours and sparkles, and the top values send a beam of light up. Per slot: lift `h`
	 * and its speed, squash `s` (sy = 1 - s, sx = 1 + 0.6 s) and its speed, `wait` before the hop.
	 */
	let jelly = $state<Record<number, { h: number; vh: number; s: number; vs: number; wait: number; hop: number }>>({});
	/** `slow`: a piece of the rain from the sky: it flutters down (a third of the thrown pieces' falling speed) and sways */
	let confetti: { x: number; y: number; vx: number; vy: number; rot: number; vr: number; w: number; h: number; color: number; born: number; life: number; flip: number; slow?: boolean }[] = [];
	let beams: { x: number; born: number; color: number }[] = [];
	let pops = $state<Pop[]>([]);
	/** what the pins' lights answer (PinLights): touched pins and chases, read on the Pixi ticker (not reactive) */
	const cues: PinLightCues = { flashes: new Map(), chases: [] };
	let nextId = 0;
	/** ms, for pulses and pops; ticks while the frame loop runs */
	let clock = $state(0);

	context.eventEmitter.subscribeOnMount({
		plinkoBall: ({ ball, number, pour }) => fall(toDrop(ball, number), pour),
	});

	// a small seeded generator: the same round always wobbles the same way
	const seeded = (seed: number) => () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	const seedOf = (drop: Drop) =>
		drop.path.reduce((acc, bit, i) => (acc * 31 + bit + i) | 0, drop.ball * 977 + drop.slot);

	let frameTasks: ((dt: number) => boolean)[] = [];
	let raf = 0;
	let last = 0;
	const POP_MS = 900;
	const loop = (now: number) => {
		const dt = Math.min(64, now - (last || now));
		last = now;
		// the same clock as the history's `born` (performance.now): a frame's own timestamp can lag it
		clock = performance.now();
		frameTasks = frameTasks.filter((task) => task(dt));
		const nextLit: Record<string, number> = {};
		for (const [key, ms] of Object.entries(lit)) if (ms - dt > 0) nextLit[key] = ms - dt;
		lit = nextLit;
		const nextBounce: Record<number, number> = {};
		for (const [k, ms] of Object.entries(bounced)) if (ms - dt > 0) nextBounce[Number(k)] = ms - dt;
		bounced = nextBounce;
		pops = pops.filter((p) => (p.ms -= dt) > 0);
		stepJelly(dt / 1000);
		for (const bit of confetti) {
			const sec = dt / 1000;
			if (bit.slow) {
				// about 300 units a second at rest, swaying from side to side as it turns
				bit.vy += (400 - 1.3 * bit.vy) * sec;
				bit.x += Math.sin(clock / 420 + bit.flip) * 46 * sec;
				bit.y += bit.vy * sec;
				bit.rot += bit.vr * sec;
				continue;
			}
			bit.vy += 900 * sec;
			bit.vx *= 1 - 1.6 * sec;
			bit.vy *= 1 - 1.2 * sec;
			bit.x += bit.vx * sec;
			bit.y += bit.vy * sec;
			bit.rot += bit.vr * sec;
		}
		confetti = confetti.filter((bit) => clock - bit.born < bit.life);
		beams = beams.filter((beam) => clock - beam.born < BEAM_MS);
		rings = rings.filter((ring) => clock - ring.born < RING_MS);
		for (const spark of sparks) {
			spark.x += (spark.vx * dt) / 1000;
			spark.y += (spark.vy * dt) / 1000;
			spark.vy += (260 * dt) / 1000;
		}
		sparks = sparks.filter((spark) => clock - spark.born < spark.life);
		fading = fading.filter((trail) => clock - trail.born < FADE_MS);
		const popping = stateGame.history.length > 0 && clock - stateGame.history[0].born < HISTORY_POP_MS;
		const alive =
			frameTasks.length || Object.keys(lit).length || Object.keys(bounced).length || Object.keys(jelly).length || pops.length || popping || sparks.length || fading.length || confetti.length || beams.length || rings.length;
		raf = alive ? requestAnimationFrame(loop) : 0;
	};
	const kick = () => {
		if (!raf) {
			last = 0;
			raf = requestAnimationFrame(loop);
		}
	};
	onDestroy(() => cancelAnimationFrame(raf));

	/**
	 * one leg of the fall: from a to b over ms (turbo halves it), arcing up by hop. `gravity`: from rest, speeding up
	 * (a ball dropping out of the globe); 'shot': fast from the start and still speeding up (a ball the globe's pressure
	 * shoots out of its opening)
	 */
	const leg = (ball: Ball, a: { x: number; y: number }, b: { x: number; y: number }, ms: number, hop: number, gravity: boolean | 'shot' = false) =>
		new Promise<void>((resolve) => {
			let t = 0;
			let before = 0;
			const ease = (q: number) => (gravity === 'shot' ? q * (0.7 + 0.3 * q) : gravity ? q * q : q);
			const at = (q: number) => ({ x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * ease(q) - hop * 4 * q * (1 - q) });
			frameTasks.push((dt) => {
				t += (dt * stateBetDerived.timeScale()) / ms;
				const p = Math.min(1, t);
				const e = ease(p);
				const from = before;
				before = p;
				const i = balls.findIndex((x) => x.id === ball.id);
				if (i >= 0) {
					balls[i].x = a.x + (b.x - a.x) * p;
					balls[i].y = a.y + (b.y - a.y) * e - hop * 4 * p * (1 - p);
					balls[i].spin += (b.x - a.x) * 0.003 * dt;
					if (balls[i].tone) {
						const now = performance.now();
						const trail = (trails.get(ball.id) ?? []).filter((point) => now - point.t < HOT_BALLS.trailMs);
						// points along the arc since the last frame, so a slow frame still leaves a curve, not a chord
						const steps = Math.max(1, Math.ceil(dt / 16));
						for (let k = 1; k <= steps; k++) {
							const point = at(from + ((p - from) * k) / steps);
							trail.push({ ...point, t: now - dt + (dt * k) / steps });
						}
						trails.set(ball.id, trail);
						const heat = balls[i].heat;
						if (HOT_BALLS.sparks && heat > 0.15 && Math.random() < heat * 0.7) {
							const angle = Math.random() * Math.PI * 2;
							const speed = 40 + Math.random() * 90;
							sparks.push({
								x: balls[i].x + Math.cos(angle) * BALL_SIZE * 0.3,
								y: balls[i].y + Math.sin(angle) * BALL_SIZE * 0.3,
								vx: Math.cos(angle) * speed,
								vy: Math.sin(angle) * speed - 40,
								born: now,
								life: 300 + Math.random() * 350,
								color: Math.random() < 0.45 ? 0xffffff : balls[i].tone,
							});
						}
					}
				}
				if (p >= 1) resolve();
				return p < 1;
			});
			kick();
		});

	const pop = (x: number, y: number, text: string, big = false, fill?: number, single = false) => {
		// a pop next to a fresh one steps up over it (rapid drops landing together piled their amounts on each other);
		// `single` (a 100-ball pour, where dozens land on the same pin or present): it takes the place of the one there
		if (single) {
			pops = [...pops.filter((p) => !(Math.abs(p.x - x) < 70 && p.y <= y && p.y > y - 120)), { id: nextId++, x, y, text, ms: POP_MS, big, fill }];
			kick();
			return;
		}
		const near = pops.filter((p) => Math.abs(p.x - x) < 70 && Math.abs(p.y - y) < 120 && p.ms > POP_MS * 0.45).length;
		pops = [...pops, { id: nextId++, x, y: y - near * 36, text, ms: POP_MS, big, fill }];
		kick();
	};

	/**
	 * The logo: the set's place beside the treetop, or on an upright screen (where the board fits by width and the
	 * sky above it is empty) in the sky's TOP-LEFT corner, at most LOGO_SKY_SHARE of the screen's width (Evtim,
	 * 2026-12-08 night: "on portrait the board should be as big as possible - move the logo somewhere else"; centred
	 * over the globe it crowded the treetop). Board units.
	 */
	const globeArt = GLOBE;
	const LOGO_SKY_SHARE = 0.42;
	const LOGO_SKY_EDGE = 26;
	const logo = $derived.by(() => {
		if (stage.history !== 'edge' && !stage.logoOver) return { x: LOGO.x, y: LOGO.centreY, width: LOGO.width };
		const screenW = context.stateLayoutDerived.canvasSizes().width / stage.scale;
		if (stage.logoOver) {
			// ON the globe's star, covering it (LOGO_OVER.cover), as large as the sky above allows (at most 62% of the
			// screen's width)
			// its lower edge dips in between its two bottom points: that dip is brought down to the star's foot, so the
			// whole star is behind the logo and its points come down either side of the glass
			const starFoot = globeArt.mouth.y + globeArt.top + LOGO_OVER.cover;
			const skyTopY = ART.box.top - stage.skyAbove;
			const wide = Math.min(screenW * 0.62, ((starFoot - (skyTopY + 10)) / (1 - LOGO_OVER.notch)) * LOGO.ratio);
			const high = wide / LOGO.ratio;
			if (wide >= 110) return { x: globeArt.mouth.x + globeArt.glass.x, y: starFoot + high * LOGO_OVER.notch - high / 2, width: wide };
		}
		if (stage.history !== 'edge') return { x: LOGO.x, y: LOGO.centreY, width: LOGO.width };
		const room = stage.skyAbove - 2 * LOGO_SKY_EDGE;
		const width = Math.min(screenW * LOGO_SKY_SHARE, room * LOGO.ratio);
		if (width < 140) return { x: LOGO.x, y: LOGO.centreY, width: LOGO.width };
		const height = width / LOGO.ratio;
		const skyTop = ART.box.top - stage.skyAbove;
		return { x: -stage.x / stage.scale + LOGO_SKY_EDGE + width / 2, y: skyTop + LOGO_SKY_EDGE + height / 2, width };
	});

	/**
	 * the opening painted on the globe's base, board units (GLOBE.hole): the balls are drawn OVER the globe and shown
	 * only through this ellipse and below its middle, so a ball comes down out of the hole itself (Evtim, 2026-12-09:
	 * "balls should be coming from the whole, not behind it"; drawn under the globe they came out from behind the
	 * base's bottom edge).
	 */
	const hole = { x: globeArt.mouth.x + globeArt.hole.x, y: globeArt.mouth.y + globeArt.hole.y, rx: globeArt.hole.rx, ry: globeArt.hole.ry };
	const drawHoleMask = (graphics: import('pixi.js').Graphics) => {
		graphics.ellipse(hole.x, hole.y, hole.rx, hole.ry).fill(0xffffff);
		graphics.rect(-4000, hole.y, 8000, 8000).fill(0xffffff);
	};
	// a ball starts just above the hole, wholly out of sight
	const start = { x: hole.x, y: hole.y - hole.ry - BALL_SIZE / 2 - 1 };

	const fall = async (drop: Drop, pour = false) => {
		const rand = seeded(seedOf(drop));
		const aim = multipliers[drop.slot] ?? 0;
		// a poured ball starts deeper inside the base (hidden by it) and a little off the middle, so the stream is not one
		// file of balls standing at the opening
		const from = pour ? { x: start.x + (rand() - 0.5) * 2 * GLOBE_PRESSURE.pourSpread, y: start.y - 8 } : start;
		const ball: Ball = { id: nextId++, x: from.x, y: from.y, spin: 0, slot: drop.slot, tone: 0, heat: 0, aim: -1, mult: 1, multAt: 0 };
		stateGame.released += 1;
		// the painted globe feeds it out of its pile and down the chute first (GlobeDispenser): it comes out of the mouth
		const feedMs = pour ? GLOBE_PRESSURE.pourFeedMs : GLOBE_FEED_MS;
		await new Promise((resolve) => setTimeout(resolve, feedMs / stateBetDerived.timeScale()));
		balls = [...balls, ball];
		// (Math.random for sounds: `rand` is the drop's own seeded sequence and must not be disturbed)
		if (!pour) say('sfx_cp_drop', 0.94 + Math.random() * 0.12);
		const rows = drop.path.length;
		// HOT_BALLS: by where the ball is after `steps` rows with `rights` of them to the right, never by drop.slot
		const wide = hotSlots;
		let tone = 0;
		const warm = (steps: number, rights: number) => {
			if (!HOT_BALLS.on) return;
			const i = balls.findIndex((x) => x.id === ball.id);
			if (i < 0) return;
			const corridor = Math.min(rights, steps - rights);
			if (corridor > hotReach(steps, rows, wide)) {
				if (!tone) return;
				// it stepped inwards, out of the hot corridors: its trail fades where it was
				const trail = trails.get(ball.id);
				if (trail?.length) fading = [...fading, { points: trail, tone, born: performance.now() }];
				trails.delete(ball.id);
				tone = 0;
				balls[i].tone = 0;
				balls[i].heat = 0;
				balls[i].aim = -1;
				return;
			}
			tone = slotLook(multipliers[corridor] ?? 0)[1];
			balls[i].tone = tone;
			balls[i].heat = 0.3 + 0.7 * Math.sqrt(hotChance(steps, rights, rows, wide));
			// the present straight below its corridor: where it lands if it keeps going the way it has
			balls[i].aim = rights <= steps - rights ? rights : rights + (rows - steps);
		};
		const contact = (row: number, off: number) => {
			const r = (pinAt(row, off) ? multPin : PIN_SIZE) / 2;
			return { x: off * PEG_GAP, y: rowY(row) - r - BALL_SIZE * 0.4 };
		};
		const touch = (row: number, off: number) => {
			if (PIN_LIGHTS.on) cues.flashes.set(`${row}:${off}`, performance.now());
			else lit = { ...lit, [`${row}:${off}`]: 260 };
			const hit = drop.pinHits.find((h) => h.row === row && h.x === off);
			// a plain pin ticks, quieter than anything and higher row by row (never in a 100-ball pour); a multiplier pin
			// rings, a step higher by its value
			if (hit) {
				if (spaced('pinMult', SOUND_GAPS.pinMult[pour ? 'pour' : 'single'])) say('sfx_cp_pin_mult', pinMultRate(hit.multiplier));
			} else if (!pour && spaced('pin', SOUND_GAPS.pin)) say('sfx_cp_pin', pinRate(row, rows));
			if (hit) {
				pop(off * PEG_GAP, rowY(row) - multPin, times(hit.multiplier), true, pinTone(hit.multiplier)?.badge, pour);
				// the ball TAKES the pin: its badge and colour follow what it has collected so far
				const i = balls.findIndex((x) => x.id === ball.id);
				if (i >= 0) {
					balls[i].mult *= hit.multiplier;
					balls[i].multAt = performance.now();
				}
			}
		};
		let at = contact(0, 0);
		await leg(ball, from, at, pour ? GLOBE_PRESSURE.pourInMs : DROP_IN_MS, 0, pour ? 'shot' : true);
		touch(0, 0);
		let rights = 0;
		for (let row = 0; row < drop.path.length; row++) {
			rights += drop.path[row];
			const off = rights - (row + 1) / 2;
			const lastRow = row === drop.path.length - 1;
			const wobble = (rand() - 0.5) * 2 * JITTER * PEG_GAP;
			const to = lastRow ? { x: slotX(drop.slot), y: SLOT.y - SLOT.height * 0.15 } : { ...contact(row + 1, off), x: off * PEG_GAP + wobble };
			await leg(ball, at, to, lastRow ? LAND_MS : ROW_MS * (0.92 + rand() * 0.16), ROW_H * HOP * (0.85 + rand() * 0.3));
			at = to;
			// (judged once the ball is AT its new pin, so the trail never runs ahead of the bounce)
			if (!lastRow) warm(row + 1, rights);
			if (!lastRow) touch(row + 1, off);
		}
		bounced = { ...bounced, [drop.slot]: 420 };
		react(drop.slot, aim);
		// a good landing sets the whole tree's lights chasing
		if (PIN_LIGHTS.on && drop.multiplier >= PIN_LIGHTS.chaseOnWin) cues.chases.push(performance.now());
		const pins = pinProduct(drop);
		const tier = slotTier(aim);
		// the landing's sound, by the present's colour (red, orange, yellow, cream); thinned when many land together
		{
			const [kind, name] = LAND_SOUNDS[tier] ?? LAND_SOUNDS[3];
			if (spaced(kind, SOUND_GAPS[kind][pour ? 'pour' : 'single'])) say(name, tier === 3 ? 0.95 + Math.random() * 0.1 : 1);
		}
		if (tier <= 1) {
			// a red or an orange present: what the ball won stands over the present, large and in its colour, for as long
			// as the confetti falls and the rockets go, and the present keeps hopping under it, so the show is seen to
			// belong to THIS win (Evtim, 2026-12-09: "when I see the confetti coming I am wondering why ... connect these
			// two events")
			const life = PRIZE_HOLD_MS[tier];
			pops = [...pops.filter((p) => !(p.prize !== undefined && Math.abs(p.x - slotX(drop.slot)) < 4)), { id: nextId++, x: slotX(drop.slot), y: SLOT.y - SLOT.height * 0.7, text: label(drop.multiplier), ms: life, life, big: true, prize: tier }];
			for (let again = 700; again < life - 500; again += 700) setTimeout(() => rehop(drop.slot), again);
		} else pop(slotX(drop.slot), SLOT.y - SLOT.height, label(drop.multiplier), drop.multiplier >= 10 || pins > 1, pinTone(pins)?.tint, pour);
		balls = balls.filter((b) => b.id !== ball.id);
		const trail = trails.get(ball.id);
		if (trail?.length && tone) fading = [...fading, { points: trail, tone, born: performance.now() }];
		trails.delete(ball.id);
		if (!replay) {
			stateGame.history = [{ id: ball.id, multiplier: drop.multiplier, pins, born: performance.now() }, ...stateGame.history].slice(0, HISTORY_KEEP);
		}
		kick();
	};

	const drawLit = (graphics: import('pixi.js').Graphics) => {
		for (const [key, ms] of Object.entries(lit)) {
			const [row, off] = key.split(':').map(Number);
			const a = Math.min(1, ms / 260);
			const r = (pinAt(row, off) ? multPin : PIN_SIZE) / 2;
			graphics.circle(off * PEG_GAP, rowY(row), r * 2.4).fill({ color: 0xffe08a, alpha: 0.35 * a });
			graphics.circle(off * PEG_GAP, rowY(row), r * 1.1).fill({ color: 0xffffff, alpha: 0.55 * a });
		}
	};
	/**
	 * The hot balls' trails, halos and rings in their slot's colour. Normal blend and nearly solid: half see-through
	 * orange over the green tree turned olive (first try, 2026-12-08).
	 */
	const drawHeat = (graphics: import('pixi.js').Graphics) => {
		const pulse = 0.88 + 0.12 * Math.sin(clock / 80);
		for (const ball of balls) {
			if (!ball.tone || ball.heat <= 0) continue;
			const h = ball.heat;
			// the trail is strong from the moment a ball turns hot (at its low early heat it was not seen)
			ribbon(graphics, trails.get(ball.id) ?? [], ball.tone, 0.55 + 0.45 * h, 1);
			graphics.circle(ball.x, ball.y, BALL_SIZE * (0.95 + 0.5 * h) * pulse).fill({ color: ball.tone, alpha: 0.42 * h });
			graphics.circle(ball.x, ball.y, BALL_SIZE * 0.62).stroke({ color: ball.tone, width: 5, alpha: Math.min(1, 1.5 * h) });
		}
		for (const trail of fading) ribbon(graphics, trail.points, trail.tone, 1, 1 - (clock - trail.born) / FADE_MS);
	};
	/**
	 * A hot ball's trail: a ribbon that is widest at the ball and thins and fades behind it (Evtim, 2026-12-08:
	 * "it needs to leave some colorfull trail behind it"; a row of dots was not seen).
	 */
	const ribbon = (graphics: import('pixi.js').Graphics, points: { x: number; y: number }[], tone: number, heat: number, fade: number) => {
		for (let i = 1; i < points.length; i++) {
			const k = i / (points.length - 1);
			graphics
				.moveTo(points[i - 1].x, points[i - 1].y)
				.lineTo(points[i].x, points[i].y)
				.stroke({ color: tone, width: BALL_SIZE * (0.2 + 0.95 * k) * (0.6 + 0.4 * heat), alpha: (0.25 + 0.75 * k) * heat * fade, cap: 'round' });
		}
	};
	/** additive: the ribbon's white-hot core, the ball's core and the sparks */
	const drawHeatCore = (graphics: import('pixi.js').Graphics) => {
		void clock; // read first: see drawConfetti
		for (const ball of balls) {
			if (!ball.tone || ball.heat <= 0) continue;
			const points = trails.get(ball.id) ?? [];
			for (let i = 1; i < points.length; i++) {
				const k = i / (points.length - 1);
				graphics
					.moveTo(points[i - 1].x, points[i - 1].y)
					.lineTo(points[i].x, points[i].y)
					.stroke({ color: 0xffffff, width: BALL_SIZE * 0.28 * k, alpha: 0.55 * k * ball.heat, cap: 'round' });
			}
			graphics.circle(ball.x, ball.y, BALL_SIZE * (0.62 + 0.25 * ball.heat)).fill({ color: 0xfff2c0, alpha: 0.35 * ball.heat });
		}
		for (const spark of sparks) {
			const k = 1 - (clock - spark.born) / spark.life;
			if (k <= 0) continue;
			const r = 2.5 + 4 * k;
			graphics.poly([spark.x, spark.y - r * 1.8, spark.x + r * 0.5, spark.y, spark.x, spark.y + r * 1.8, spark.x - r * 0.5, spark.y]).fill({ color: spark.color, alpha: k });
			graphics.poly([spark.x - r * 1.8, spark.y, spark.x, spark.y + r * 0.5, spark.x + r * 1.8, spark.y, spark.x, spark.y - r * 0.5]).fill({ color: spark.color, alpha: k });
		}
	};
	/** each present a hot ball is lined up with, once it is likely enough (HOT_BALLS.glowFrom), with that ball's heat (the strongest if several) */
	const aimed = $derived.by(() => {
		const out: Record<number, { heat: number; tone: number }> = {};
		for (const ball of balls) {
			if (!ball.tone || ball.aim < 0 || ball.heat < HOT_BALLS.glowFrom) continue;
			if (!out[ball.aim] || out[ball.aim].heat < ball.heat) out[ball.aim] = { heat: ball.heat, tone: ball.tone };
		}
		return out;
	});
	const drawAim = (graphics: import('pixi.js').Graphics, aim: { heat: number; tone: number }) => {
		const { width: w, height: h } = SLOT;
		const a = (aim.heat - HOT_BALLS.glowFrom) / (1 - HOT_BALLS.glowFrom);
		const pulse = 0.6 + 0.4 * Math.sin(clock / 70);
		for (const [grow, alpha] of [
			[16, 0.18],
			[9, 0.3],
			[4, 0.45],
		] as const) {
			graphics.roundRect(-w / 2 - grow, -h / 2 - grow, w + 2 * grow, h + 2 * grow, 10 + grow).fill({ color: aim.tone, alpha: alpha * a * pulse });
		}
	};

	// ------------------------------------------------------------------ history (HISTORY)
	const HISTORY_POP_MS = 320;
	/**
	 * UPRIGHT screens: a column against the screen's right edge, newest on top, in the sky beside the tree (Evtim,
	 * 2026-12-09: "in portrait we need to put history on the right and be vertical, right now it is below the presents
	 * and it is annoying and blendng in with the presents"). It ends where the tree's side would reach it (the v5
	 * tree's outline: its apex at y 45, 0.646 units out per unit down) and starts no higher than the sky allows; with
	 * little sky it shows fewer balls.
	 */
	const EDGE = { chipW: 78, pitch: HISTORY.chipH + 12, margin: 14, treeApexY: 45, treeSlope: 0.646 };
	const edgeColumn = $derived.by(() => {
		const x = stage.rightEdge - EDGE.margin - EDGE.chipW / 2;
		const lowest = EDGE.treeApexY + (x - EDGE.chipW / 2) / EDGE.treeSlope - 30 - HISTORY.chipH / 2;
		const highest = ART.box.top - stage.skyAbove + 34 + HISTORY.chipH / 2;
		const count = Math.max(1, Math.min(HISTORY.size, Math.floor((lowest - highest) / EDGE.pitch) + 1));
		return { x, top: lowest - (count - 1) * EDGE.pitch, count };
	});
	const historyCount = $derived(stage.history === 'edge' ? edgeColumn.count : HISTORY.size);
	const historyAt = (i: number) =>
		stage.history === 'edge'
			? { x: edgeColumn.x, y: edgeColumn.top + i * EDGE.pitch }
			: { x: ART.box.right + HISTORY.margin + HISTORY.chipW / 2, y: FIRST_ROW_Y + i * (HISTORY.chipH + HISTORY.gap) };
	const historyPop = (born: number) => {
		const t = Math.min(1, Math.max(0, (clock - born) / HISTORY_POP_MS));
		// a back-out from 0.4: the newest chip pops in
		const c = 1.7;
		return 0.4 + 0.6 * (1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2));
	};
	const chipW = $derived(stage.history === 'edge' ? EDGE.chipW : HISTORY.chipW);
	const drawChip = (graphics: import('pixi.js').Graphics, multiplier: number, pins: number, w: number) => {
		const [, fill] = slotLook(multiplier);
		const h = HISTORY.chipH;
		if (pins > 1) {
			// a ball that collected multiplier pins: a glowing rim in its pin colour round a gold line
			const tone = pinTone(pins)!;
			graphics.roundRect(-w / 2 - 9, -h / 2 - 9, w + 18, h + 18, 18).fill({ color: tone.badge, alpha: 0.45 });
			graphics.roundRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 15).fill({ color: 0xffd75e });
		}
		graphics.roundRect(-w / 2, -h / 2, w, h, 12).fill({ color: fill });
		graphics.roundRect(-w / 2, -h / 2, w, h, 12).stroke({ color: 0x6b3208, width: 4 });
		graphics.roundRect(-w / 2 + 6, -h / 2 + 5, w - 12, h * 0.28, 7).fill({ color: 0xffffff, alpha: 0.28 });
	};
	/** the badge of what a ball collected: on the ball while it falls, on its chip in the history */
	const drawBadge = (graphics: import('pixi.js').Graphics, multiplier: number, radius: number) => {
		const tone = pinTone(multiplier);
		if (!tone) return;
		graphics.circle(0, 0, radius + 3).fill({ color: 0x3a0a0a, alpha: 0.5 });
		graphics.circle(0, 0, radius).fill({ color: tone.badge });
		graphics.circle(0, 0, radius).stroke({ color: 0xffffff, width: 3 });
	};
	const BADGE_POP_MS = 300;
	const badgePop = (at: number) => {
		const t = Math.min(1, Math.max(0, (clock - at) / BADGE_POP_MS));
		return 1 + 0.6 * Math.sin(t * Math.PI) * (1 - t);
	};

	// the presents' colours by what they award (SLOT_FILLS): red, orange, yellow, cream
	const VALUE_FILLS = SLOT_FILLS;
	const slotLook = (multiplier: number) => VALUE_FILLS.find(([min]) => multiplier >= min) ?? VALUE_FILLS[VALUE_FILLS.length - 1];
	const slotTier = (multiplier: number) => Math.max(0, VALUE_FILLS.indexOf(slotLook(multiplier)));
	/** a present's text: light with a dark edge on red / orange, dark brown on yellow / cream */
	/** a present's number in a size that keeps it on the present's front ("20000x" at the old 13 ran over both sides) */
	const giftFont = (text: string) => Math.min(19, (SLOT.width - 10) / (text.length * 0.6));
	const giftText = (multiplier: number) =>
		slotTier(multiplier) < 2 ? { fill: 0xffffff, stroke: { color: 0x4a1206, width: 4 } } : { fill: 0x5a2a06 };
	/** the presents stand on the ground under the tree: a soft shadow under their row */
	const drawGround = (graphics: import('pixi.js').Graphics) => {
		const w = (rows + 1) * PEG_GAP;
		const y = SLOT.y + SLOT.height / 2 - 3;
		for (const [grow, alpha] of [
			[60, 0.1],
			[36, 0.14],
			[16, 0.2],
		] as const) {
			graphics.ellipse(0, y, w / 2 + grow, 10 + grow * 0.35).fill({ color: 0x050a1c, alpha });
		}
	};
	const drawGiftFlash = (graphics: import('pixi.js').Graphics) => {
		graphics.roundRect(-SLOT.width / 2, -SLOT.height / 2, SLOT.width, SLOT.height, 10).fill({ color: 0xffffff, alpha: 0.3 });
	};
	// ------------------------------------------------------------------ a present's reaction (gift slots)
	/**
	 * By value tier (red, orange, yellow, cream): hop height in board units, confetti thrown UP, confetti EXPLODING all
	 * round the present and a ring of light (Evtim, 2026-12-08 night: "from yellow to red presents should celebrate a
	 * bit more - some confetti exploading around them"), a beam of light.
	 */
	const REACT = [
		{ hop: 44, bits: 30, burst: 56, ring: 1.4, beam: true },
		{ hop: 34, bits: 22, burst: 40, ring: 1.15, beam: true },
		{ hop: 24, bits: 14, burst: 28, ring: 0.9, beam: false },
		{ hop: 13, bits: 9, burst: 0, ring: 0, beam: false },
	];
	/**
	 * THE CELEBRATION of a ball in a red, orange or yellow present (Evtim, 2026-12-09: the confetti "are not enough for
	 * orange and red. maybe add yellow too, some bigger confetti and some fireworks"). By tier: `big` = how much bigger
	 * the pieces of the explosion are; `rain` = large pieces that come down out of the sky over the WHOLE SCREEN, centred
	 * on it (Evtim, 2026-12-09: "the confetti falling down from the sky should be more and also they should be centered
	 * on the screen"; it fell over the board, which stands left of the bar's column, and round the present for orange);
	 * `shells` rockets (Fireworks.svelte) sent up over `shellsMs`, every one OUT OF THE PRESENT ("the fireworks should
	 * come out of the present, right now they are coming from somewhere else"), bursting within `spread` units of it
	 * (0 = anywhere over the tree) between `high` and `low` (y), each a round of `count` sparks thrown at `power` units / s.
	 */
	const CELEBRATE = [
		{ big: 1.9, rain: 190, rainHalf: 0, shells: 10, shellsMs: 2400, spread: 0, high: 40, low: 520, count: 64, power: 430 },
		{ big: 1.6, rain: 120, rainHalf: 0, shells: 5, shellsMs: 1100, spread: 300, high: 220, low: 580, count: 52, power: 350 },
		{ big: 1.3, rain: 0, rainHalf: 0, shells: 2, shellsMs: 320, spread: 110, high: SLOT.y - 340, low: SLOT.y - 220, count: 34, power: 240 },
	];
	const FIRE_COLOURS: [number, number][] = [
		[0xffd75e, 0xffffff],
		[0xff5a4d, 0xffd75e],
		[0x5ee08a, 0xffffff],
		[0x7fd0ff, 0xffffff],
		[0xff8ad0, 0xffd75e],
		[0xc79bff, 0xffffff],
	];
	const fireCues: FireworkCues = { shells: [] };
	// ---------------------------------------------------------------- sound
	const say = (name: SoundEffectName, rate = 1) => context.eventEmitter.broadcast({ type: 'soundOnce', name, rate: Math.round(rate * 100) / 100, forcePlay: true });
	const LAND_SOUNDS: ['red' | 'orange' | 'yellow' | 'land', SoundEffectName][] = [
		['red', 'sfx_cp_win_red'],
		['orange', 'sfx_cp_win_orange'],
		['yellow', 'sfx_cp_land_yellow'],
		['land', 'sfx_cp_land'],
	];
	const celebrate = (tier: number, x: number, now: number) => {
		const show = CELEBRATE[tier];
		if (!show) return;
		const colours = [GIFT_TONES[tier], ...CONFETTI];
		// big pieces coming down from above the tree (not on top of a show already running: a 100-ball pour)
		if (confetti.length < 900) {
			// the screen in board units: its left and right edges and its top
			const canvas = context.stateLayoutDerived.canvasSizes();
			const left = -stage.x / stage.scale;
			const right = (canvas.width - stage.x) / stage.scale;
			const skyTop = -stage.y / stage.scale;
			for (let i = 0; i < show.rain; i++) {
				confetti.push({
					x: left + Math.random() * (right - left),
					y: skyTop - 30 - Math.random() * 420,
					vx: (Math.random() - 0.5) * 140,
					vy: 120 + Math.random() * 240,
					rot: Math.random() * 6,
					vr: (Math.random() - 0.5) * 12,
					w: 14 + Math.random() * 9,
					h: 20 + Math.random() * 12,
					color: colours[Math.floor(Math.random() * colours.length)],
					born: now,
					life: 5600 + Math.random() * 1400,
					flip: Math.random() * 6,
					slow: true,
				});
			}
		}
		if (fireCues.shells.length > 14) return;
		for (let i = 0; i < show.shells; i++) {
			const x1 = show.spread ? Math.max(ART.box.left + 90, Math.min(ART.box.right - 90, x + (Math.random() - 0.5) * 2 * show.spread)) : (ART.box.left + 110) + Math.random() * (ART.box.right - ART.box.left - 220);
			const [color, second] = FIRE_COLOURS[Math.floor(Math.random() * FIRE_COLOURS.length)];
			const born = now + (i / Math.max(1, show.shells - 1)) * show.shellsMs * (0.8 + Math.random() * 0.4) + (i ? 0 : 60);
			const ms = 480 + Math.random() * 220;
			// its sound, at the burst (at most three rockets sound at once: rocketMaySound)
			setTimeout(() => {
				if (rocketMaySound()) say('sfx_cp_firework', 0.9 + Math.random() * 0.25);
			}, Math.max(0, born - now + ms - FIREWORK_LEAD_MS));
			fireCues.shells.push({
				x0: x + (Math.random() - 0.5) * SLOT.width * 0.4,
				y0: SLOT.y - SLOT.height * 0.5,
				x1,
				y1: show.high + Math.random() * (show.low - show.high),
				born,
				ms,
				color,
				second,
				count: show.count,
				power: show.power * (0.85 + Math.random() * 0.3),
				willow: tier === 0 && Math.random() < 0.3,
			});
		}
	};
	const RING_MS = 520;
	let rings: { x: number; y: number; born: number; color: number; size: number }[] = [];
	const GIFT_TONES = [0xe8392c, 0xf28a2a, 0xf7c531, 0xf6ead0];
	const CONFETTI = [0xffd75e, 0xffffff, 0xe53935, 0x2e9e4f];
	const BEAM_MS = 650;
	const GRAVITY = 2600;
	const react = (k: number, multiplier: number) => {
		const tier = slotTier(multiplier);
		const look = REACT[tier];
		jelly = { ...jelly, [k]: { h: 0, vh: 0, s: 0.3, vs: 0, wait: 0.06, hop: look.hop } };
		const x = slotX(k);
		const top = SLOT.y - SLOT.height / 2;
		const now = performance.now();
		const colours = [GIFT_TONES[tier], ...CONFETTI];
		for (let i = 0; i < look.bits; i++) {
			const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
			const speed = 260 + Math.random() * 380 + look.hop * 4;
			confetti.push({
				x: x + (Math.random() - 0.5) * SLOT.width * 0.6,
				y: top + 4,
				vx: Math.cos(angle) * speed,
				vy: Math.sin(angle) * speed,
				rot: Math.random() * 6,
				vr: (Math.random() - 0.5) * 18,
				w: 8 + Math.random() * 5,
				h: 12 + Math.random() * 7,
				color: colours[Math.floor(Math.random() * colours.length)],
				born: now,
				life: 700 + Math.random() * 500,
				flip: Math.random() * 6,
			});
		}
		for (let i = 0; i < 6 + look.bits / 4; i++) {
			const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
			const speed = 80 + Math.random() * 160;
			sparks.push({ x: x + (Math.random() - 0.5) * SLOT.width, y: top, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60, born: now, life: 380 + Math.random() * 380, color: Math.random() < 0.5 ? 0xffffff : 0xffd75e });
		}
		// the explosion: all round the present, faster and bigger pieces, some long like streamers
		const centreY = SLOT.y;
		const big = CELEBRATE[tier]?.big ?? 1;
		for (let i = 0; i < look.burst; i++) {
			const angle = (i / look.burst) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
			const speed = 320 + Math.random() * 420;
			const streamer = Math.random() < 0.25;
			confetti.push({
				x: x + Math.cos(angle) * SLOT.width * 0.3,
				y: centreY + Math.sin(angle) * SLOT.height * 0.3,
				vx: Math.cos(angle) * speed,
				vy: Math.sin(angle) * speed - 140,
				rot: angle,
				vr: (Math.random() - 0.5) * 22,
				w: (streamer ? 5 : 9 + Math.random() * 5) * big,
				h: (streamer ? 24 + Math.random() * 10 : 12 + Math.random() * 7) * big,
				color: colours[Math.floor(Math.random() * colours.length)],
				born: now,
				life: 800 + Math.random() * 600,
				flip: Math.random() * 6,
			});
		}
		if (look.ring) rings = [...rings, { x, y: centreY, born: now, color: GIFT_TONES[tier], size: look.ring }];
		if (look.beam) beams = [...beams, { x, born: now, color: GIFT_TONES[tier] }];
		celebrate(tier, x, now);
		kick();
	};
	/** how long a red / an orange present's prize stands over it (ms): the length of its confetti and rockets */
	const PRIZE_HOLD_MS = [4200, 3400];
	/** a small hop of a present that is still being celebrated */
	const rehop = (k: number) => {
		jelly = { ...jelly, [k]: { h: 0, vh: 0, s: 0.18, vs: 0, wait: 0.03, hop: 16 } };
		kick();
	};
	const stepJelly = (sec: number) => {
		if (!Object.keys(jelly).length) return;
		const next: typeof jelly = {};
		// small fixed steps: a stiff spring stepped by a slow frame's whole time blows up (a present grew to the
		// size of the screen in a headless run at a few fps)
		const steps = Math.max(1, Math.ceil(sec / 0.008));
		const h = sec / steps;
		for (const [key, j] of Object.entries(jelly)) {
			const n = { ...j };
			for (let i = 0; i < steps; i++) {
				// the squash is a soft spring: it wobbles through a stretch and settles
				n.vs += (-700 * n.s - 14 * n.vs) * h;
				n.s = Math.max(-0.35, Math.min(0.4, n.s + n.vs * h));
				if (n.wait > 0) {
					n.wait -= h;
					if (n.wait <= 0) n.vh = Math.sqrt(2 * GRAVITY * n.hop);
				} else if (n.h > 0 || n.vh > 0) {
					n.vh -= GRAVITY * h;
					n.h = Math.max(0, n.h + n.vh * h);
					// back on the ground: a second, smaller squash
					if (n.h === 0 && n.vh < 0) {
						n.vh = 0;
						n.s = Math.max(n.s, 0.16);
						n.hop = 0;
					}
				}
			}
			const resting = n.wait <= 0 && n.h === 0 && n.vh === 0 && Math.abs(n.s) < 0.004 && Math.abs(n.vs) < 0.05;
			if (!resting) next[Number(key)] = n;
		}
		jelly = next;
	};
	/** a present's pose: scale and lift, its base kept on the ground while it squashes */
	const giftPose = (k: number) => {
		const j = jelly[k];
		if (!j) return { sx: 1, sy: 1, dy: 0 };
		const sy = 1 - j.s;
		return { sx: 1 + 0.6 * j.s, sy, dy: (SLOT.height / 2) * (1 - sy) - j.h };
	};
	const drawConfetti = (graphics: import('pixi.js').Graphics) => {
		// read the frame clock FIRST: a draw that reads it only inside the loop over a list that starts empty never
		// subscribes to it and never draws again (the confetti and rings were never seen, 2026-12-08)
		const now = clock;
		for (const bit of confetti) {
			const k = 1 - (now - bit.born) / bit.life;
			if (k <= 0) continue;
			// a flat piece turning over as it flutters: its width swings with the turn
			const w = bit.w * Math.abs(Math.cos(bit.flip + (now - bit.born) / 90));
			const c = Math.cos(bit.rot);
			const sn = Math.sin(bit.rot);
			const pts: number[] = [];
			for (const [px, py] of [
				[-w / 2, -bit.h / 2],
				[w / 2, -bit.h / 2],
				[w / 2, bit.h / 2],
				[-w / 2, bit.h / 2],
			]) pts.push(bit.x + px * c - py * sn, bit.y + px * sn + py * c);
			graphics.poly(pts).fill({ color: bit.color, alpha: Math.min(1, k * 2.5) });
		}
	};
	const drawBeams = (graphics: import('pixi.js').Graphics) => {
		const now = clock; // read first: see drawConfetti
		// the explosion's ring of light: a flash in the middle, a ring in the present's colour and a white one racing out
		for (const ring of rings) {
			// (never below 0: the frame clock can trail the performance.now() a ring was born at; sqrt of it would be NaN)
			const t = Math.max(0, (now - ring.born) / RING_MS);
			const a = 1 - t;
			const r = (18 + 130 * Math.sqrt(t)) * ring.size;
			graphics.circle(ring.x, ring.y, 40 * ring.size * (1 - t * 0.5)).fill({ color: 0xfff6d8, alpha: 0.55 * a * a });
			graphics.circle(ring.x, ring.y, r).stroke({ color: ring.color, width: 14 * a * ring.size, alpha: 0.6 * a });
			graphics.circle(ring.x, ring.y, r * 0.86).stroke({ color: 0xffffff, width: 5 * a * ring.size, alpha: 0.7 * a });
		}
		const top = SLOT.y - SLOT.height / 2;
		for (const beam of beams) {
			const t = (now - beam.born) / BEAM_MS;
			const a = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * (1 - t);
			for (const [w, alpha] of [
				[44, 0.16],
				[26, 0.26],
				[10, 0.5],
			] as const) {
				graphics.poly([beam.x - w / 2, top, beam.x + w / 2, top, beam.x + w * 0.9, top - 360, beam.x - w * 0.9, top - 360]).fill({ color: beam.color, alpha: alpha * a });
			}
			graphics.circle(beam.x, top + 6, 26 + 20 * t).fill({ color: 0xfff1c4, alpha: 0.5 * a });
		}
	};
</script>

{#snippet ballSprites()}
	{#each balls as ball (ball.id)}
		<Sprite key="pkSnowball" anchor={0.5} x={ball.x} y={ball.y} rotation={ball.spin} width={BALL_SIZE} height={BALL_SIZE} tint={pinTone(ball.mult)?.tint ?? 0xffffff} />
	{/each}
{/snippet}

<Container x={stage.x} y={stage.y} scale={stage.scale}>
	<!-- the plate image is placed so the board's centre (PLATE.centreX in the image) is x 0 -->
	<Sprite key={PLATE.key} anchor={{ x: 0, y: 0 }} x={-PLATE.centreX} y={PLATE.top} width={PLATE.width} height={PLATE.height} />

	{#each pegs as peg (`${peg.row}:${peg.off}`)}
		<Sprite key="pkPinGold" anchor={0.5} x={peg.x} y={rowY(peg.row)} width={PIN_SIZE} height={PIN_SIZE} />
	{/each}
	{#each boardPins as pin (`${pin.row}:${pin.x}`)}
		{#if pin.multiplier === pin.base}
			<Sprite key={PIN_KEYS[pin.base]} anchor={0.5} x={pin.x * PEG_GAP} y={rowY(pin.row)} width={multPin} height={multPin} />
		{:else}
			<!-- the ante's value on the blank pin, in his pins' lettering colours: cream with a dark edge -->
			<Container x={pin.x * PEG_GAP} y={rowY(pin.row)}>
				<Sprite key={BLANK_PIN_KEYS[pin.base]} anchor={0.5} width={multPin} height={multPin} />
				<Text
					anchor={0.5}
					y={0.5}
					text={times(pin.multiplier)}
					style={{ fontFamily: DISPLAY_FACE, fontWeight: '400', fontSize: multPin * 0.42, fill: 0xfff6e2, stroke: { color: 0x3a0a0a, width: 3, join: 'round' } }}
				/>
			</Container>
		{/if}
	{/each}
	{#if PIN_LIGHTS.on}
		{#key context.stateGameDerived.boardMode().risk}
			<PinLights {cues} pins={boardPins} />
		{/key}
	{:else}
		<Graphics draw={drawLit} blendMode="add" />
	{/if}

	<Graphics draw={drawGround} />
	<Graphics draw={drawBeams} blendMode="add" />
	{#each multipliers as multiplier, k (k)}
		{@const hot = !!bounced[k]}
		{@const aim = aimed[k]}
		{@const pose = giftPose(k)}
		{@const swell = aim ? 1 + 0.08 * Math.max(0, (aim.heat - HOT_BALLS.glowFrom) / (1 - HOT_BALLS.glowFrom)) : 1}
		<Container x={slotX(k)} y={SLOT.y + pose.dy} scale={{ x: pose.sx * swell, y: pose.sy * swell }}>
			{#if aim}
				<Graphics draw={(graphics) => drawAim(graphics, aim)} />
			{/if}
			<!-- a present per value tier, the number on its front below the ribbon -->
			<Sprite key={GIFT_KEYS[slotTier(multiplier)]} anchor={0.5} width={SLOT.width} height={SLOT.height} />
			{#if hot}
				<Graphics draw={drawGiftFlash} blendMode="add" />
			{/if}
			<Text
				anchor={0.5}
				y={SLOT.height * 0.2}
				text={label(multiplier)}
				style={{ fontFamily: 'Inter', fontWeight: '800', fontSize: giftFont(label(multiplier)), ...giftText(multiplier) }}
			/>
		</Container>
	{/each}

	<Graphics draw={drawConfetti} />
	<Fireworks cues={fireCues} />
	<Graphics draw={drawHeat} />
	<Graphics draw={drawHeatCore} blendMode="add" />
	<GlobeDispenser />
	<!-- the balls: over the globe, seen only through its painted hole and below it; in a container of their own (a
	     sprite mounted later is appended at the END of its parent: without it new balls are drawn over whatever was
	     mounted before them) -->
	<Container>
		<Graphics isMask draw={drawHoleMask} />
		{@render ballSprites()}
	</Container>
	<Container>
		{#each balls as ball (ball.id)}
			{#if ball.mult > 1}
				<Container x={ball.x + BALL_SIZE * 0.75} y={ball.y - BALL_SIZE * 0.75} scale={badgePop(ball.multAt)}>
					<Graphics draw={(graphics) => drawBadge(graphics, ball.mult, 21)} />
					<Text anchor={0.5} text={times(ball.mult)} style={{ fontFamily: 'Inter', fontWeight: '800', fontSize: times(ball.mult).length > 3 ? 15 : 19, fill: 0xffffff }} />
				</Container>
			{/if}
		{/each}
	</Container>

	{#each pops as p (p.id)}
		{@const t = 1 - p.ms / (p.life ?? POP_MS)}
		{#if p.prize !== undefined}
			<!-- a red / orange present's prize: it springs up out of the present and stays, pulsing, while the show runs -->
			{@const up = Math.min(1, (t * (p.life ?? POP_MS)) / 320)}
			{@const spring = 1 + 2.7 * Math.pow(up - 1, 3) + 1.7 * Math.pow(up - 1, 2)}
			<!-- (kept on the screen: a corner present stands at its very edge on a phone) -->
			{@const half = p.text.length * 17 + 14}
			{@const x = Math.max(-stage.x / stage.scale + half, Math.min(stage.rightEdge - half, p.x))}
			<Container {x} y={p.y - spring * 78} alpha={t < 0.86 ? 1 : 1 - (t - 0.86) / 0.14} scale={spring * (1 + 0.06 * Math.sin(clock / 140))}>
				<Sprite key="pkGlow" anchor={0.5} width={230} height={150} tint={GIFT_TONES[p.prize]} alpha={0.55 + 0.2 * Math.sin(clock / 140)} blendMode="add" />
				<Text
					anchor={0.5}
					text={p.text}
					style={{ fontFamily: DISPLAY_FACE, fontWeight: '400', fontSize: p.prize === 0 ? 58 : 50, fill: 0xfff3b8, stroke: { color: p.prize === 0 ? 0x7a0d08 : 0x7a3506, width: 9, join: 'round' } }}
				/>
			</Container>
		{:else}
		<Text
			anchor={0.5}
			x={p.x}
			y={p.y - t * 70}
			alpha={t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3}
			scale={0.8 + Math.min(1, t * 5) * (p.big ? 0.5 : 0.25)}
			text={p.text}
			style={{
				fontFamily: 'Inter',
				fontWeight: '700',
				fontSize: p.big ? 34 : 26,
				fill: p.fill ?? (p.big ? 0xffe27a : 0xffffff),
				stroke: { color: 0x3a0a0a, width: 6 },
			}}
		/>
		{/if}
	{/each}

	<!-- the history in the bar's column instead (HISTORY_IN_BAR, BallHistory.svelte): not drawn here then -->
	{#if !replay && stage.history !== 'bar'}
		{#each stateGame.history.slice(0, historyCount) as entry, i (entry.id)}
			{@const at = historyAt(i)}
			{@const long = label(entry.multiplier).length > 5}
			{@const pinned = entry.pins > 1}
			<Container x={at.x} y={at.y} scale={(i === 0 ? historyPop(entry.born) : 1) * (pinned ? 1.05 : 1)} alpha={pinned ? 1 : 1 - i * 0.045}>
				<Graphics draw={(graphics) => drawChip(graphics, entry.multiplier, entry.pins, chipW)} />
				<Text
					anchor={0.5}
					text={label(entry.multiplier)}
					style={{ fontFamily: 'Inter', fontWeight: '700', fontSize: long ? 20 : 25, fill: slotLook(entry.multiplier)[2] }}
				/>
			</Container>
		{/each}
		<!--
			the badges of what the balls collected, after every chip so none is covered (Evtim, 2026-12-08: "multipliers
			are below the history plates"), each on ITS chip's outer edge: the right one beside the board, the left one
			against the screen's edge
		-->
		{#each stateGame.history.slice(0, historyCount) as entry, i (entry.id)}
			{#if entry.pins > 1}
				{@const at = historyAt(i)}
				<Container x={at.x} y={at.y} scale={(i === 0 ? historyPop(entry.born) : 1) * 1.05}>
					<Container x={stage.history === 'edge' ? -chipW / 2 - 6 : chipW / 2 + 6}>
						<Graphics draw={(graphics) => drawBadge(graphics, entry.pins, 19)} />
						<Text anchor={0.5} text={times(entry.pins)} style={{ fontFamily: 'Inter', fontWeight: '800', fontSize: times(entry.pins).length > 3 ? 13 : 16, fill: 0xffffff }} />
					</Container>
				</Container>
			{/if}
		{/each}
	{/if}

	<GameLogo x={logo.x} y={logo.y} width={logo.width} />
</Container>
