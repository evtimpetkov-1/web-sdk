<script lang="ts" module>
	/**
	 * The board shakes with its big moments (Chaos Lab 2's engine, as in Blast Drop).
	 * Each preset is a mix of two moves:
	 * - `trauma` (0-1): a noisy shake + a slight roll, for rumbles. It stacks (capped at
	 *   1), its strength is trauma squared (a small hit stays small), and it runs out at
	 *   `decay` per second.
	 * - `kick` (0-1): one damped downward thump, for slams and impacts.
	 * Options a preset may add (they hold while it is the strongest shake running):
	 * - `buzz`: a new offset every 1/60 s that flips side each time, in place of the smooth noise;
	 * - `roll`: how much of the roll it has (1 when left out);
	 * - `restart`: a new one starts again at full strength instead of adding to the one running.
	 * Where each fires:
	 * - hit: every impact of an ordinary win, after Harbour of Hell (Evtim's reference video of
	 *   2026-12-01, which shakes six times in a 1.2x win): a win frame landing (WinMarks), a
	 *   multiplier merging into an amount (WinMarks), a Coin's value reaching the Collect and the
	 *   collected total punching up, a pot symbol landing in its bag, a value reaching the counter
	 *   (BoardFx). Measured there: 0.4-0.5% of the board's height, about 0.18 s, no roll, no thump.
	 * - specialLand: a Coin or a pot symbol landing in view (stateGame createBoard)
	 * - featureTrigger: free spins being triggered (freeSpinTrigger): a long low rumble
	 * - bigWin / megaWin / epicWin: each title slamming in (WinAnimation)
	 */
	type ShakeSpec = { trauma?: number; decay?: number; kick?: number; buzz?: boolean; roll?: number; restart?: boolean };
	export const SHAKE_PRESETS = {
		hit: { trauma: 0.36, decay: 1.8, buzz: true, roll: 0, restart: true },
		featureTrigger: { trauma: 0.6, decay: 0.45 },
		bigWin: { trauma: 0.5, decay: 1.3, kick: 0.5 },
		megaWin: { trauma: 0.68, decay: 1.1, kick: 0.6 },
		epicWin: { trauma: 0.9, decay: 0.9, kick: 0.7 },
		// the frame growing by two rows (pot 1): a rumble while it rises, a thump as it locks
		expand: { trauma: 0.5, decay: 0.75 },
		// one short thump: the grown frame locking, the multiplier reel arriving or stopping on a big value
		thump: { kick: 0.4 },
		// a Coin or a pot symbol landing on the board (the reel's onSymbolLand): a short quake with a thump
		specialLand: { trauma: 0.5, decay: 1.7, kick: 0.35, roll: 0.5, restart: true },
	} satisfies Record<string, ShakeSpec>;

	export type ShakePreset = keyof typeof SHAKE_PRESETS;
	export type EmitterEventSceneShake = { type: 'sceneShake'; preset: ShakePreset };
</script>

