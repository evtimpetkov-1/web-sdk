<script lang="ts" module>
	import type { BookEventOfType } from '../game/typesBookEvent';

	export type EmitterEventPlinko = {
		type: 'plinkoDrop';
		drop: BookEventOfType<'drop'>;
	};
</script>

<script lang="ts">
	/**
	 * The board on Evtim's art (2026-12-08; BOARD_ART picks the set): v2 = the green triangle (the tree)
	 * with the gold star logo on its apex, v1 = the framed plate with the marquee and a snow drift. Gold
	 * pins, the x2 / x3 / x5 multiplier pins where his mock-up has them, the slots (drawn in code until
	 * slot art exists), the snowball.
	 *
	 * A ball does not run on a physics engine: it follows the book's `path` peg by peg (left / right per
	 * row), each hop an arc with a small sideways wobble seeded from the round, so it lands exactly where
	 * the book says and a replay looks the same. Several balls fall at once (rapid drops: game/drop.ts).
	 * Board units = plate px, origin at the plate's top-centre; placed by stateGameDerived.boardStage().
	 */
	import { onDestroy } from 'svelte';
	import { Container, Graphics, Sprite, Text } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	import config from '../game/config';
	import { getContext } from '../game/context';
	import {
		ART,
		BALL_SIZE,
		DRIFT,
		DROP_IN_MS,
		FIRST_ROW_Y,
		HOP,
		JITTER,
		LAND_MS,
		LOGO,
		MULT_PIN_SIZE,
		PEG_GAP,
		PIN_SIZE,
		PLATE,
		ROW_H,
		ROW_MS,
		SLOT,
	} from '../game/constants';

	const context = getContext();
	const stage = $derived(context.stateGameDerived.boardStage());
	const rows = $derived(context.stateGame.rows);
	const multipliers = $derived(context.stateGameDerived.multipliers());

	// ------------------------------------------------------------------ geometry (plate px, x from the centre)
	const rowY = (row: number) => FIRST_ROW_Y + row * ROW_H;
	const pegX = (row: number, j: number) => (j - (row + 2) / 2) * PEG_GAP;
	const slotX = (k: number) => (k - rows / 2) * PEG_GAP;
	const PIN_KEYS: Record<number, string> = { 2: 'pkPinX2', 3: 'pkPinX3', 5: 'pkPinX5' };
	const pinAt = (row: number, x: number) => config.multiplierPins.find((p) => p.row === row && p.x === x);
	const label = (multiplier: number) => `${Number(multiplier.toFixed(2))}x`;
	const driftH = DRIFT ? DRIFT.width / DRIFT.ratio : 0;

	const pegs = $derived(
		Array.from({ length: rows }, (_, row) =>
			Array.from({ length: row + 3 }, (_, j) => ({ row, x: pegX(row, j), off: j - (row + 2) / 2 })),
		)
			.flat()
			.filter((peg) => !pinAt(peg.row, peg.off)),
	);

	// ------------------------------------------------------------------ live state
	type Ball = { id: number; x: number; y: number; spin: number };
	type Pop = { id: number; x: number; y: number; text: string; ms: number; big: boolean };
	let balls = $state<Ball[]>([]);
	/** peg key `${row}:${offset}` -> ms left of its flash */
	let lit = $state<Record<string, number>>({});
	/** slot -> ms left of its bounce */
	let bounced = $state<Record<number, number>>({});
	let pops = $state<Pop[]>([]);
	let nextId = 0;

	context.eventEmitter.subscribeOnMount({
		plinkoDrop: ({ drop }) => fall(drop),
	});

	// a small seeded generator: the same round always wobbles the same way
	const seeded = (seed: number) => () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	const seedOf = (drop: BookEventOfType<'drop'>) =>
		drop.path.reduce((acc, bit, i) => (acc * 31 + bit + i) | 0, drop.ball * 977 + drop.slot);

	let frameTasks: ((dt: number) => boolean)[] = [];
	let raf = 0;
	let last = 0;
	const POP_MS = 900;
	const loop = (now: number) => {
		const dt = Math.min(64, now - (last || now));
		last = now;
		frameTasks = frameTasks.filter((task) => task(dt));
		const nextLit: Record<string, number> = {};
		for (const [key, ms] of Object.entries(lit)) if (ms - dt > 0) nextLit[key] = ms - dt;
		lit = nextLit;
		const nextBounce: Record<number, number> = {};
		for (const [k, ms] of Object.entries(bounced)) if (ms - dt > 0) nextBounce[Number(k)] = ms - dt;
		bounced = nextBounce;
		pops = pops.filter((p) => (p.ms -= dt) > 0);
		raf = frameTasks.length || Object.keys(lit).length || Object.keys(bounced).length || pops.length ? requestAnimationFrame(loop) : 0;
	};
	const kick = () => {
		if (!raf) {
			last = 0;
			raf = requestAnimationFrame(loop);
		}
	};
	onDestroy(() => cancelAnimationFrame(raf));

	/** one leg of the fall: from a to b over ms (turbo halves it), arcing up by hop */
	const leg = (ball: Ball, a: { x: number; y: number }, b: { x: number; y: number }, ms: number, hop: number, gravity = false) =>
		new Promise<void>((resolve) => {
			let t = 0;
			frameTasks.push((dt) => {
				t += (dt * stateBetDerived.timeScale()) / ms;
				const p = Math.min(1, t);
				const e = gravity ? p * p : p;
				const i = balls.findIndex((x) => x.id === ball.id);
				if (i >= 0) {
					balls[i].x = a.x + (b.x - a.x) * p;
					balls[i].y = a.y + (b.y - a.y) * e - hop * 4 * p * (1 - p);
					balls[i].spin += (b.x - a.x) * 0.003 * dt;
				}
				if (p >= 1) resolve();
				return p < 1;
			});
			kick();
		});

	const pop = (x: number, y: number, text: string, big = false) => {
		pops = [...pops, { id: nextId++, x, y, text, ms: POP_MS, big }];
		kick();
	};

	const fall = async (drop: BookEventOfType<'drop'>) => {
		const rand = seeded(seedOf(drop));
		const ball: Ball = { id: nextId++, x: 0, y: ART.ballStartY, spin: 0 };
		balls = [...balls, ball];
		const contact = (row: number, off: number) => {
			const r = (pinAt(row, off) ? MULT_PIN_SIZE : PIN_SIZE) / 2;
			return { x: off * PEG_GAP, y: rowY(row) - r - BALL_SIZE * 0.4 };
		};
		const touch = (row: number, off: number) => {
			lit = { ...lit, [`${row}:${off}`]: 260 };
			const pin = pinAt(row, off);
			if (pin && drop.pinHits?.some((h) => h.row === row && h.x === off)) pop(off * PEG_GAP, rowY(row) - MULT_PIN_SIZE, `×${pin.multiplier}`, true);
		};
		let at = contact(0, 0);
		await leg(ball, { x: 0, y: ball.y }, at, DROP_IN_MS, 0, true);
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
			if (!lastRow) touch(row + 1, off);
		}
		bounced = { ...bounced, [drop.slot]: 420 };
		pop(slotX(drop.slot), SLOT.y - SLOT.height, label(drop.multiplier), drop.multiplier >= 10);
		balls = balls.filter((b) => b.id !== ball.id);
	};

	const drawLit = (graphics: import('pixi.js').Graphics) => {
		for (const [key, ms] of Object.entries(lit)) {
			const [row, off] = key.split(':').map(Number);
			const a = Math.min(1, ms / 260);
			const r = (pinAt(row, off) ? MULT_PIN_SIZE : PIN_SIZE) / 2;
			graphics.circle(off * PEG_GAP, rowY(row), r * 2.4).fill({ color: 0xffe08a, alpha: 0.35 * a });
			graphics.circle(off * PEG_GAP, rowY(row), r * 1.1).fill({ color: 0xffffff, alpha: 0.55 * a });
		}
	};
	// v2: flat painted boxes in the pins' brown outline, hotter towards the high edges; v1: his mock's green
	const VALUE_FILLS: [min: number, fill: number, text: number][] = [
		[100, 0xd8261e, 0xffffff],
		[10, 0xee7a1c, 0xffffff],
		[2, 0xf5bd1f, 0x5a2a06],
		[0, 0xf8e6b0, 0x5a2a06],
	];
	const slotLook = (multiplier: number) => VALUE_FILLS.find(([min]) => multiplier >= min) ?? VALUE_FILLS[VALUE_FILLS.length - 1];
	const drawSlot = (graphics: import('pixi.js').Graphics, hot: boolean, multiplier: number) => {
		const { width: w, height: h } = SLOT;
		if (SLOT.style === 'value') {
			const [, fill] = slotLook(multiplier);
			graphics.roundRect(-w / 2, -h / 2, w, h, 10).fill({ color: hot ? 0xffffff : fill });
			graphics.roundRect(-w / 2, -h / 2, w, h, 10).stroke({ color: 0x6b3208, width: 4 });
			graphics.roundRect(-w / 2 + 5, -h / 2 + 4, w - 10, h * 0.28, 6).fill({ color: 0xffffff, alpha: 0.28 });
			return;
		}
		graphics.roundRect(-w / 2, -h / 2, w, h, 7).fill({ color: hot ? 0x2e8a4c : 0x0d4a26 });
		graphics.roundRect(-w / 2, -h / 2, w, h, 7).stroke({ color: 0xe2a948, width: 3 });
		graphics.roundRect(-w / 2 + 4, -h / 2 + 4, w - 8, h * 0.32, 4).fill({ color: 0xffffff, alpha: 0.07 });
	};
	const slotScale = (k: number) => {
		const ms = bounced[k];
		if (!ms) return 1;
		const p = 1 - ms / 420;
		return 1 + 0.22 * Math.sin(p * Math.PI) * (1 - p * 0.5);
	};
