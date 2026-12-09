<script lang="ts">
	/**
	 * THE INTRO (Evtim, 2026-12-09: "It should show the features (multiplier pins, ANTE, 100 BALLS) as our other games
	 * do"): his star logo (with its 20000X ribbon) over three feature panels and the prompt, on the dimmed village.
	 * The panel is one painted plate (Scenario: `art-review/christmas-plinko/intro_2026-12-09/`); everything ON a panel
	 * is the game's own art moved by code: the three multiplier pins lighting up in turn; a pin and what the Ante makes
	 * of it (x2 -> x10, x3 -> x15, x5 -> x25, in turn); the snow globe pouring snowballs. Titles and captions are text
	 * (English until the translation pass: i18n/english.ts).
	 * Wide screens: logo on top, the panels in a row. Upright and near-square screens: the panels in a column.
	 * BUILD-UP once the boot loader and the studio ident are gone: the logo drops in, the panels pop up one by one, the
	 * prompt comes last (about 2 s; a press starts the game at any moment). prefers-reduced-motion = built, still.
	 * Debug: `?introLoop=1` repeats the build-up.
	 */
	import { onMount } from 'svelte';
	import { Container, Graphics, Rectangle, Sprite, Text } from 'pixi-svelte';

	import GameLogo from './GameLogo.svelte';
	import { getContext } from '../game/context';
	import { ANTE_PIN_FACTOR } from '../game/config';
	import { GLOBE, LOGO } from '../game/constants';
	import { stateUrlDerived } from 'state-shared';

	import { displayFaceFor, displayFontReady, familyOf, promptText } from '../game/textStyles';
	import { INTRO_POP_RATES, introSound } from '../game/sound';
	import { stateReplay, setReplayStartHandler } from '../game/stateReplay.svelte';
	import { tx } from '../i18n/translate';

	type Props = { onstart: () => void };
	const props: Props = $props();

	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	let started = false;
	// A press counts only when it was MADE on this screen: both its down and its up with nothing over the canvas (the
	// HTML boot loader, the studio ident). A press on the ident never skips the intro (Evtim, 2026-12-09).
	const COVERS = '.loader-wrap, .studio-intro';
	const covered = () => !!document.querySelector(COVERS);
	let armed = false;
	const arm = () => {
		armed = !covered();
	};
	const begin = () => {
		if (started) return;
		started = true;
		props.onstart();
	};
	/**
	 * REPLAY (Kraken's pattern, approved with it): only the dimmed scene and the logo; no panels, no prompt, and a
	 * press on the canvas does nothing. The HTML replay card (ReplayOverlay) shows over it and its Start Replay button
	 * runs the same start. The card is let in once nothing covers the canvas (stateReplay.introReady).
	 */
	const isReplay = stateUrlDerived.replay();
	const start = () => {
		if (isReplay || !armed || covered()) return;
		begin();
	};
	onMount(() => {
		if (!isReplay) return;
		setReplayStartHandler(begin);
		const poll = setInterval(() => {
			if (covered()) return;
			stateReplay.introReady = true;
			clearInterval(poll);
		}, 100);
		return () => {
			clearInterval(poll);
			setReplayStartHandler(null);
			stateReplay.introReady = false;
		};
	});

	// ------------------------------------------------------------------ the clock
	const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	const LOOP = typeof location !== 'undefined' && new URLSearchParams(location.search).has('introLoop');
	let t = $state(reduced ? 60 : 0);
	onMount(() => {
		const app = context.stateApp.pixiApplication;
		if (!app || reduced) return;
		let uncovered = false;
		let last = performance.now();
		// the build-up's sounds (3 Pot Heist's, his word): the logo's landing, then a pop per panel, each a step higher.
		// Only where the browser lets audio play before the first press (sound.ts introSound).
		const beats: [number, 'sfx_cp_intro_slam' | 'sfx_cp_intro_pop', number][] = [
			[AT.logo + 0.3, 'sfx_cp_intro_slam', 1],
			// (a replay shows no panels)
			...(isReplay ? [] : INTRO_POP_RATES).map((rate, i): [number, 'sfx_cp_intro_pop', number] => [AT.panels + i * AT.gap + 0.06, 'sfx_cp_intro_pop', rate]),
		];
		let nextBeat = 0;
		const tick = () => {
			const now = performance.now();
			const dt = Math.min(0.5, (now - last) / 1000);
			last = now;
			// the build-up waits until nothing covers the canvas (the HTML boot loader, the studio ident)
			if (!uncovered) uncovered = !covered();
			if (uncovered) t += dt;
			for (; nextBeat < beats.length && t >= beats[nextBeat][0]; nextBeat++) introSound(beats[nextBeat][1], beats[nextBeat][2]);
			if (LOOP && t > 7) {
				t = 0;
				nextBeat = 0;
			}
		};
		app.ticker.add(tick);
		return () => app.ticker.remove(tick);
	});
	const AT = { logo: 0.1, panels: 0.75, gap: 0.24, prompt: 1.75 };
	const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
	/** 0 -> 1 with a spring past 1 */
	const backOut = (x: number) => {
		const k = clamp01(x) - 1;
		return 1 + 2.4 * k * k * k + 1.4 * k * k;
	};
	const idle = reduced ? 0 : 1;

	// ------------------------------------------------------------------ the layout
	// the plate's own pixels (install_intro.py): size, the middle of its picture half, where its text starts
	const PANEL = { w: 1100, h: 613, picX: 262, midY: 330, textX: 476, textW: 545 };
	const layout = $derived.by(() => {
		const { width: W, height: H } = canvas;
		const tall = W / H < 0.95;
		const ratio = PANEL.w / PANEL.h;
		if (tall) {
			const logoH = Math.min(H * 0.21, (W * 0.62) / LOGO.ratio);
			const gap = H * 0.012;
			const room = H * 0.9 - (H * 0.035 + logoH) - H * 0.09;
			const panelW = Math.min(W * 0.92, ((room - 2 * gap) / 3) * ratio);
			const panelH = panelW / ratio;
			const top = H * 0.035 + logoH + H * 0.025;
			return {
				logo: { x: W / 2, y: H * 0.035 + logoH / 2, h: logoH },
				panelW,
				panels: [0, 1, 2].map((i) => ({ x: W / 2, y: top + panelH / 2 + i * (panelH + gap) })),
				prompt: { y: H * 0.955, size: Math.max(13, Math.min(W * 0.036, H * 0.024)) },
			};
		}
		const logoH = H * 0.4;
		const gap = W * 0.012;
		const panelW = Math.min((W * 0.96 - 2 * gap) / 3, H * 0.3 * ratio);
		const panelH = panelW / ratio;
		const top = H * 0.02 + logoH + H * 0.03;
		return {
			logo: { x: W / 2, y: H * 0.02 + logoH / 2, h: logoH },
			panelW,
			panels: [-1, 0, 1].map((i) => ({ x: W / 2 + i * (panelW + gap), y: top + panelH / 2 })),
			prompt: { y: Math.min(H * 0.94, top + panelH + (H - top - panelH) * 0.55), size: Math.max(12, H * 0.03) },
		};
	});
	const scale = $derived(layout.panelW / PANEL.w);

	// ------------------------------------------------------------------ what the panels say
	const PINS = [
		{ key: 'pkPinX2', blank: 'pkPinX2Blank', times: 2 },
		{ key: 'pkPinX3', blank: 'pkPinX3Blank', times: 3 },
		{ key: 'pkPinX5', blank: 'pkPinX5Blank', times: 5 },
	] as const;
	const panels = $derived([
		{ id: 'pins', title: tx('Multiplier pins'), text: tx('They multiply a ball\'s prize, and each other.') },
		{ id: 'ante', title: context.i18nDerived.ante(), text: tx('All pins __0__ times bigger: ×10, ×15, ×25.', [ANTE_PIN_FACTOR]) },
		{ id: 'hundred', title: context.i18nDerived.hundredBalls(), text: tx('Drop 100 balls at once.') },
	]);
	// LILITA ONE, the display face (the logo's kind of lettering; in Inter the intro read as plain UI text: Evtim,
	// 2026-12-09, "too basic fonts"). A Pixi Text keeps the face it was first drawn with, so the styles name the
	// fallback until the face is loaded and are made again when it is.
	let face = $state('Inter');
	// (a language the face cannot draw keeps Inter: textStyles DISPLAY_LANGS)
	void displayFontReady().then(() => (face = displayFaceFor(stateUrlDerived.lang(), stateUrlDerived.social())));
	const spaced = $derived(face === 'Inter' ? 0 : 1);
	const weight = $derived(face === 'Inter' ? ('700' as const) : ('400' as const));
	// (the fallback face is wider than Lilita One, and so are capitals outside the Latin alphabet)
	// and a Chinese / Japanese / Korean sign is as wide as it is tall
	const units = (text: string) => [...text].reduce((sum, c) => sum + ((c.codePointAt(0) ?? 0) >= 0x2e80 ? 1.04 : face === 'Inter' ? 0.78 : 0.6), 0);
	const titleSize = (title: string) => Math.min(96, PANEL.textW / units(title));
	// Chinese, Japanese and Korean have no spaces to wrap at: their lines break between any two signs. Arabic is laid
	// against the right side of its room.
	const lang = stateUrlDerived.social() ? 'en' : stateUrlDerived.lang();
	const cjk = ['zh', 'ja', 'ko'].includes(lang);
	const rtl = lang === 'ar';
	const titleStyle = (title: string) => ({
		fontFamily: familyOf(face),
		fontWeight: weight,
		fontSize: titleSize(title),
		fill: 0xffe27a,
		stroke: { color: 0x5a0a0a, width: 11, join: 'round' as const },
		dropShadow: { color: 0x2a0404, alpha: 0.7, blur: 0, distance: 6, angle: Math.PI / 2 },
		letterSpacing: 2 * spaced,
	});
	const captionStyle = $derived({
		fontFamily: familyOf(face),
		fontWeight: weight,
		fontSize: 50,
		fill: 0xfff3dc,
		stroke: { color: 0x5a0a0a, width: 6, join: 'round' as const },
		wordWrap: true,
		breakWords: cjk,
		align: rtl ? ('right' as const) : ('left' as const),
		wordWrapWidth: PANEL.textW,
		lineHeight: 60,
		letterSpacing: spaced,
	});
	const anteLabel = $derived({ fontFamily: familyOf(face), fontWeight: weight, fontSize: 96, fill: 0xfff6e2, stroke: { color: 0x3a0a0a, width: 10, join: 'round' as const } });

	// the pins light up in turn; the Ante shows each pin and what it becomes, in turn
	const turn = $derived(Math.floor((t * idle) / 1.2) % 3);
	const beat = $derived(((t * idle) / 1.2) % 1);
	const pulse = $derived(Math.sin(Math.min(1, beat * 2.2) * Math.PI));
	// the globe pours: seven snowballs on a loop
	const globe = GLOBE;
	// (inside the panel's red: at 350 its star stood over the snow cap. Evtim, 2026-12-09: "sitting too high")
	const GLOBE_H = 292;
	const globeScale = GLOBE_H / globe.height;
	/** the globe's foot in the picture (its painting's bottom edge), and from that its mouth and the middle of its glass */
	const GLOBE_FOOT = 104;
	const globeBottom = globe.top + globe.height; // below the mouth, globe units
	const mouthY = GLOBE_FOOT - globeBottom * globeScale;
	const glassY = mouthY + globe.glass.y * globeScale;
	// a pile of snowballs in the glass (the painting's glass is empty: the game fills it by code)
	// every ball INSIDE the glass (Evtim, 2026-12-09: "balls are being outside of the globe"): rows from the base's rim
	// up, each as wide as the glass's circle allows at its height
	const PILE_BALL = 32;
	const glassR = globe.glass.r * globeScale;
	const PILE = [0, 1, 2, 3].flatMap((row) => {
		const y = globe.pile.floor * globeScale - PILE_BALL / 2 - 2 - row * PILE_BALL * 0.87;
		const half = Math.sqrt(Math.max(0, glassR * glassR - y * y)) - PILE_BALL / 2 - 5;
		const count = Math.max(1, Math.floor((2 * half) / PILE_BALL) + 1 - (row % 2));
		return Array.from({ length: count }, (_, n) => ({ x: (n - (count - 1) / 2) * PILE_BALL, y }));
	});
	// the opening painted on the base: the poured balls are drawn OVER the globe and seen only through it and below it,
	// as on the board ("balls are dropping from behind the globe opening")
	const hole = { x: globe.hole.x * globeScale, y: mouthY + globe.hole.y * globeScale, rx: globe.hole.rx * globeScale, ry: globe.hole.ry * globeScale };
	const drawHole = (graphics: import('pixi.js').Graphics) => {
		graphics.ellipse(hole.x, hole.y, hole.rx, hole.ry).fill(0xffffff);
		graphics.rect(-400, hole.y, 800, 600).fill(0xffffff);
	};
	const pour = $derived(
		Array.from({ length: 7 }, (_, i) => {
			const q = ((t * idle) / 1.1 + i / 7) % 1;
			const side = ((i * 37) % 7) / 3 - 1;
			return { x: side * 46 * q, y: q * q * 104, alpha: q < 0.7 ? 1 : 1 - (q - 0.7) / 0.3, spin: q * 5 + i };
		}),
	);