<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { Container } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { SCENE_ZOOM } from '../game/stateGame.svelte';

	type Props = { children: Snippet };

	const props: Props = $props();
	const context = getContext();

	// at trauma 1: the offset (x the board's on-screen height) and the roll (radians, ~1°)
	const MAX_OFFSET = 0.04;
	const MAX_ROLL = 0.0175;
	const NOISE_HZ = 14;
	// at kick 1: the thump's depth (x the board's height), its bounce and how fast it settles
	const KICK_OFFSET = 0.025;
	const KICK_HZ = 8;
	const KICK_DAMP = 10;
	const KICK_LIFE_S = 0.6;

	// the board's centre and height in canvas px (main layout anchor 0.5, boardLayout)
	const pivot = $derived.by(() => {
		const main = context.stateLayoutDerived.mainLayout();
		const board = context.stateGameDerived.boardLayout();
		return {
			x: main.x + (board.x - main.width * 0.5) * main.scale,
			y: main.y + (board.y - main.height * 0.5) * main.scale,
			height: board.height * board.scale * main.scale,
		};
	});

	const zoom = $derived(context.stateGameDerived.zoomOn(SCENE_ZOOM.board));

	let trauma = 0;
	let decay = 1;
	// the strongest shake's options (ShakeSpec)
	let rollScale = 1;
	let buzz = false;
	// the buzz: its clock, the side it is on and its offset (about -1..1 each way)
	const BUZZ_STEP_S = 1 / 60;
	let buzzClock = 0;
	let buzzSide = 1;
	let buzzX = 0;
	let buzzY = 0;
	let kicks: { amount: number; age: number }[] = [];
	let time = 0;
	let offsetX = $state(0);
	let offsetY = $state(0);
	let roll = $state(0);

	// three sines at unrelated rates: smooth, never visibly repeating, about -1..1
	const noise = (t: number, seed: number) => {
		const w = 2 * Math.PI * NOISE_HZ * t;
		return (
			0.5 * Math.sin(w + seed) + 0.3 * Math.sin(1.71 * w + 1.3 * seed) + 0.2 * Math.sin(2.63 * w + 2.1 * seed)
		);
	};

	// a reduced-motion setting turns the shake off (a vestibular trigger)
	const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

	context.eventEmitter.subscribeOnMount({
		sceneShake: ({ preset }) => {
			if (reducedMotion()) return;
			const p: ShakeSpec = SHAKE_PRESETS[preset];
			if (p.trauma) {
				// a lighter hit joining a stronger shake keeps that shake's decay (and options), so a
				// small hit cannot cut a big rumble short
				if (p.trauma >= trauma) {
					decay = p.decay ?? 1;
					rollScale = p.roll ?? 1;
					buzz = !!p.buzz;
					buzzClock = BUZZ_STEP_S;
				}
				trauma = p.restart ? Math.max(trauma, p.trauma) : Math.min(1, trauma + p.trauma);
			}
			if (p.kick) {
				// bombs detonating together arrive on one frame: one thump, the strongest
				const fresh = kicks.find((kick) => kick.age === 0);
				if (fresh) fresh.amount = Math.max(fresh.amount, p.kick);
				else kicks.push({ amount: p.kick, age: 0 });
			}
		},
	});

	// the Pixi ticker, so the offset is set before the frame it shows in; idle costs nothing
	onMount(() => {
		const app = context.stateApp.pixiApplication;
		if (!app) return;
		const tick = () => {
			if (trauma === 0 && kicks.length === 0) {
				if (offsetX || offsetY || roll) offsetX = offsetY = roll = 0;
				return;
			}
			const dt = app.ticker.deltaMS / 1000;
			time += dt;
			trauma = Math.max(0, trauma - decay * dt);
			const shake = trauma * trauma;
			const size = pivot.height;
			let kickY = 0;
			for (const kick of kicks) {
				kick.age += dt;
				kickY +=
					KICK_OFFSET * kick.amount * Math.exp(-KICK_DAMP * kick.age) * Math.sin(2 * Math.PI * KICK_HZ * kick.age);
			}
			kicks = kicks.filter((kick) => kick.age < KICK_LIFE_S);
			if (buzz) {
				buzzClock += dt;
				if (buzzClock >= BUZZ_STEP_S) {
					buzzClock %= BUZZ_STEP_S;
					buzzSide = -buzzSide;
					buzzX = buzzSide * (0.55 + 0.45 * Math.random());
					buzzY = -buzzSide * (0.55 + 0.45 * Math.random()) * (Math.random() < 0.75 ? 1 : -1);
				}
			}
			offsetX = MAX_OFFSET * size * shake * (buzz ? buzzX : noise(time, 1.0));
			offsetY = MAX_OFFSET * size * shake * (buzz ? buzzY : noise(time, 4.2)) + kickY * size;
			roll = MAX_ROLL * rollScale * shake * noise(time, 7.7);
		};
		app.ticker.add(tick);
		return () => app.ticker.remove(tick);
	});
</script>

<!-- the pivot is the board's centre, so the roll turns the slot about itself; the camera's lean-in
     (sceneZoom) scales the group about its focus: x' = focus + (x - focus) * scale -->
<Container
	pivot={{ x: pivot.x, y: pivot.y }}
	x={zoom.focus.x * (1 - zoom.scale) + pivot.x * zoom.scale + offsetX}
	y={zoom.focus.y * (1 - zoom.scale) + pivot.y * zoom.scale + offsetY}
	scale={zoom.scale}
	rotation={roll}
>
	{@render props.children()}
</Container>
