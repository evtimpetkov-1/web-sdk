<script lang="ts">
	import { onMount } from 'svelte';

	import { BaseSprite, BlurFilter, Container, SpineProvider, SpineTrack, Sprite, Texture } from 'pixi-svelte';
	import { FadeContainer } from 'components-pixi';
	import { CanvasSizeRectangle } from 'components-layout';
	import { stateUrlDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { LOGO_ART, SYMBOL_ART, UI_ART } from '../game/heistArt';
	import { sceneCover } from '../game/scene';
	import { softLight as softLightTexture } from '../game/softLight';
	import { FEATURE_KEYS } from '../game/types';
	import { i18nDerived } from '../i18n/i18nDerived';
	import { formatNumber } from '../i18n/format';
	import config from '../game/config';
	import Lettering from './Lettering.svelte';
	import { stateReplay, setReplayStartHandler } from '../game/stateReplay.svelte';
	import { CURTAIN_Z } from './Transition.svelte';
	import PressToContinue from './PressToContinue.svelte';
	import PotRow, { potRowSize } from './PotRow.svelte';
	import PotDemo, { DEMO_ACT, demoPanel, demoSize } from './PotDemo.svelte';
	import { INTRO_SPOTLIGHT, INTRO_SPOTLIGHT_BELOW } from '../game/constants';
	import { introSound } from '../game/sound';

	type Props = {
		/** the press: this screen fades out while Game.svelte brings in the closed curtains */
		onstart: () => void;
	};

	/**
	 * The intro, shown once the HTML boot loader (LoaderGame) is gone, from Evtim's pieces
	 * (2026-12-01, his new set): the logo; the Coin and the Collect, each with its line on a black
	 * swash; FREE SPINS in cream on the purple swash (2026-12-02, his word: "remove base game and the
	 * purple background of it ... for the free spins - use the base game white style + the purple
	 * background of it"; it was dark on the yellow swash); and under it the three pots exactly as the free spins intro shows them
	 * (PotRow: each bag on a stone plate with its feature in his lettering). His word: "the bottom
	 * half of the screen where the bags are should be the same in the game intro and in the fs intro".
	 * Two arrangements laid out in design px and scaled as one block: `wide`, and `tall` for
	 * upright screens (the same rows, the Coin and the Collect one under the other).
	 * A press fades it out behind a plain black veil (Game.svelte startGame), which then
	 * lifts on the game. Sits above the curtains' layer.
	 *
	 * Replay mode (Kraken's pattern): no prompt. The HTML replay card (ReplayOverlay)
	 * shows over it and its Start Replay button runs the same start as the press.
	 */
	const props: Props = $props();
	const context = getContext();
	const isReplay = stateUrlDerived.replay();

	let started = $state(false);
	// Pixi Text rasterises with whatever face is resolved at its first draw, so the
	// prompt waits for the self-hosted fonts as well as the assets
	let fontsReady = $state(false);
	onMount(() => {
		const faces = ['italic 900 32px Poppins', '32px "Alfa Slab One"', '32px "Black Ops One"', '700 32px Inter', '400 32px Inter'];
		Promise.all(faces.map((face) => document.fonts?.load(face).catch(() => undefined))).finally(
			() => (fontsReady = true),
		);
	});
	const show = $derived(context.stateApp.loaded && fontsReady && !started);

	// the press in normal play, the card's Start Replay button in replay
	const start = () => {
		if (started) return;
		started = true;
		props.onstart();
	};

	$effect(() => {
		if (!isReplay) return;
		setReplayStartHandler(start);
		return () => setReplayStartHandler(null);
	});

	// gates the replay card: only once there is something to show and nothing
	// has started yet
	$effect(() => {
		stateReplay.introReady = isReplay && show;
	});

	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const cover = $derived(sceneCover('base', canvas));

	// ---- the two arrangements, in design px (origin = the block's top-left) ----
	type Row = { icon: { x: number; y: number; height: number }; swash: { x: number; y: number; width: number }; text: { x: number; y: number; width: number } };
	const WIDE = {
		width: 1240,
		height: 1244,
		logo: { x: 620, y: 140, height: 250 },
		coin: { icon: { x: 256, y: 402, height: 212 }, swash: { x: 398, y: 406, width: 490 }, text: { x: 482, y: 404, width: 250 } } as Row,
		collect: { icon: { x: 776, y: 402, height: 228 }, swash: { x: 902, y: 406, width: 490 }, text: { x: 1002, y: 404, width: 236 } } as Row,
		free: { x: 620, y: 582, width: 500 },
		// the pots: PotRow's origin (centre x, the plates' top), a plate's width and the gap between two
		pots: { x: 620, plateTop: 920, plateWidth: 360, gap: 60 },
		// WIN UP TO 58 726X: one line in cream on the purple swash, as FREE SPINS is (Evtim, 2026-12-03; it was dark
		// on the yellow swash), between the pots and the prompt
		max: { x: 620, y: 1188, width: 700, size: 58 },
		oneLine: false,
	};
	const TALL = {
		width: 900,
		height: 1510,
		logo: { x: 450, y: 160, height: 290 },
		coin: { icon: { x: 190, y: 458, height: 236 }, swash: { x: 450, y: 462, width: 760 }, text: { x: 560, y: 460, width: 460 } } as Row,
		collect: { icon: { x: 190, y: 688, height: 250 }, swash: { x: 450, y: 692, width: 760 }, text: { x: 560, y: 690, width: 460 } } as Row,
		free: { x: 450, y: 902, width: 520 },
		pots: { x: 450, plateTop: 1216, plateWidth: 280, gap: 22 },
		max: { x: 450, y: 1452, width: 640, size: 54 },
		oneLine: true,
	};
	// the prompt keeps the screen's foot
	const PROMPT_ROOM = 0.125;
	const SIDE_ROOM = 0.97;
	const tall = $derived(canvas.height > canvas.width * 1.05);
	const plan = $derived(tall ? TALL : WIDE);
	const block = $derived.by(() => {
		const scale = Math.min((canvas.width * SIDE_ROOM) / plan.width, (canvas.height * (1 - PROMPT_ROOM)) / plan.height);
		return {
			scale,
			x: (canvas.width - plan.width * scale) / 2,
			y: Math.max(0, (canvas.height * (1 - PROMPT_ROOM) - plan.height * scale) / 2),
		};
	});

	const ratio = (size: readonly [number, number] | readonly number[]) => size[0] / size[1];
	const byWidth = (name: keyof typeof UI_ART, width: number) => ({ width, height: width / ratio(UI_ART[name]) });
	const byHeight = (name: 'C' | 'X', height: number) => ({ width: height * ratio(SYMBOL_ART[name].canvas), height });
	const logo = $derived({ width: plan.logo.height * (LOGO_ART.stack.width / LOGO_ART.stack.height), height: plan.logo.height });

	// ---- motion (Evtim, 2026-12-02: "blur the background in the game intro and also do some build up presentation
	// and some idle animations of the game intro, some background animations are fine too") ----
	// The background is the game's own scene, blurred, drifting slowly; gold motes rise through it. The block builds up
	// in order (logo, the Coin, the Collect, FREE SPINS, the three pots one by one), then lives: the logo breathes and
	// sways under a soft light, the Coin flips now and then, the Collect pulses, the bags take their hits (PotRow).
	// One clock (`t`, seconds since the intro showed) drives it all; prefers-reduced-motion = built at once, still.
	const blur = new BlurFilter({ strength: 7, quality: 4 });
	const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	let t = $state(reduced ? 60 : 0);
	// debug: ?introLoop=1 replays the build-up every 6 s (to film it; the review tools wait for the prompt)
	const LOOP = typeof location !== 'undefined' && new URLSearchParams(location.search).has('introLoop');
	onMount(() => {
		const app = context.stateApp.pixiApplication;
		if (!app || reduced) return;
		// the build-up waits until nothing covers the canvas: the HTML boot loader (LoaderGame) fades out ~0.7 s after
		// the load, and the studio ident (StudioIntro) may still be playing over it
		// wall-clock time (a slow frame must not slow the 30 s cycle down; Pixi caps its own step at 0.1 s)
		let uncovered = false;
		let last = performance.now();
		// The build-up's sounds (Evtim, 2026-12-07: "some pop-up sound for the game intro items - when we build them one
		// by one"; the logo is slammed on): the logo's landing, then a pop per item, each a step higher. Only where
		// the browser lets audio play before the first press (sound.ts introSound); the demos that follow are silent.
		const beats: [number, 'sfx_ph_slam' | 'sfx_ph_pop', number][] = [
			[AT.logo + 0.45, 'sfx_ph_slam', 1],
			[AT.coin + 0.06, 'sfx_ph_pop', 1],
			[AT.collect + 0.06, 'sfx_ph_pop', 1.06],
			[AT.free + 0.12, 'sfx_ph_pop', 1.12],
			...FEATURE_KEYS.map((_, i): [number, 'sfx_ph_pop', number] => [AT.pots + 0.16 * i, 'sfx_ph_pop', 1.19 * 1.06 ** i]),
			[AT.max + 0.1, 'sfx_ph_pop', 1.41],
			[AT.prompt, 'sfx_ph_pop', 1.5],
		];
		let nextBeat = 0;
		const tick = () => {
			const now = performance.now();
			const dt = Math.min(0.5, (now - last) / 1000);
			last = now;
			if (!show) return;
			if (!uncovered) uncovered = !document.querySelector('.loader-wrap, .studio-intro');
			if (uncovered) t += dt;
			for (; nextBeat < beats.length && t >= beats[nextBeat][0]; nextBeat++) introSound(beats[nextBeat][1], beats[nextBeat][2]);
			if (LOOP && t > 6) {
				t = 0;
				nextBeat = 0;
			}
		};
		app.ticker.add(tick);
		return () => app.ticker.remove(tick);
	});
	const IDLE = reduced ? 0 : 1;
	const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
	const seg = (a: number, b: number) => clamp01((t - a) / (b - a));
	const outCubic = (x: number) => 1 - (1 - x) ** 3;
	const outBack = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2);
	const bump = (x: number, c: number, w: number) => (Math.abs(x - c) >= w ? 0 : Math.cos(((x - c) / w) * (Math.PI / 2)) ** 2);
	const TAU = Math.PI * 2;
	/** the build-up's beats, s */
	const AT = { logo: 0.1, coin: 0.55, collect: 0.72, free: 0.95, pots: 1.2, max: 1.55, prompt: 1.85 };
	const built = $derived(t >= AT.prompt);
	// an entrance: 0 -> 1 with an overshoot
	const enter = (at: number, len = 0.45) => outBack(seg(at, at + len));
	// a periodic beat that only starts once everything is built: x in [0, period)
	const beat = (period: number, offset: number) => (t < AT.prompt + offset ? -1 : (t - AT.prompt - offset) % period);

	// it zooms out as the intro appears, then stays still (2026-12-02: no drifting, no breathing)
	const bg = $derived({ scale: 1.1 - 0.06 * outCubic(seg(0, 2.4)), x: 0, y: 0 });
	const logoMotion = $derived.by(() => {
		const e = enter(AT.logo, 0.6);
		return {
			y: -260 * (1 - outCubic(seg(AT.logo, AT.logo + 0.6))),
			scale: (0.7 + 0.3 * e) * (1 + IDLE * 0.016 * Math.sin((t / 3) * TAU)),
			rotation: IDLE * 0.008 * Math.sin((t / 4.4) * TAU),
			alpha: seg(AT.logo, AT.logo + 0.2),
		};
	});
	// the rows' entrances
	const rowMotion = (at: number) => ({
		swash: outCubic(seg(at, at + 0.3)),
		icon: enter(at + 0.06, 0.4),
		spin: -0.9 * (1 - outCubic(seg(at + 0.06, at + 0.46))),
		text: seg(at + 0.18, at + 0.4),
		slide: 34 * (1 - outCubic(seg(at + 0.18, at + 0.45))),
	});
	const coinRow = $derived(rowMotion(AT.coin));
	const collectRow = $derived(rowMotion(AT.collect));

	// ---- the demos, one after the other once everything is built (Evtim, 2026-12-02): "after the arrangement
	// animations we should start presentations. ... first is flying coin, then after it we start presenting each bonus
	// one by one, but once first completes start second one, but keep first presentation on the screen. Then after the
	// third is completed, keep them 2 seconds and start all over again with coin" ----
	const COIN_S = 2.6; // the coin's demo, until the crown is coming back
	const GAP = 0.25; // between two demos
	const HOLD = 2.0; // all three played, on screen, before it starts over
	// the bags are up first; on its turn each bag swaps for its demo (SWAP), which then plays; at the cycle's end all
	// three swap back to the bags (Evtim, 2026-12-02: "the bags should be initially displayed, we swap the bags with
	// the presentations")
	const SWAP = 0.35;
	// THE SPOTLIGHT (constants.ts INTRO_SPOTLIGHT; Evtim, 2026-12-04, portrait: the demos were "not very readable"):
	// on its turn a demo rises out of its bag's place to almost the block's width (SPOT_IN), plays there, holds
	// (SPOT_HOLD) and goes back to its place (SPOT_BACK), where it stays small; then the next pot's turn
	const spotlight = $derived(
		INTRO_SPOTLIGHT === 'all' ||
			((INTRO_SPOTLIGHT === 'tall' || INTRO_SPOTLIGHT === 'auto') && tall) ||
			// a wide screen that is short (constants.ts INTRO_SPOTLIGHT_BELOW, CSS px): its demos are small too
			(INTRO_SPOTLIGHT === 'auto' && !tall && canvas.height < INTRO_SPOTLIGHT_BELOW),
	);
	const SPOT_IN = 0.45;
	const SPOT_HOLD = 0.6;
	const SPOT_BACK = 0.45;
	// from a pot's turn to the start of its act, and from the end of its act to the next pot's turn
	const lead = $derived(spotlight ? SPOT_IN : SWAP);
	const after = $derived(spotlight ? SPOT_HOLD + SPOT_BACK : GAP);
	const POT_AT = $derived(
		FEATURE_KEYS.reduce<number[]>((at, key, i) => [...at, i === 0 ? COIN_S : at[i - 1] + lead + DEMO_ACT[FEATURE_KEYS[i - 1]] + after], []),
	);
	const CYCLE = $derived(
		POT_AT[POT_AT.length - 1] + lead + DEMO_ACT[FEATURE_KEYS[FEATURE_KEYS.length - 1]] + (spotlight ? after : 0) + HOLD + SWAP,
	);
	const cycleT = $derived(built && IDLE ? (t - AT.prompt) % CYCLE : -1);
	const cycleN = $derived(built ? Math.floor((t - AT.prompt) / CYCLE) : -1);
	const COIN_VALUE = 'X5';
	// u = s since the coin demo started: 0-0.45 it falls in, 0.45 the rig's `land` (the crown lifts and bursts),
	// 1.05 the value pops up, 1.9-2.45 it flies to the Collect, 2.45 the Collect takes it, 3.0-3.25 the crown comes back
	const D_FALL = 0; // no fall (Evtim, 2026-12-02: "remove the dropping of the coin, just flipping and flying is enough")
	const D_VALUE = D_FALL + 0.6;
	const D_FLY = 1.45;
	const D_HIT = 2.0;
	const D_BACK = 2.55;
	const D_END = 3.15;
	const coinU = $derived(cycleT);
	const coinDemo = $derived.by(() => {
		const u = coinU;
		const on = u >= 0 && u < D_END;
		const flyK = on ? clamp01((u - D_FLY) / (D_HIT - D_FLY)) : 0;
		return {
			on,
			// the still coin: the rig stands in for it during the demo (its first frame is the same picture), back at the end
			still: !on ? 1 : clamp01((u - D_BACK) / 0.25),
			// the rig plays its `land` once; the empty-faced coin (the game's own C_blank, as on the board) then holds
			// until the crown comes back (a finished track would snap the rig back to its crowned rest pose)
			rig: on && u >= D_FALL && u < D_FALL + 0.98,
			blank: on && u >= D_FALL + 0.95 && u < D_BACK + 0.25,
			// up on the coin, then over to the Collect: gone the moment it reaches it (Evtim, 2026-12-02)
			valueShown: on && u >= D_VALUE && u < D_HIT,
			valuePop: outBack(clamp01((u - D_VALUE) / 0.25)),
			flyK: flyK * flyK * (3 - 2 * flyK),
			arc: 4 * flyK * (1 - flyK),
			valueAlpha: 1 - clamp01((u - (D_END - 0.35)) / 0.3),
			hit: on ? bump(u, D_HIT + 0.08, 0.14) : 0,
			glow: on ? bump(u, D_HIT + 0.15, 0.35) : 0,
			reveal: on ? bump(u, D_VALUE + 0.05, 0.3) : 0,
		};
	});
	const potU = (i: number) => (cycleT < 0 ? -1 : cycleT - POT_AT[i] - lead);
	/** how far pot i's demo is in the spotlight: 0 = in its place, 1 = large over the intro */
	const spot = (i: number) => {
		if (!spotlight || cycleT < 0) return 0;
		const v = cycleT - POT_AT[i];
		const end = lead + DEMO_ACT[FEATURE_KEYS[i]] + SPOT_HOLD;
		if (v <= 0 || v >= end + SPOT_BACK) return 0;
		if (v < SPOT_IN) return outCubic(v / SPOT_IN);
		if (v <= end) return 1;
		const k = (v - end) / SPOT_BACK;
		return 1 - k * k * (3 - 2 * k);
	};
	// the words on the plate under the demo that starts take ONE short animation as it starts (Evtim, 2026-12-02:
	// "we should just play one short animation of the text, no need to loop it through the presentation"): a punch,
	// a flash of gold light, a small wiggle; back at rest within 0.8 s
	const TEXT_S = 0.8;
	const textFx = $derived(
		FEATURE_KEYS.map((_, i) => {
			const u = potU(i);
			if (cycleT < 0 || u < 0 || u > TEXT_S) return { scale: 1, glow: 0, tilt: 0 };
			return {
				scale: 1 + 0.18 * bump(u, 0.16, 0.2),
				glow: bump(u, 0.2, 0.42),
				tilt: 0.04 * Math.sin(u * TAU * 2.4) * (1 - clamp01(u / (TEXT_S * 0.85))),
			};
		}),
	);
	const potActive = (i: number) => potU(i) >= 0 && potU(i) < DEMO_ACT[FEATURE_KEYS[i]];
	/** how far pot i's demo has replaced its bag: 0 = the bag, 1 = the demo */
	const swapped = (i: number) =>
		cycleT < 0 ? 0 : Math.min(clamp01((cycleT - POT_AT[i]) / SWAP), clamp01((CYCLE - cycleT) / SWAP));
	// the panels' cell: the grown 6-row board must fit between FREE SPINS and the plates
	const SWASH_HALF = (w: number) => (w * UI_ART.swash_purple[1]) / UI_ART.swash_purple[0] / 2;
	const cell = $derived(
		Math.min(plan.pots.plateWidth * 0.125, (plan.pots.plateTop - (plan.free.y + SWASH_HALF(plan.free.width)) - 12) / 6.75),
	);
	// where each demo stands in the spotlight, in the pots row's units (origin: the plates' top, the block's middle):
	// as large as fits under the logo and over the plates, centred there
	const spotTargets = $derived.by(() => {
		const top = plan.logo.y + plan.logo.height / 2 + 18;
		const bottom = plan.pots.plateTop - 16;
		const width = plan.width * 0.94;
		return FEATURE_KEYS.map((key) => {
			const size = demoSize(key, cell);
			const scale = Math.min(width / size.width, (bottom - top) / size.height);
			const foot = (top + bottom) / 2 + (size.height * scale) / 2 + size.foot * scale;
			return { x: plan.width / 2 - plan.pots.x, y: foot - plan.pots.plateTop, scale, shadow: { y: -size.foot - size.height / 2, width: size.width * 1.4, height: size.height * 1.4 } };
		});
	});
	const potX = $derived.by(() => {
		const { width } = potRowSize(FEATURE_KEYS.length, plan.pots.plateWidth, plan.pots.gap);
		return FEATURE_KEYS.map((_, i) => -width / 2 + plan.pots.plateWidth / 2 + i * (plan.pots.plateWidth + plan.pots.gap));
	});
	const free = $derived({
		swash: outCubic(seg(AT.free, AT.free + 0.3)),
		word: enter(AT.free + 0.12, 0.4) * (1 + IDLE * (built ? 0.02 * Math.sin((t / 2.6) * TAU) : 0)),
	});
	const pops = $derived(FEATURE_KEYS.map((_, i) => enter(AT.pots + 0.16 * i, 0.45)));
	// WIN UP TO 58 726X (Evtim, 2026-12-02): the swash is brushed on, the line pops, and it swells gently every
	// few seconds once everything stands. The figure is config.topMaxWin, written in the player's language.
	const maxWin = $derived({
		swash: outCubic(seg(AT.max, AT.max + 0.3)),
		word: enter(AT.max + 0.1, 0.4) * (1 + IDLE * (built ? 0.035 * bump(beat(4.2, 0.6), 0.3, 0.3) : 0)),
	});
	// (the figure and its X in a left-to-right run of their own: in Arabic the line's direction pulled them apart)
	const MAX_WIN_TEXT = i18nDerived.winUpTo().replace('__0__', `\u202a${formatNumber(config.topMaxWin)}X\u202c`);

	// the gold motes: rising slowly, swaying, twinkling (deterministic, so a resize does not reshuffle them)
	const MOTES = Array.from({ length: 28 }, (_, i) => {
		const r = (k: number) => {
			const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
			return v - Math.floor(v);
		};
		return { x: r(1), y: r(2), speed: 0.035 + 0.05 * r(3), size: 0.006 + 0.012 * r(4), sway: 0.01 + 0.02 * r(5), freq: 0.15 + 0.3 * r(6), phase: r(7) * TAU, alpha: 0.18 + 0.32 * r(8) };
	});
	// a round soft light drawn once (white, tinted where it is used): the motes, the light behind the logo, the icons' glow
	const softLight = softLightTexture();
	const GOLD = 0xffc84a;

