<script lang="ts">
	import { onMount } from 'svelte';

	import { Tween } from 'svelte/motion';
	import { sineInOut } from 'svelte/easing';

	import { BaseSprite, Container, PixiRectangle, SpineProvider, SpineTrack, Sprite, Text, Texture } from 'pixi-svelte';
	import { FadeContainer, ResponsiveBitmapText, ResponsiveText } from 'components-pixi';
	import { CanvasSizeRectangle } from 'components-layout';
	import { stateI18nDerived, stateUrlDerived } from 'state-shared';

	import config from '../game/config';
	import { getContext } from '../game/context';
	import { displayFont } from '../game/textStyles';
	import { softLight as softLightTexture } from '../game/softLight';
	import { stateReplay, setReplayStartHandler } from '../game/stateReplay.svelte';
	import { fill, formatTimes } from '../i18n/format';
	import { i18nDerived, showsBakedArt } from '../i18n/i18nDerived';
	import { CURTAIN_Z } from './Transition.svelte';
	import PressToContinue from './PressToContinue.svelte';
	import IntroBombCloner, { BOMB_CLONER_ACT } from './IntroBombCloner.svelte';

	type Props = {
		/** the press: this screen fades out while Game.svelte brings in the closed curtains */
		onstart: () => void;
	};

	/**
	 * The intro, shown once the HTML boot loader (LoaderGame) is gone. Set 3 (Evtim's
	 * into_2 pieces, 2026-11-19, packed by art-review/blast-shaft/build_intro_v3.py): his
	 * mine timbers fill the screen, the logo sits on their top beam, four timber panels
	 * that explain the game hang from the beam on chains (a row of four on wide screens;
	 * 2x2 on portrait and tablet, the second row hanging from the first), and WIN UP TO
	 * and the prompt are bare lettering under them, as in his two previews.
	 * Everything is placed off the background's beam, so the chains meet it at any screen
	 * shape; the background covers the screen and is never pushed so high that the beam
	 * leaves it. The set before: art-review/alt/intro_v2_2026-11-19/restore.sh.
	 * A press fades it out over the closed curtains (Game.svelte startGame), which
	 * then open on the game. Sits above the curtains' layer.
	 *
	 * It BUILDS UP and then PRESENTS the game (Evtim, 2026-12-03: "create some build up and
	 * presentation to the game intro, similiar to what we have in 3 pots game"), code only:
	 * the logo slams onto the beam, the panels drop out from behind the beam on their chains
	 * one by one (caught with a bounce and a swing; on upright screens the second row drops
	 * out from behind the first), their symbols pop in, WIN UP TO slams in, the prompt comes
	 * last. Then each panel in turn acts its feature with the game's own rigs: three winners
	 * charge, break apart and new ones drop in; the multiplier counts up; the bomb blows
	 * into a Wild and the cloner throws its copies, which all turn into one symbol
	 * (IntroBombCloner); the Scatter triggers. One clock (`t`) drives it all;
	 * prefers-reduced-motion and replay = built at once, still. A press starts the game at
	 * any moment. The still version: art-review/alt/intro_static_2026-12-03/restore.sh.
	 *
	 * Copy is short and social-safe (no pay/bet/buy); English keys, translated
	 * through the game's messagesMap.
	 *
	 * Replay mode (Kraken's pattern): only the timbers and the logo; no panels, no
	 * prompt. The HTML replay card (ReplayOverlay) shows over it and its Start Replay
	 * button runs the same start as the press.
	 */
	const props: Props = $props();
	const context = getContext();
	const isReplay = stateUrlDerived.replay();

	type PanelId = 'anywhere' | 'multipliers' | 'bombs' | 'freeSpins';
	// art: the title's English lettering (frame, its size in the panel's pixels and the
	// shift that puts its ink on the title's line)
	type Lettering = { key: string; w: number; h: number; dx: number; dy: number };
	const PANELS: { id: PanelId; title: string; art: Lettering; text: string }[] = [
		{
			id: 'anywhere',
			title: 'WIN ANYWHERE',
			art: { key: 'bs_i_t_wa.png', w: 346, h: 58, dx: 0.5, dy: 3.5 },
			text: '8 or more of a symbol anywhere win. Winners tumble away and new symbols drop in.',
		},
		{
			id: 'multipliers',
			title: 'MULTIPLIERS',
			art: { key: 'bs_i_t_m.png', w: 311, h: 54, dx: 1, dy: 0 },
			text: 'Collected into one total that multiplies every win after it.',
		},
		{
			id: 'bombs',
			title: 'BOMBS & CLONERS',
			art: { key: 'bs_i_t_bc.png', w: 353, h: 57, dx: -0.5, dy: 1 },
			text: 'Bombs blast their area and leave a Wild. Cloners turn symbols into copies of one.',
		},
		{
			id: 'freeSpins',
			title: 'FREE SPINS',
			art: { key: 'bs_i_t_fs.png', w: 280, h: 55, dx: 0.5, dy: -0.5 },
			text: '4 or more Scatters award 10 to 20 Free Spins. The multiplier keeps growing.',
		},
	];

	let started = $state(false);
	// Pixi Text rasterises with whatever face is resolved at its first draw, so the
	// copy waits for the self-hosted fonts as well as the assets
	let fontsReady = $state(false);
	onMount(() => {
		Promise.all(
			['32px "Alfa Slab One"', '32px "Black Ops One"', '400 32px Inter', '700 32px Inter'].map((face) =>
				document.fonts?.load(face).catch(() => undefined),
			),
		).then(() => (fontsReady = true));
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

	// ---- the art ----
	// his two backgrounds and the rows of their top beam (the chains hang from its underside,
	// a straight edge on both: the last lit row is 136-137 / 261-262 all along)
	const BGS = {
		wide: { key: 'bsIntroBgWide', w: 1672, h: 941, beamTop: 63, beamBottom: 137 },
		tall: { key: 'bsIntroBgTall', w: 958, h: 1642, beamTop: 158, beamBottom: 262 },
	};
	const PLATE = { w: 435, h: 480 };
	const PLATE_ASPECT = PLATE.w / PLATE.h;
	// the chain, cut to its links (68 px wide); drawn at CHAIN_SCALE of the panel's scale,
	// as in his previews
	const CHAIN_SCALE = 0.47;
	// the logo's lettering fills its 2172x724 canvas's width, 337 px tall
	const LOGO = { w: 2172, h: 724, inkAspect: 2172 / 337 };
	// the English lettering: frame and ink sizes in the old panel units (the atlas holds
	// them at 2x), and the shift from the frame's middle to the ink's
	const WIN_UP_TO = { key: 'bs_i_t_wut.png', w: 769, h: 103, inkW: 733, inkH: 87.5, dx: 16.5, dy: -1.25 };
	const PRESS = { key: 'bs_i_t_patc.png', w: 802, h: 77, inkW: 680.5, inkH: 46.5, dx: 0.25, dy: 0.75 };
	// the English lettering (showsBakedArt); the other languages draw the same words as text
	const bakedArt = showsBakedArt();
	const topMaxWin = Math.max(...Object.values(config.betModes).map((mode) => mode.max_win));
	// bs_i_t_wut.png says 22 924X: only while that is the game's top max win
	const winArt = bakedArt && topMaxWin === 22924;

	// ---- layout ----
	// Per layout, in panel heights unless named otherwise: the gap between panels (panel
	// widths), the chains' visible length under the beam and between the rows (and how far
	// they may grow when the screen has room), the logo's lettering height (beam heights),
	// WIN UP TO's gap and lettering height, the room between it and the prompt, the prompt's
	// lettering width (of the screen) and its centre (of the screen's height), the chains'
	// places across a panel.
	const SPECS = {
		desktop: { cols: 4, gapX: 0.105, maxW: 0.97, chainTop: 0.23, chainTopMax: 0.42, gapY: 0, gapYMax: 0, logoInk: 1.6, logoMaxW: 0.6, winGap: 0.055, winH: 0.2, winMaxW: 0.8, pressGap: 0.22, pressW: 0.4, pressMaxH: 0.05, pressY: 0.931, chains: [0.24, 0.76] },
		landscape: { cols: 4, gapX: 0.105, maxW: 0.97, chainTop: 0.23, chainTopMax: 0.42, gapY: 0, gapYMax: 0, logoInk: 1.6, logoMaxW: 0.6, winGap: 0.055, winH: 0.2, winMaxW: 0.8, pressGap: 0.22, pressW: 0.4, pressMaxH: 0.05, pressY: 0.931, chains: [0.24, 0.76] },
		tablet: { cols: 2, gapX: 0.13, maxW: 0.9, chainTop: 0.1, chainTopMax: 0.35, gapY: 0.09, gapYMax: 0.25, logoInk: 1.3, logoMaxW: 0.66, winGap: 0.07, winH: 0.16, winMaxW: 0.86, pressGap: 0.24, pressW: 0.6, pressMaxH: 0.035, pressY: 0.945, chains: [0.5] },
		portrait: { cols: 2, gapX: 0.13, maxW: 0.95, chainTop: 0.1, chainTopMax: 0.35, gapY: 0.09, gapYMax: 0.25, logoInk: 1.3, logoMaxW: 0.66, winGap: 0.07, winH: 0.16, winMaxW: 0.86, pressGap: 0.24, pressW: 0.7, pressMaxH: 0.03, pressY: 0.948, chains: [0.5] },
	} as const;
	// how far a chain runs on behind the panel it holds, in panel heights
	const CHAIN_TUCK = 0.1;
	// and how far up into the beam (it is pulled down a little as a panel is caught)
	const CHAIN_EXTRA = 0.1;

	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const spec = $derived(SPECS[context.stateLayoutDerived.layoutType()] ?? SPECS.desktop);

	const layout = $derived.by(() => {
		const { width: W, height: H } = canvas;
		const bg = spec.cols === 2 ? BGS.tall : BGS.wide;
		// the background covers the screen, centred, but never so high that the beam
		// (and half its height above it, for the logo) leaves the top
		const s = Math.max(W / bg.w, H / bg.h);
		const beamH = (bg.beamBottom - bg.beamTop) * s;
		const oy = Math.min(0, Math.max((H - bg.h * s) / 2, beamH * 0.5 - bg.beamTop * s));
		const beamTop = oy + bg.beamTop * s;
		const beamBottom = oy + bg.beamBottom * s;

		// the prompt's lettering
		const pressW = Math.min(W * spec.pressW, H * spec.pressMaxH * (PRESS.inkW / PRESS.inkH));
		const pressH = pressW * (PRESS.inkH / PRESS.inkW);
		const pressY = H * spec.pressY;

		// the chains, the panels and WIN UP TO share what is between the beam and the prompt
		const rows = 4 / spec.cols;
		const span = pressY - pressH / 2 - beamBottom;
		const units = spec.chainTop + rows + (rows - 1) * spec.gapY + spec.winGap + spec.winH + spec.pressGap;
		const ph = Math.min(span / units, (W * spec.maxW) / ((spec.cols + (spec.cols - 1) * spec.gapX) * PLATE_ASPECT));
		const pw = ph * PLATE_ASPECT;
		// room left over (a screen narrower than the art's shape): longer chains first,
		// then the rest either side of WIN UP TO
		let rest = Math.max(0, span - units * ph);
		const take = (most: number) => {
			const used = Math.min(rest, Math.max(0, most));
			rest -= used;
			return used;
		};
		const chainTop = spec.chainTop * ph + take((spec.chainTopMax - spec.chainTop) * ph);
		const gapY = spec.gapY * ph + (rows > 1 ? take((spec.gapYMax - spec.gapY) * ph) : 0);
		const top = beamBottom + chainTop;
		const blockW = spec.cols * pw + (spec.cols - 1) * spec.gapX * pw;
		const x0 = (W - blockW) / 2;
		const panels = [0, 1, 2, 3].map((i) => ({
			x: x0 + (i % spec.cols) * pw * (1 + spec.gapX),
			y: top + Math.floor(i / spec.cols) * (ph + gapY),
		}));
		const blockBottom = top + rows * ph + (rows - 1) * gapY;
		// the logo fills the beam, but never outgrows the panels under it (his portrait
		// preview: 0.72 of their width)
		const logoW = Math.min(beamH * spec.logoInk * LOGO.inkAspect, W * spec.logoMaxW, blockW * 0.75);

		// WIN UP TO, never wider than winMaxW of the screen
		const winW = Math.min(spec.winH * ph * (WIN_UP_TO.inkW / WIN_UP_TO.inkH), W * spec.winMaxW);
		const winH = winW * (WIN_UP_TO.inkH / WIN_UP_TO.inkW);
		const winY = blockBottom + spec.winGap * ph + rest / 2 + winH / 2;

		return {
			W,
			H,
			cols: spec.cols,
			rows,
			ph,
			pw,
			gapY,
			chainTop,
			beamBottom,
			// the background's own rows down to the beam's underside, for the strip drawn over the panels
			bg: { key: bg.key, x: W / 2, y: oy + (bg.h * s) / 2, w: bg.w * s, h: bg.h * s, top: oy, beamRows: bg.beamBottom / bg.h },
			logo: { x: W / 2, y: (beamTop + beamBottom) / 2, w: logoW, h: (logoW * LOGO.h) / LOGO.w },
			k: ph / PLATE.h,
			panels,
			// the chains' lengths: from inside the beam to behind the first row's panels, and
			// (2x2) from behind a first-row panel to behind the one hanging from it
			chainLen: { top: (CHAIN_EXTRA + CHAIN_TUCK) * ph + chainTop, low: gapY + 2 * CHAIN_TUCK * ph },
			win: { x: W / 2, y: winY, w: winW, h: winH },
			// a translation drawn as text may run wider than the English art
			press: { x: W / 2, y: pressY, w: pressW, h: pressH, maxW: Math.min(W * 0.92, pressW * 1.4) },
			winMaxW: Math.min(W * 0.92, winW * 1.25),
		};
	});

	// The chain cut to the two lengths needed (its top is the art's own flat cut, the other
	// end is cut behind a panel): textures on the atlas frame's own pixels.
	const chainFrame = $derived(context.stateApp.loadedAssets?.['bs_i_chain.png'] as Texture | undefined);
	const chainScale = $derived(CHAIN_SCALE * layout.k);
	const chainTextures = $derived.by(() => {
		if (!chainFrame) return null;
		const frame = chainFrame.frame;
		const cut = (len: number) => {
			const h = Math.max(1, Math.min(frame.height, Math.round(len / chainScale)));
			return new Texture({ source: chainFrame.source, frame: new PixiRectangle(frame.x, frame.y, frame.width, h) });
		};
		return { top: cut(layout.chainLen.top), low: layout.rows > 1 ? cut(layout.chainLen.low) : null };
	});
	// The background's top rows, beam included, drawn again OVER the panels and chains: a
	// panel waiting to drop is hidden behind the beam, and a chain runs up into it.
	const stripTexture = $derived.by(() => {
		const texture = context.stateApp.loadedAssets?.[layout.bg.key] as Texture | undefined;
		if (!texture?.source) return null;
		const frame = texture.frame;
		return new Texture({
			source: texture.source,
			frame: new PixiRectangle(frame.x, frame.y, frame.width, Math.round(frame.height * layout.bg.beamRows)),
		});
	});

	// panel inner geometry, in the panel's own pixels (435x480; the hazard stripe from 408):
	// the symbols, the title, then up to 4 lines of copy down to the stripe
	const ART_Y = 122;
	const ART_H = 136;
	const TITLE_Y = 230;
	const TEXT_Y = 266;
	const TEXT_BOTTOM = 398;
	const TEXT_W = 340;

	/**
	 * The copy's size: 24 panel pixels, or smaller where a translation's wrapped lines
	 * would run onto the stripe (translations run up to ~40% longer than the English the
	 * panels were sized for; English keeps its size on every layout). One size for all
	 * four panels, found by wrapping the way Pixi does: at spaces, and per character
	 * where a word is wider than the line (breakWords: a CJK sentence has no spaces at
	 * all). Measured in panel pixels, drawn at k times that (a Text is never scaled).
	 */
	const TEXT_SIZE = 24;
	const LINE_HEIGHT = 1.22;
	const measure = document.createElement('canvas').getContext('2d');
	const wrappedLines = (text: string, width: number) => {
		if (!measure) return 1;
		const space = measure.measureText(' ').width;
		let lines = 1;
		let line = 0;
		for (const word of text.split(' ')) {
			const wordWidth = measure.measureText(word).width;
			if (wordWidth > width) {
				if (line > 0) lines++;
				line = 0;
				for (const char of word) {
					const charWidth = measure.measureText(char).width;
					if (line + charWidth > width) {
						lines++;
						line = 0;
					}
					line += charWidth;
				}
			} else if (line > 0 && line + wordWidth > width) {
				lines++;
				line = wordWidth;
			} else {
				line += wordWidth;
			}
			line += space;
		}
		return lines;
	};
	const textSize = $derived.by(() => {
		if (!fontsReady || !measure) return TEXT_SIZE;
		const texts = PANELS.map((panel) => stateI18nDerived.translate(panel.text));
		// Chinese, Japanese and Korean fall back to a system face whose lines sit lower
		// and fuller than Inter's: they get less of the room (measured: ja ran onto the rail)
		const dense = texts.some((text) => /[　-鿿가-힯]/.test(text));
		const room = (TEXT_BOTTOM - TEXT_Y) * (dense ? 0.84 : 1);
		for (let size = TEXT_SIZE; size > TEXT_SIZE * 0.62; size -= 0.5) {
			measure.font = `400 ${size}px Inter, sans-serif`;
			if (texts.every((text) => wrappedLines(text, TEXT_W) * size * LINE_HEIGHT <= room)) {
				return size;
			}
		}
		return TEXT_SIZE * 0.62;
	});

	// the lettering's colours, for the words drawn as text
	const lettering = (fontSize: number) => ({
		fontFamily: displayFont(),
		fontSize,
		fill: '#f6b01c',
		letterSpacing: 1,
		align: 'center' as const,
		stroke: { color: '#3a1c06', width: Math.max(2, fontSize * 0.1) },
		dropShadow: { color: '#000000', alpha: 0.7, blur: 2, distance: Math.max(1, fontSize * 0.06), angle: Math.PI / 2 },
	});
	// the copy on the bare wood: a soft dark shadow keeps it off the grain
	const textStyle = $derived({
		fontFamily: ['Inter', 'sans-serif'],
		fontSize: textSize * layout.k,
		fill: '#f6eedc',
		align: 'center' as const,
		lineHeight: textSize * layout.k * LINE_HEIGHT,
		wordWrap: true,
		wordWrapWidth: TEXT_W * layout.k,
		breakWords: true,
		dropShadow: { color: '#000000', alpha: 0.85, blur: Math.max(1, 3 * layout.k), distance: Math.max(1, 1.5 * layout.k), angle: Math.PI / 2 },
	});

	// The panels' symbols are the intro atlas's own bs_i_sym_* frames: the game's symbol
	// art at twice the board's size (Evtim, 2026-11-18: the intro's symbols were "a bit
	// blurry": it drew the board's 297x321 sprites enlarged). Same proportions.
	const SYM = { w: 297, h: 321 };
	const symW = (h: number) => (h * SYM.w) / SYM.h;

	// ---- motion: one clock, `t` = seconds since the intro was first seen ----
	const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	// built at once and still: reduced motion, and replay (only the timbers and the logo show)
	const STILL = reduced || isReplay;
	const IDLE = STILL ? 0 : 1;
	// debug: ?introLoop=1 plays the build-up again every 7 s, ?introAt=1.2 holds the clock there (for stills)
	const query = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
	const LOOP = !!query?.has('introLoop');
	const HOLD_AT = query?.has('introAt') ? Number(query.get('introAt')) : NaN;
	let t = $state(STILL ? 600 : Number.isFinite(HOLD_AT) ? HOLD_AT : 0);
	onMount(() => {
		const app = context.stateApp.pixiApplication;
		if (!app || STILL || Number.isFinite(HOLD_AT)) return;
		// The build-up waits until nothing covers the canvas: the HTML boot loader (LoaderGame)
		// fades out after the load and the studio ident (StudioIntro) may still be playing.
		// Wall-clock time: a slow frame must not slow it down (Pixi caps its own step at 0.1 s).
		let uncovered = false;
		let last = performance.now();
		const tick = () => {
			const now = performance.now();
			const dt = Math.min(0.5, (now - last) / 1000);
			last = now;
			if (!show) return;
			if (!uncovered) uncovered = !document.querySelector('.loader-wrap, .studio-intro');
			if (uncovered) t += dt;
			if (LOOP && t > 7) t = 0;
		};
		app.ticker.add(tick);
		return () => app.ticker.remove(tick);
	});

	const TAU = Math.PI * 2;
	const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
	const seg = (a: number, b: number) => clamp01((t - a) / (b - a));
	const outCubic = (x: number) => 1 - (1 - x) ** 3;
	const outBack = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2);
	const bump = (x: number, c: number, w: number) => (Math.abs(x - c) >= w ? 0 : Math.cos(((x - c) / w) * (Math.PI / 2)) ** 2);
	// a ring that dies away: a caught panel's bounce and swing. Exactly 0 after 4 s, so
	// everything comes to rest on whole pixels (a Text that stays turned is soft)
	const ring = (tau: number, amp: number, decay: number, freq: number) =>
		tau <= 0 || tau > 4 ? 0 : amp * Math.exp(-decay * tau) * Math.sin(TAU * freq * tau);
	const rand = (i: number, k: number) => {
		const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
		return v - Math.floor(v);
	};

	// ---- the build-up's beats, s ----
	const DROP = 0.38; // a panel's fall, from behind the beam to the end of its chain
	const beats = $derived.by(() => {
		// one by one along a row; the second row (2x2) after the first is caught
		const start = [0, 1, 2, 3].map((i) => 0.72 + 0.16 * (i % layout.cols) + 0.55 * Math.floor(i / layout.cols));
		const caught = start.map((at) => at + DROP);
		const win = Math.max(...caught) + 0.3;
		return { logo: 0.15, logoLand: 0.47, start, caught, win, winLand: win + 0.24, prompt: win + 0.62 };
	});
	const built = $derived(t >= beats.prompt);

	// ---- the presentations, one panel after the other once everything stands ----
	// each act's length (s), a pause between two, then all four rest before it starts over
	const ACT = [3.0, 2.1, BOMB_CLONER_ACT, 2.0];
	const ACT_GAP = 0.35;
	const LEAD = 0.9;
	const REST = 2.2;
	const RESET = 0.4; // the multiplier and the bomb's panel go back to where they started
	const ACT_AT = ACT.reduce<number[]>((at, _, i) => [...at, i === 0 ? 0 : at[i - 1] + ACT[i - 1] + ACT_GAP], []);
	const CYCLE = ACT_AT[3] + ACT[3] + REST + RESET;
	const cycleT = $derived(IDLE && t >= beats.prompt + LEAD ? (t - beats.prompt - LEAD) % CYCLE : -1);
	const cycleN = $derived(cycleT < 0 ? -1 : Math.floor((t - beats.prompt - LEAD) / CYCLE));
	/** s since panel i's act started in this cycle (negative: not yet) */
	const actU = (i: number) => (cycleT < 0 ? -1 : cycleT - ACT_AT[i]);
	const resetK = $derived(cycleT < 0 ? 0 : clamp01((cycleT - (CYCLE - RESET)) / RESET));
	// the panel that presents is nudged on its chains, its title takes one short punch
	const nudge = (i: number) => ring(actU(i), i % 2 ? -0.014 : 0.014, 1.6, 0.9);
	const titleFx = (i: number) => {
		const u = actU(i);
		return u < 0 || u > 0.8 ? { scale: 1, glow: 0 } : { scale: 1 + 0.14 * bump(u, 0.16, 0.2), glow: bump(u, 0.22, 0.45) };
	};
	/** panel i's symbols pop in once it hangs */
	const pop = (i: number) => outBack(seg(beats.caught[i] + 0.1, beats.caught[i] + 0.55));
	/** its rigs may loop from here on */
	const settled = (i: number) => IDLE === 1 && t >= beats.caught[i] + 0.8;

	// ---- the panels on their chains: one unit per column, hung from the beam's underside ----
	const units = $derived(
		Array.from({ length: layout.cols }, (_, c) => {
			const low = c + layout.cols;
			const side = c % 2 ? -1 : 1;
			// falls (gravity), is caught, bounces on the chain
			const fall = (i: number, from: number) => {
				const u = seg(beats.start[i], beats.caught[i]);
				return u < 1 ? -from * (1 - u * u) : ring(t - beats.caught[i], 0.045 * layout.ph, 7, 3);
			};
			const lowY = layout.rows > 1 ? fall(low, layout.ph + layout.gapY) : 0;
			return {
				x: layout.panels[c].x + layout.pw / 2,
				y: fall(c, layout.chainTop + layout.ph + 4),
				rotation: ring(t - beats.caught[c], 0.03 * side, 1.5, 0.85) + nudge(c),
				low:
					layout.rows > 1
						? {
								index: low,
								y: lowY,
								rotation: ring(t - beats.caught[low], -0.035 * side, 1.5, 1.05) + nudge(low),
								// its chain shows once all of it is behind the panel above
								chain: lowY > -(1 - CHAIN_TUCK) * layout.ph + 2,
							}
						: null,
			};
		}),
	);

	// ---- impacts: each shakes the screen a little and knocks dust off the timber ----
	type Impact = { at: number; x: number; y: number; w: number; grains: number; puffs: number; power: number };
	const impacts = $derived.by(() => {
		const list: Impact[] = [
			{ at: beats.logoLand, x: layout.logo.x, y: layout.beamBottom, w: layout.logo.w * 0.95, grains: 18, puffs: 5, power: 1 },
			...layout.panels.map((panel, i) => ({
				at: beats.caught[i],
				x: panel.x + layout.pw / 2,
				y: i < layout.cols ? layout.beamBottom : panel.y - layout.gapY,
				w: layout.pw * 0.8,
				grains: 7,
				puffs: 2,
				power: 0.4,
			})),
			{ at: beats.winLand, x: layout.win.x, y: layout.win.y + layout.win.h * 0.4, w: layout.win.w * 0.9, grains: 10, puffs: 4, power: 0.6 },
		];
		// at rest a trickle of dust falls from the beam now and then
		if (IDLE && built) {
			const n = Math.floor((t - beats.prompt) / 4.6);
			for (const m of [n - 1, n]) {
				if (m < 0) continue;
				list.push({ at: beats.prompt + 1.6 + m * 4.6, x: layout.W * (0.14 + 0.72 * rand(m, 11)), y: layout.beamBottom, w: layout.pw * 0.25, grains: 9, puffs: 1, power: 0 });
			}
		}
		return list;
	});
	const shake = $derived.by(() => {
		let x = 0;
		let y = 0;
		impacts.forEach((impact, e) => {
			const age = t - impact.at;
			if (age < 0 || age > 0.35 || !impact.power) return;
			const k = impact.power * layout.H * 0.006 * Math.exp(-age * 13);
			x += k * Math.sin(age * 83 + e * 2.1);
			y += k * Math.cos(age * 67 + e * 1.3);
		});
		return { x, y };
	});
	const DUST = 0xb9a07a;
	const dust = $derived.by(() => {
		const out: { id: number; x: number; y: number; size: number; alpha: number }[] = [];
		impacts.forEach((impact, e) => {
			const age = t - impact.at;
			if (age < 0 || age > 1.8) return;
			// a trickle is told apart from a build-up impact by its time (ids must not collide)
			const seed = Math.round(impact.at * 10) + e * 7;
			for (let j = 0; j < impact.grains + impact.puffs; j++) {
				const r = (k: number) => rand(seed * 31 + j, k);
				const a = age - r(1) * 0.14;
				const life = j < impact.puffs ? 0.9 + 0.7 * r(2) : 0.55 + 0.5 * r(2);
				if (a < 0 || a > life) continue;
				const k = a / life;
				const x = impact.x + (r(3) - 0.5) * impact.w;
				if (j < impact.puffs) {
					// a soft puff that swells and sinks slowly
					out.push({ id: seed * 100 + j, x: x + (r(4) - 0.5) * layout.ph * 0.1 * a, y: impact.y + layout.ph * (0.02 + 0.09 * a), size: layout.ph * (0.1 + 0.2 * k), alpha: 0.2 * (1 - k) * Math.min(1, a * 12) });
				} else {
					// a grain that falls
					out.push({ id: seed * 100 + j, x: x + (r(4) - 0.5) * layout.ph * 0.05 * a, y: impact.y + layout.ph * (0.9 + 1.4 * r(5)) * a * a, size: layout.ph * (0.008 + 0.014 * r(6)), alpha: 0.75 * (1 - k * k) });
				}
			}
		});
		return out;
	});

	// ---- the scene: fades in pushed in a little, settles; shaken by the impacts ----
	const scene = $derived({ scale: 1 + 0.05 * (1 - outCubic(seg(0, 1.3))), alpha: seg(0, 0.35) });
	// dust in the lantern light, drifting (deterministic, so a resize does not reshuffle it)
	const MOTES = Array.from({ length: 22 }, (_, i) => ({
		x: rand(i, 1),
		y: rand(i, 2),
		speed: 0.012 + 0.02 * rand(i, 3),
		size: 0.004 + 0.008 * rand(i, 4),
		sway: 0.01 + 0.02 * rand(i, 5),
		freq: 0.05 + 0.1 * rand(i, 6),
		phase: rand(i, 7) * TAU,
		alpha: 0.1 + 0.22 * rand(i, 8),
	}));
	const softLight = softLightTexture();
	const GOLD = 0xffc45a;

	// the logo slams onto the beam, then breathes under a lantern's light
	const logoMotion = $derived.by(() => {
		const k = seg(beats.logo, beats.logoLand);
		const breath = IDLE * seg(beats.prompt, beats.prompt + 1.2) * 0.012 * Math.sin((t / 3.4) * TAU);
		return {
			scale: (k < 1 ? 1 + 1.5 * (1 - k * k * k) : 1 - ring(t - beats.logoLand, 0.05, 8, 3.2)) + breath,
			alpha: seg(beats.logo, beats.logo + 0.1),
			flash: bump(t, beats.logoLand + 0.05, 0.24),
			// a lantern's unsteady light
			light: 0.16 + IDLE * 0.04 * (Math.sin(t * 2.1) + 0.6 * Math.sin(t * 5.3 + 1)),
		};
	});
	// WIN UP TO slams in under the panels, then swells gently every few seconds
	const winMotion = $derived.by(() => {
		const k = seg(beats.win, beats.winLand);
		const swell = built && IDLE ? 0.035 * bump(((t - beats.prompt) % 4.2) - 0.6, 0.3, 0.3) : 0;
		return {
			scale: (k < 1 ? 1 + 1.1 * (1 - k * k * k) : 1 - ring(t - beats.winLand, 0.045, 8, 3.2)) + swell,
			alpha: seg(beats.win, beats.win + 0.1),
			flash: bump(t, beats.winLand + 0.05, 0.22),
		};
	});
	const promptIn = $derived(seg(beats.prompt, beats.prompt + 0.4));

	// ---- act 1, WIN ANYWHERE: three winners charge (`prewin`), break apart in their own
	// pieces (the game's bsShatter rig) and three new ones drop in (`land`) ----
	// drawn in this order (the middle one in front); `late` staggers the three that drop in
	const TRIO = [
		{ id: 'h2', still: 'bs_i_sym_h2.png', rig: 'msH2Anim', pattern: 'b', x: -0.82, y: 0.03, rotation: -0.05, size: 0.9, late: 0 },
		{ id: 'h3', still: 'bs_i_sym_h3.png', rig: 'msH3Anim', pattern: 'c', x: 0.82, y: 0.03, rotation: 0.05, size: 0.9, late: 0.16 },
		{ id: 'h1', still: 'bs_i_sym_h1.png', rig: 'msH1Anim', pattern: 'a', x: 0, y: 0, rotation: 0, size: 1, late: 0.08 },
	] as const;
	const PREWIN_S = 1.0;
	const BREAK_S = 0.8; // the rig's break is 0.84 s and ends empty
	const DROP_IN = PREWIN_S + BREAK_S + 0.2;
	const trioPhase = (u: number, late: number) =>
		u < 0
			? 'still'
			: u < PREWIN_S
				? 'prewin'
				: u < PREWIN_S + BREAK_S
					? 'break'
					: u < DROP_IN + late
						? 'gone'
						: u < DROP_IN + late + 0.1
							? 'fall'
							: u < DROP_IN + late + 0.65
								? 'land'
								: 'still';

	// ---- act 2, MULTIPLIERS: the value on the tile climbs ----
	const MULT_STEPS = [
		{ at: 0.25, text: 'x20' },
		{ at: 0.8, text: 'x50' },
		{ at: 1.35, text: 'x100' },
	];
	// The digits overlapped (Evtim, 2026-12-03, x20 / x50 / x100): the tickup-multipliers face
	// advances 172 units a digit while a round digit's art with its rim is 205-217 wide, so
	// two round digits in a row lie over each other. The intro spaces them out (the board's
	// tiles and plate use the face as it is). The text and style are values of their own so
	// the per-frame motion below does not hand Pixi a new style object every frame.
	const MULT_SPACING = 0.11; // of the font size: rims just touch
	const multiplierText = $derived.by(() => {
		const u = actU(1);
		return (resetK > 0.5 ? undefined : [...MULT_STEPS].reverse().find((s) => u >= s.at))?.text ?? 'x10';
	});
	const multiplierStyle = $derived.by(() => {
		const fontSize = ART_H * layout.k * 0.5;
		return { fontFamily: 'tickup-multipliers', fontSize, fill: 0xffffff, letterSpacing: fontSize * MULT_SPACING };
	});
	const multiplier = $derived.by(() => {
		const u = actU(1);
		const hits = MULT_STEPS.reduce((sum, s, i) => sum + bump(u, s.at + 0.06, 0.15) * (i === 2 ? 1.3 : 1), 0);
		return { scale: (1 + 0.32 * hits) * (1 - 0.3 * bump(resetK, 0.5, 0.5)), glow: hits };
	});

	// ---- act 3, BOMBS & CLONERS: IntroBombCloner (the bomb leaves a Wild, the cloner throws
	// its copies, all of them turn into one symbol) ----

	// ---- act 4, FREE SPINS: the Scatter triggers (`prewin`); it breathes between acts (`idle`) ----
	const scatterTriggers = $derived(actU(3) >= 0 && actU(3) < 1.6);

	// the prompt breathes (a fade, never a bounce), as PressToContinue's does
	const BREATH_MS = 900;
	const promptAlpha = new Tween(1, { duration: BREATH_MS, easing: sineInOut });
	onMount(() => {
		let bright = true;
		const id = setInterval(() => {
			bright = !bright;
			promptAlpha.set(bright ? 1 : 0.55);
		}, BREATH_MS);
		return () => clearInterval(id);
	});
</script>

<!-- One panel: the plate and what is on it, origin = the middle of the plate's top edge.
     Each part that comes and goes keeps a persistent Container of its own: pixi-svelte
     appends a remounted child at the END of its parent, so a rig mounting late would be
     drawn over what should cover it. -->
{#snippet panelBody(i: number)}
	{@const panel = PANELS[i]}
	{@const k = layout.k}
	{@const artH = ART_H * k}
	{@const p = pop(i)}
	{@const title = titleFx(i)}
	<Container>
		<Sprite key="bs_i_plate.png" x={(-PLATE.w / 2) * k} width={PLATE.w * k} height={PLATE.h * k} />
	</Container>
	<Container y={ART_Y * k}>
		{#if panel.id === 'anywhere'}
			{@const u = actU(0)}
			<!-- three highs side by side, barely overlapping, the middle one in front -->
			{#each TRIO as sym (sym.id)}
				{@const phase = trioPhase(u, sym.late)}
				{@const f = phase === 'fall' ? clamp01((u - DROP_IN - sym.late) / 0.1) : 1}
				{@const h = artH * sym.size}
				<Container
					x={symW(artH) * sym.x}
					y={artH * sym.y - (phase === 'fall' ? artH * 0.5 * (1 - f * f) : 0)}
					rotation={sym.rotation}
					scale={p}
				>
					<Container>
						<Sprite key={sym.still} anchor={0.5} width={symW(h)} height={h} alpha={phase === 'still' ? 1 : phase === 'fall' ? f : 0} />
					</Container>
					<Container>
						{#if phase === 'prewin' || phase === 'land'}
							{#key `${cycleN}-${phase}`}
								<SpineProvider key={sym.rig} width={symW(h)} height={h}>
									<SpineTrack trackIndex={0} animationName={phase} />
								</SpineProvider>
							{/key}
						{/if}
					</Container>
					<Container>
						{#if phase === 'break'}
							{#key cycleN}
								<SpineProvider key="bsShatter" width={symW(h)} height={h}>
									<SpineTrack trackIndex={0} animationName={`sym_${sym.id}_${sym.pattern}`} />
									<SpineTrack trackIndex={1} animationName={`break_${sym.pattern}`} />
								</SpineProvider>
							{/key}
						{/if}
					</Container>
				</Container>
			{/each}
		{:else if panel.id === 'multipliers'}
			<BaseSprite texture={softLight} tint={GOLD} anchor={0.5} width={artH * 2.2} height={artH * 2.2} alpha={0.55 * Math.min(1, multiplier.glow)} blendMode="add" />
			<Container scale={p}>
				<Sprite key="bs_i_sym_mult.png" anchor={0.5} width={symW(artH)} height={artH} />
				<Container scale={multiplier.scale}>
					<!-- fitted to the tile as the board's multipliers are -->
					<ResponsiveBitmapText anchor={0.5} text={multiplierText} maxWidth={symW(artH) * 0.86} style={multiplierStyle} />
				</Container>
			</Container>
		{:else if panel.id === 'bombs'}
			<IntroBombCloner u={actU(2)} {cycleN} {resetK} {artH} pop={p} alive={settled(i)} />
		{:else}
			{@const rig = settled(i)}
			<Container scale={p}>
				<Container>
					<Sprite key="bs_i_sym_bonus.png" anchor={0.5} width={symW(artH)} height={artH} alpha={rig ? 0 : 1} />
				</Container>
				<Container>
					{#if rig}
						{#key `${cycleN}-${scatterTriggers}`}
							<SpineProvider key="msBonusAnim" width={symW(artH)} height={artH}>
								<SpineTrack trackIndex={0} animationName={scatterTriggers ? 'prewin' : 'idle'} loop={!scatterTriggers} />
							</SpineProvider>
						{/key}
					{/if}
				</Container>
			</Container>
		{/if}
	</Container>

	<!-- the title, straight on the wood as in his preview; one punch as its act starts -->
	<BaseSprite texture={softLight} tint={GOLD} anchor={0.5} y={TITLE_Y * k} width={PLATE.w * k * 0.95} height={90 * k} alpha={0.5 * title.glow} blendMode="add" />
	<Container y={TITLE_Y * k} scale={title.scale}>
		{#if bakedArt}
			<Sprite
				key={panel.art.key}
				anchor={0.5}
				x={panel.art.dx * k}
				y={panel.art.dy * k}
				width={panel.art.w * k}
				height={panel.art.h * k}
			/>
		{:else}
			<ResponsiveText
				anchor={0.5}
				maxWidth={360 * k}
				text={stateI18nDerived.translate(panel.title)}
				style={lettering(40 * k)}
			/>
		{/if}
	</Container>
	<Text
		anchor={{ x: 0.5, y: 0 }}
		y={TEXT_Y * k}
		text={stateI18nDerived.translate(panel.text)}
		style={textStyle}
	/>
{/snippet}

<Container zIndex={CURTAIN_Z + 1}>
	<FadeContainer {show}>
		<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={1} />
		<!-- the scene, scaled about the screen's middle and shaken as one -->
		<Container x={layout.W / 2 + shake.x} y={layout.H / 2 + shake.y} scale={scene.scale} alpha={scene.alpha}>
			<Container x={-layout.W / 2} y={-layout.H / 2}>
				<Sprite key={layout.bg.key} anchor={0.5} x={layout.bg.x} y={layout.bg.y} width={layout.bg.w} height={layout.bg.h} />

				<!-- dust in the lantern light -->
				{#each MOTES as mote, i (i)}
					{@const size = Math.max(layout.W, layout.H) * mote.size}
					<BaseSprite
						texture={softLight}
						tint={GOLD}
						anchor={0.5}
						x={layout.W * ((((mote.x + mote.sway * Math.sin(t * mote.freq * TAU + mote.phase) + t * mote.speed * 0.4) % 1) + 1) % 1)}
						y={(layout.H + 40) * ((((mote.y + t * mote.speed) % 1) + 1) % 1) - 20}
						width={size}
						height={size}
						alpha={IDLE * mote.alpha * (0.6 + 0.4 * Math.sin(t * 0.9 + mote.phase)) * Math.min(1, t / 1.5)}
						blendMode="add"
					/>
				{/each}

				{#if !isReplay}
					{@const k = layout.k}
					<!-- the panels on their chains: a column is one unit hung from the beam's underside -->
					{#each units as unit, c (c)}
						<Container x={unit.x} y={layout.beamBottom} rotation={unit.rotation}>
							<Container y={unit.y}>
								<!-- (2x2) the panel hanging from this one: under it, so it drops out from behind -->
								<Container y={layout.chainTop + layout.ph} rotation={unit.low?.rotation ?? 0}>
									{#if unit.low}
										<Container y={unit.low.y}>
											<Container>
												{#if chainTextures?.low && unit.low.chain}
													<BaseSprite texture={chainTextures.low} anchor={{ x: 0.5, y: 0 }} y={-CHAIN_TUCK * layout.ph} scale={chainScale} />
												{/if}
											</Container>
											<Container y={layout.gapY}>
												{@render panelBody(unit.low.index)}
											</Container>
										</Container>
									{/if}
								</Container>
								<Container>
									{#if chainTextures}
										{#each spec.chains as at (at)}
											<BaseSprite texture={chainTextures.top} anchor={{ x: 0.5, y: 0 }} x={(at - 0.5) * layout.pw} y={-CHAIN_EXTRA * layout.ph} scale={chainScale} />
										{/each}
									{/if}
								</Container>
								<Container y={layout.chainTop}>
									{@render panelBody(c)}
								</Container>
							</Container>
						</Container>
					{/each}

					<!-- the beam again, over the panels and chains -->
					<Container>
						{#if stripTexture}
							<BaseSprite
								texture={stripTexture}
								x={layout.bg.x - layout.bg.w / 2}
								y={layout.bg.top}
								width={layout.bg.w}
								height={layout.bg.h * layout.bg.beamRows}
							/>
						{/if}
					</Container>

					<!-- dust knocked off the timber -->
					<Container>
						{#each dust as grain (grain.id)}
							<BaseSprite texture={softLight} tint={DUST} anchor={0.5} x={grain.x} y={grain.y} width={grain.size} height={grain.size} alpha={grain.alpha} />
						{/each}
					</Container>

					<!-- WIN UP TO, bare lettering under the panels -->
					<BaseSprite texture={softLight} tint={GOLD} anchor={0.5} x={layout.win.x} y={layout.win.y} width={layout.win.w * 1.5} height={layout.win.h * 4} alpha={0.75 * winMotion.flash} blendMode="add" />
					<Container x={layout.win.x} y={layout.win.y} scale={winMotion.scale} alpha={winMotion.alpha}>
						{#if winArt}
							{@const sc = layout.win.w / WIN_UP_TO.inkW}
							<Sprite
								key={WIN_UP_TO.key}
								anchor={0.5}
								x={WIN_UP_TO.dx * sc}
								y={WIN_UP_TO.dy * sc}
								width={WIN_UP_TO.w * sc}
								height={WIN_UP_TO.h * sc}
							/>
						{:else}
							<ResponsiveText
								anchor={0.5}
								maxWidth={layout.winMaxW}
								text={fill(i18nDerived.winUpTo(), formatTimes(topMaxWin))}
								style={lettering(layout.win.h * 1.5)}
							/>
						{/if}
					</Container>

					<!-- the prompt, last, breathing -->
					<Container x={layout.press.x} y={layout.press.y} alpha={promptIn * promptAlpha.current}>
						{#if bakedArt}
							{@const sc = layout.press.w / PRESS.inkW}
							<Sprite
								key={PRESS.key}
								anchor={0.5}
								x={PRESS.dx * sc}
								y={PRESS.dy * sc}
								width={PRESS.w * sc}
								height={PRESS.h * sc}
							/>
						{:else}
							<ResponsiveText
								anchor={0.5}
								maxWidth={layout.press.maxW}
								text={i18nDerived.pressToContinue()}
								style={lettering(layout.press.h * 1.25)}
							/>
						{/if}
					</Container>
				{/if}

				<!-- the logo on the beam: slams on, a lantern's light behind it -->
				<BaseSprite
					texture={softLight}
					tint={GOLD}
					anchor={0.5}
					x={layout.logo.x}
					y={layout.logo.y}
					width={layout.logo.w * 1.5}
					height={layout.logo.h * 1.5}
					alpha={logoMotion.alpha * logoMotion.light + 0.7 * logoMotion.flash}
					blendMode="add"
				/>
				<Container x={layout.logo.x} y={layout.logo.y} scale={logoMotion.scale} alpha={logoMotion.alpha}>
					<Sprite key="msLogoRow" anchor={0.5} width={layout.logo.w} height={layout.logo.h} />
				</Container>
			</Container>
		</Container>

		{#if !isReplay}
			<!-- the tap / Space handling only: the prompt is the lettering above. A press
			     starts the game at any moment, the build-up never holds a player back. -->
			<PressToContinue onpress={start} showText={false} />
		{/if}
	</FadeContainer>
</Container>