</script>

<Container eventMode="static" cursor={isReplay ? 'default' : 'pointer'} onpointerdown={arm} onpointerup={start}>
	<Rectangle {...canvas} backgroundColor={0x050a1a} alpha={isReplay ? 0.72 : 0.62} />

	<!-- the logo drops in from above, then breathes -->
	{#if t >= AT.logo}
		{@const k = backOut((t - AT.logo) / 0.55)}
		<GameLogo x={layout.logo.x} y={layout.logo.y - (1 - k) * layout.logo.h * 1.4} width={layout.logo.h * LOGO.ratio} />
	{/if}

	{#each isReplay ? [] : panels as panel, i (panel.id)}
		{@const at = AT.panels + i * AT.gap}
		{#if t >= at}
			{@const pop = backOut((t - at) / 0.42)}
			<Container x={layout.panels[i].x} y={layout.panels[i].y} scale={scale * pop}>
				<Container x={-PANEL.w / 2} y={-PANEL.h / 2}>
					<Sprite key="pkIntroPanel" width={PANEL.w} height={PANEL.h} />
					<Container x={PANEL.picX} y={PANEL.midY}>
						{#if panel.id === 'pins'}
							{#each PINS as pin, n (pin.key)}
								{@const lit = turn === n ? pulse : 0}
								<Sprite
									key="pkGlow"
									anchor={0.5}
									x={[-98, 98, 0][n]}
									y={[72, 72, -92][n]}
									width={330}
									height={330}
									alpha={0.75 * lit}
									blendMode="add"
								/>
								<Sprite key={pin.key} anchor={0.5} x={[-98, 98, 0][n]} y={[72, 72, -92][n]} width={178 * (1 + 0.14 * lit)} height={180 * (1 + 0.14 * lit)} />
							{/each}
						{:else if panel.id === 'ante'}
							{@const pin = PINS[turn]}
							<!-- the pin as it is, and what the Ante makes of it -->
							<!-- side by side, never over each other; the pin as it is is drawn last, on top (Evtim, 2026-12-09:
							     "x5 should be on higher layer than x25 or they should not overlap") -->
							<Sprite key="pkGlow" anchor={0.5} x={84} y={-14} width={430} height={430} alpha={0.45 + 0.4 * pulse} blendMode="add" />
							<Container x={84} y={-14} scale={1 + 0.07 * pulse}>
								<Sprite key={pin.blank} anchor={0.5} width={232} height={235} />
								<Text anchor={0.5} y={-4} text={`×${pin.times * ANTE_PIN_FACTOR}`} style={anteLabel} />
							</Container>
							<Sprite key={pin.key} anchor={0.5} x={-126} y={72} width={124} height={126} />
						{:else}
							<!-- the globe pours its snowballs -->
							{@const shiver = 0.9 * idle * Math.sin(t * 31)}
							<Container x={shiver} y={GLOBE_FOOT}>
								<Sprite key={globe.key} anchor={{ x: 0.5, y: 1 }} width={globe.width * globeScale} height={GLOBE_H} />
								{#each PILE as ball, n (n)}
									<Sprite
										key="pkSnowball"
										anchor={0.5}
										x={ball.x + 1.5 * idle * Math.sin(t * 7 + n)}
										y={glassY - GLOBE_FOOT + ball.y + 2 * idle * Math.sin(t * 9 + n * 2)}
										width={PILE_BALL}
										height={PILE_BALL}
										tint={0xe9f0ff}
									/>
								{/each}
								<Sprite key={globe.front} anchor={{ x: 0.5, y: 1 }} width={globe.width * globeScale} height={GLOBE_H} />
							</Container>
							<Container x={shiver}>
								<Graphics isMask draw={drawHole} />
								{#each pour as ball, n (n)}
									<Sprite
										key="pkSnowball"
										anchor={0.5}
										x={hole.x + ball.x}
										y={hole.y - 22 + ball.y}
										width={hole.rx * 2 * 0.96}
										height={hole.rx * 2 * 0.96}
										rotation={ball.spin}
										alpha={ball.alpha}
									/>
								{/each}
							</Container>
						{/if}
					</Container>
					<Text anchor={{ x: rtl ? 1 : 0, y: 1 }} x={PANEL.textX + (rtl ? PANEL.textW : 0)} y={PANEL.midY - 18} text={panel.title.toUpperCase()} style={titleStyle(panel.title)} />
					<Text anchor={{ x: rtl ? 1 : 0, y: 0 }} x={PANEL.textX + (rtl ? PANEL.textW : 0)} y={PANEL.midY} text={panel.text} style={captionStyle} />
				</Container>
			</Container>
		{/if}
	{/each}

	{#if t >= AT.prompt && !isReplay}
		<Text
			anchor={0.5}
			x={canvas.width / 2}
			y={layout.prompt.y}
			alpha={clamp01((t - AT.prompt) / 0.4) * (0.72 + 0.28 * Math.sin(t * 3.2))}
			text={context.i18nDerived.pressToContinue()}
			style={promptText(layout.prompt.size * 1.15, face)}
		/>
	{/if}
</Container>