</script>

<Container zIndex={CURTAIN_Z + 1}>
	<FadeContainer {show}>
		<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={1} />
		<!-- the game's scene, blurred, drifting slowly -->
		<Container x={canvas.width / 2 + bg.x} y={canvas.height / 2 + bg.y} scale={bg.scale} filters={[blur]}>
			<Sprite key={cover.key} anchor={0.5} width={cover.width} height={cover.height} />
		</Container>
		<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.38} />
		<!-- gold motes rising through it -->
		{#each MOTES as mote, i (i)}
			{@const H = canvas.height + 60}
			{@const yy = ((mote.y - t * mote.speed) % 1 + 1) % 1}
			{@const size = Math.max(canvas.width, canvas.height) * mote.size}
			<BaseSprite
				texture={softLight}
				tint={GOLD}
				anchor={0.5}
				x={canvas.width * (mote.x + mote.sway * Math.sin(t * mote.freq * TAU + mote.phase))}
				y={yy * H - 30}
				width={size}
				height={size}
				alpha={IDLE * mote.alpha * (0.6 + 0.4 * Math.sin(t * 1.3 + mote.phase)) * Math.min(1, t / 1.2)}
				blendMode="add"
			/>
		{/each}

		<Container x={block.x} y={block.y} scale={block.scale}>
			<!-- a soft light breathing behind the logo -->
			<BaseSprite
				texture={softLight}
				tint={GOLD}
				anchor={0.5}
				x={plan.logo.x}
				y={plan.logo.y}
				width={logo.width * 1.6}
				height={logo.height * 1.7}
				alpha={logoMotion.alpha * (0.22 + IDLE * 0.08 * Math.sin((t / 3) * TAU))}
				blendMode="add"
			/>
			<Container x={plan.logo.x} y={plan.logo.y + logoMotion.y} scale={logoMotion.scale} rotation={logoMotion.rotation} alpha={logoMotion.alpha}>
				<Sprite key="phLogoStack" anchor={0.5} {...logo} />
			</Container>

			{#each [{ row: plan.coin, m: coinRow }, { row: plan.collect, m: collectRow }] as { row, m }, i (i)}
				<Container x={row.swash.x} y={row.swash.y} scale={{ x: m.swash, y: 1 }} alpha={Math.min(1, m.swash * 2)}>
					<Sprite key="swash_black.png" anchor={0.5} {...byWidth('swash_black', row.swash.width)} alpha={0.92} />
				</Container>
				<Container x={m.slide} alpha={m.text}>
					{#if i === 0}
						{#if plan.oneLine}
							<Lettering text={`${i18nDerived.introCoins()} ${i18nDerived.introCoinsText()}`} look="cream" size={40} x={row.text.x} y={row.text.y} wrapWidth={row.text.width} maxWidth={row.text.width} maxHeight={150} />
						{:else}
							<Lettering text={i18nDerived.introCoins()} look="cream" size={50} x={row.text.x} y={row.text.y - 44} maxWidth={row.text.width} />
							<Lettering text={i18nDerived.introCoinsText()} look="cream" size={32} x={row.text.x} y={row.text.y + 24} wrapWidth={row.text.width} maxWidth={row.text.width} maxHeight={84} />
						{/if}
					{:else}
						<Lettering text={i18nDerived.introCollectText()} look="cream" size={plan.oneLine ? 40 : 35} x={row.text.x} y={row.text.y} wrapWidth={row.text.width} maxWidth={row.text.width} maxHeight={150} />
					{/if}
				</Container>
			{/each}

			<!-- the Coin: its demo every 30 s (falls in, the rig's crown bursts, the value pops up and flies to the Collect) -->
			<BaseSprite
				texture={softLight}
				tint={GOLD}
				anchor={0.5}
				x={plan.coin.icon.x}
				y={plan.coin.icon.y}
				width={plan.coin.icon.height * 1.9}
				height={plan.coin.icon.height * 1.9}
				alpha={0.8 * coinDemo.reveal}
				blendMode="add"
			/>
			<!-- each part that comes and goes keeps its own persistent Container: pixi-svelte appends a remounted child at
			     the END of its parent, and the empty coin mounting late was drawn over the X5 (it "disappeared before flying") -->
			<Container>
				{#if coinDemo.rig}
					{#key cycleN}
						<Container x={plan.coin.icon.x} y={plan.coin.icon.y}>
							<SpineProvider key="phRigC" {...byHeight('C', plan.coin.icon.height)}>
								<SpineTrack trackIndex={0} animationName="land" />
							</SpineProvider>
						</Container>
					{/key}
				{/if}
			</Container>
			<Container>
				{#if coinDemo.blank}
					<Sprite key="C_blank.png" anchor={0.5} x={plan.coin.icon.x} y={plan.coin.icon.y} {...byHeight('C', plan.coin.icon.height)} />
				{/if}
			</Container>
			<Container
				x={plan.coin.icon.x}
				y={plan.coin.icon.y}
				scale={coinRow.icon}
				rotation={coinRow.spin}
				alpha={coinDemo.still}
			>
				<Sprite key="C.png" anchor={0.5} {...byHeight('C', plan.coin.icon.height)} />
			</Container>

			<!-- the Collect: takes the value with a pulse and a purple glow -->
			<BaseSprite
				texture={softLight}
				tint={0xd67bff}
				anchor={0.5}
				x={plan.collect.icon.x}
				y={plan.collect.icon.y}
				width={plan.collect.icon.height * 2}
				height={plan.collect.icon.height * 2}
				alpha={0.9 * coinDemo.glow}
				blendMode="add"
			/>
			<Container x={plan.collect.icon.x} y={plan.collect.icon.y} scale={collectRow.icon * (1 + 0.16 * coinDemo.hit)} rotation={collectRow.spin}>
				<Sprite key="X.png" anchor={0.5} {...byHeight('X', plan.collect.icon.height)} />
			</Container>

			<!-- the value: up on the coin's empty face, then over to the Collect -->
			<Container>
			{#if coinDemo.valueShown}
				<Container
					x={plan.coin.icon.x + (plan.collect.icon.x - plan.coin.icon.x) * coinDemo.flyK}
					y={plan.coin.icon.y + (plan.collect.icon.y - plan.coin.icon.y) * coinDemo.flyK - plan.coin.icon.height * 0.55 * coinDemo.arc}
					scale={coinDemo.valuePop * (1 - 0.1 * coinDemo.flyK) * (1 + 0.25 * coinDemo.hit)}
					alpha={coinDemo.valueAlpha}
				>
					<Lettering text={COIN_VALUE} look="white" size={plan.coin.icon.height * 0.34} x={0} y={0} maxWidth={plan.coin.icon.height * 0.7} />
				</Container>
			{/if}
			</Container>

			<!-- FREE SPINS -->
			<Container x={plan.free.x} y={plan.free.y} scale={{ x: free.swash, y: 1 }} alpha={Math.min(1, free.swash * 2)}>
				<Sprite key="swash_purple.png" anchor={0.5} {...byWidth('swash_purple', plan.free.width)} />
			</Container>
			<Container x={plan.free.x} y={plan.free.y - 3} scale={free.word} alpha={Math.min(1, free.word * 1.5)}>
				<Lettering text={i18nDerived.freeSpins()} look="cream" size={50} x={0} y={0} maxWidth={plan.free.width * 0.74} />
			</Container>

			<!-- the three pots, as the free spins intro shows the ones that opened: popping up one by one -->
			<Container x={plan.pots.x} y={plan.pots.plateTop}>
				<PotRow features={FEATURE_KEYS} plateWidth={plan.pots.plateWidth} gap={plan.pots.gap} {pops} {textFx} alive={false} bagIn={FEATURE_KEYS.map((_, i) => 1 - outCubic(clamp01(swapped(i) * 1.6)))} />
				<!-- each pot's feature, swapped in for its bag on its turn (PotDemo): the bag shrinks into the plate, the panel pops up -->
				{#each FEATURE_KEYS as key, i (key)}
					{@const k = swapped(i)}
					{@const s = spot(i)}
					{@const target = spotTargets[i]}
					<!-- the spotlight: out of its place to its large spot and back (the scale eased in log space) -->
					<Container x={potX[i] + (target.x - potX[i]) * s} y={target.y * s} scale={target.scale ** s}>
						<!-- a soft shadow under the large panel, so it stands off what it covers -->
						<BaseSprite texture={softLight} tint={0x000000} anchor={0.5} y={target.shadow.y} width={target.shadow.width} height={target.shadow.height} alpha={0.75 * s} />
						<Container y={-demoPanel(cell).rows4 / 2} scale={(0.55 + 0.45 * pops[i]) * (0.6 + 0.4 * outBack(clamp01((k - 0.25) / 0.75)))} alpha={Math.min(1, pops[i] * 1.5) * clamp01((k - 0.2) * 2)}>
							<Container y={demoPanel(cell).rows4 / 2}>
								<PotDemo kind={key} u={potU(i)} {cell} active={potActive(i)} />
							</Container>
						</Container>
					</Container>
				{/each}
			</Container>

			<!-- WIN UP TO 58 726X -->
			<Container x={plan.max.x} y={plan.max.y} scale={{ x: maxWin.swash, y: 1 }} alpha={Math.min(1, maxWin.swash * 2)}>
				<Sprite key="swash_purple.png" anchor={0.5} {...byWidth('swash_purple', plan.max.width)} />
			</Container>
			<Container x={plan.max.x} y={plan.max.y - 2} scale={maxWin.word} alpha={Math.min(1, maxWin.word * 1.5)}>
				<Lettering text={MAX_WIN_TEXT} look="cream" size={plan.max.size} x={0} y={0} maxWidth={plan.max.width * 0.8} />
			</Container>
		</Container>

		{#if !isReplay && built}
			<PressToContinue onpress={start} />
		{/if}
	</FadeContainer>
</Container>