</script>

<Container x={stage.x} y={stage.y} scale={stage.scale}>
	<!-- the plate image is placed so the board's centre (PLATE.centreX in the image) is x 0 -->
	<Sprite key="pkPlate" anchor={{ x: 0, y: 0 }} x={-PLATE.centreX} y={0} width={PLATE.width} height={PLATE.height} />

	{#each pegs as peg (`${peg.row}:${peg.off}`)}
		<Sprite key="pkPinGold" anchor={0.5} x={peg.x} y={rowY(peg.row)} width={PIN_SIZE} height={PIN_SIZE} />
	{/each}
	{#each config.multiplierPins as pin (`${pin.row}:${pin.x}`)}
		<Sprite key={PIN_KEYS[pin.multiplier]} anchor={0.5} x={pin.x * PEG_GAP} y={rowY(pin.row)} width={MULT_PIN_SIZE} height={MULT_PIN_SIZE} />
	{/each}
	<Graphics draw={drawLit} blendMode="add" />

	{#each multipliers as multiplier, k (k)}
		{@const hot = !!bounced[k]}
		<Container x={slotX(k)} y={SLOT.y} scale={slotScale(k)}>
			<Graphics draw={(graphics) => drawSlot(graphics, hot, multiplier)} />
			<Text
				anchor={0.5}
				text={label(multiplier)}
				style={SLOT.style === 'value'
					? {
							fontFamily: 'Inter',
							fontWeight: '700',
							fontSize: multiplier >= 1000 ? 13 : multiplier >= 100 ? 15 : 18,
							fill: slotLook(multiplier)[2],
						}
					: {
							fontFamily: 'Inter',
							fontWeight: '700',
							fontSize: multiplier >= 1000 ? 14 : multiplier >= 100 ? 16 : 19,
							fill: 0xffd36b,
							stroke: { color: 0x07240f, width: 4 },
						}}
			/>
		</Container>
	{/each}

	{#each balls as ball (ball.id)}
		<Sprite key="pkSnowball" anchor={0.5} x={ball.x} y={ball.y} rotation={ball.spin} width={BALL_SIZE} height={BALL_SIZE} />
	{/each}

	{#each pops as p (p.id)}
		{@const t = 1 - p.ms / POP_MS}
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
				fill: p.big ? 0xffe27a : 0xffffff,
				stroke: { color: 0x3a0a0a, width: 6 },
			}}
		/>
	{/each}

	{#if DRIFT}
		<Sprite key="pkDrift" anchor={{ x: 0.5, y: 0 }} x={0} y={PLATE.height - driftH * DRIFT.overlap} width={DRIFT.width} height={driftH} />
	{/if}
	<Sprite key="pkLogo" anchor={0.5} x={0} y={LOGO.centreY} width={LOGO.width} height={LOGO.width / LOGO.ratio} />
</Container>
