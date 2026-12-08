<script lang="ts">
	import { BaseSprite, Container, Sprite } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { draughtNow, reducedMotion } from '../game/draught';
	import { NIGHT, NIGHT_CLOUDS, NIGHT_LANTERN, NIGHT_WHEEL } from '../game/nightLife';
	import { glint as glintTexture, softLight as softLightTexture } from '../game/softLight';
	import { SHAKE_PRESETS } from './SceneShake.svelte';

	/**
	 * The base game's scene: outside the mine at night, ALIVE (Evtim, 2026-12-03, after the
	 * fourth "the background is too static" and his pick of this painting: "do the
	 * background animations"). The painting is drawn in layers (art-review/blast-shaft/
	 * backgrounds_v2/build_night.py) so that large things move in it all the time:
	 *
	 *   plate            the painting with a clear sky, an empty hook and an empty cabin
	 *   the sky's life   the moon's halo breathing, stars twinkling, a shooting star now and then
	 *   clouds           drifting across the sky and over the moon, pushed by the same draught
	 *                    as everything else
	 *   wheel            the headframe's sheave wheel winding one way and back in its cabin
	 *   front            the painting again WITHOUT its sky: the rock, the canyon and the tower,
	 *                    so the clouds and the wheel pass behind them
	 *   lantern          hanging on its hook, swinging in the draught, its flame and the light
	 *                    it throws on the timber unsteady
	 *   tunnel           the light inside flickering like a fire, warm haze rolling out of the
	 *                    mouth along the ground, embers rising, the gold in the ore cart glinting
	 *   mist             low over the canyon floor, drifting
	 *
	 * A board shake (SceneShake) is answered: the lantern is kicked, the wheel spins, the
	 * tunnel coughs out dust and embers. Nothing moves the painting itself (no camera drift)
	 * and nothing is drawn by code but light, haze and dust: every solid piece that moves is
	 * painted art cut by Scenario.
	 *
	 * One wall clock (`t`) drives it; the lantern is a small pendulum stepped on the ticker.
	 * `wide` (16:9 plate) on screens wider than tall, `tall` (9:16) on upright ones; art px
	 * inside one container that cover-fits the plate. Still under prefers-reduced-motion.
	 * `?ambient=fast` runs it four times as fast, to look at it.
	 */
	const context = getContext();
	const still = reducedMotion();
	const PACE =
		typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('ambient') === 'fast' ? 4 : 1;

	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const tall = $derived(canvas.height > canvas.width);
	const art = $derived(tall ? NIGHT.tall : NIGHT.wide);
	// Cover-fit. Wide: centred. Tall: what does not fit is cut mostly on the left (a phone
	// cuts the width: the tower and the moon stand at the right edge) and 30% above, 70%
	// below (a tablet cuts the height: the moon matters more than the ground at the foot).
	const fit = $derived.by(() => {
		const scale = Math.max(canvas.width / art.width, canvas.height / art.height);
		return {
			scale,
			x: (canvas.width - art.width * scale) * (tall ? 0.85 : 0.5),
			y: (canvas.height - art.height * scale) * (tall ? 0.3 : 0.5),
		};
	});
	// one art unit of the wide plate reads about the same as 0.78 of the tall plate's
	const unit = $derived(tall ? 0.78 : 1);

	const softLight = softLightTexture();
	const glint = glintTexture();
	const TAU = Math.PI * 2;
	const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
	const rand = (i: number, k: number) => {
		const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
		return v - Math.floor(v);
	};
	/** 0 -> 1 -> 0 over a life, quick in, slow out */
	const bell = (k: number) => (k <= 0 || k >= 1 ? 0 : Math.min(1, k * 5) * (1 - k) ** 1.4);

	// ---- the clock, and what is stepped rather than computed ----
	let t = $state(0);
	// how far the clouds have drifted (art px at speed 1): the draught speeds them up and slows them down
	let drift = $state(0);
	// the lantern: a pendulum, rad
	let swing = $state(0);
	let swingSpeed = 0;
	// the wheel's extra turns after a shake, rad
	let spin = $state(0);
	let spinSpeed = 0;
	// when the tunnel last coughed (a hard board shake), on the clock; and how hard
	let cough = $state({ at: -100, power: 0 });
	let air = $state(0.5);

	$effect(() => {
		const app = context.stateApp.pixiApplication;
		if (!app || still) return;
		let last = performance.now();
		const tick = () => {
			const now = performance.now();
			const dt = Math.min(0.1, (now - last) / 1000) * PACE;
			last = now;
			if (document.hidden) return;
			t += dt;
			air = draughtNow();
			drift += dt * (0.55 + 0.9 * air);
			// the pendulum: gravity, a little friction, the draught pushing it unevenly
			const push = (air - 0.42) * 1.1 + 0.25 * Math.sin(t * 1.7) * air;
			swingSpeed += (-9.5 * swing - 0.55 * swingSpeed + push) * dt;
			swing += swingSpeed * dt;
			spinSpeed *= Math.exp(-0.8 * dt);
			spin += spinSpeed * dt;
		};
		app.ticker.add(tick);
		return () => app.ticker.remove(tick);
	});

	context.eventEmitter.subscribeOnMount({
		sceneShake: ({ preset }) => {
			if (still) return;
			const strength = (SHAKE_PRESETS[preset] as { trauma?: number }).trauma ?? 0.3;
			swingSpeed += (Math.random() < 0.5 ? -1 : 1) * (0.5 + 2.4 * strength);
			spinSpeed += 5 * strength;
			if (strength >= 0.5) cough = { at: t, power: strength };
		},
	});

	// ---- the sky ----
	const moonHalo = $derived(0.2 + 0.07 * Math.sin(t * 0.45) + 0.03 * Math.sin(t * 1.3 + 1));
	// the brightest stars twinkle (the painting holds them all; this is light over them)
	const stars = $derived(
		art.stars.slice(0, 30).map(([x, y, bright], i) => {
			const wave = 0.5 + 0.5 * Math.sin(t * (0.5 + 1.6 * rand(i, 1)) + rand(i, 2) * TAU);
			return { x, y, size: (10 + 16 * bright) * unit, alpha: bright * 0.85 * wave ** 3, cross: i % 4 === 0 };
		}),
	);
	// a shooting star every 9 s or so, somewhere in the open sky
	const SHOOT_EVERY = 9;
	const shooting = $derived.by(() => {
		const n = Math.floor(t / SHOOT_EVERY);
		const u = (t - n * SHOOT_EVERY - 2 - 4 * rand(n, 3)) / 0.55;
		if (still || u <= 0 || u >= 1) return undefined;
		const left = art.skyLeft;
		const x0 = left + (art.width - left) * (0.15 + 0.55 * rand(n, 4));
		const y0 = art.clouds[0] + (art.clouds[1] - art.clouds[0]) * 0.55 * rand(n, 5);
		const angle = 0.35 + 0.35 * rand(n, 6);
		const reach = art.width * (tall ? 0.42 : 0.26);
		return {
			x: x0 + Math.cos(angle) * reach * u,
			y: y0 + Math.sin(angle) * reach * u,
			rotation: angle,
			alpha: Math.sin(u * Math.PI) ** 0.6,
			length: 260 * unit,
		};
	});

	// ---- the clouds: each keeps its line and its pace, all carried by the same drift ----
	const CLOUDS = [
		// which painted cloud, its line in the band (0 = top), its size, its pace (art px per s of drift), where it starts
		{ art: 2, line: -1, size: 1.25, pace: 30, start: 0.72 }, // the one that crosses the moon
		{ art: 1, line: 0.62, size: 1.05, pace: 22, start: 0.2 },
		{ art: 4, line: 0.3, size: 0.8, pace: 38, start: 0.45 },
		{ art: 5, line: 0.8, size: 1.1, pace: 18, start: 0.86 },
		{ art: 0, line: 0.1, size: 0.9, pace: 46, start: 0.05 },
		{ art: 3, line: 0.48, size: 0.7, pace: 28, start: 0.6 },
	];
	const clouds = $derived.by(() => {
		const left = art.skyLeft;
		const [top, bottom] = art.clouds;
		return CLOUDS.map((cloud, i) => {
			const piece = NIGHT_CLOUDS[cloud.art];
			const width = piece.width * cloud.size * unit;
			const height = piece.height * cloud.size * unit;
			// from behind the left edge of the sky to past the right edge of the plate, round and round
			const span = art.width - left + width;
			const x = left - width + ((cloud.start * span + drift * cloud.pace * unit) % span);
			const y = cloud.line < 0 ? art.moon.y - height * 0.35 : top + (bottom - top) * cloud.line * (tall ? 0.6 : 1);
			return { key: piece.key, x, y, width, height, id: i };
		});
	});

	// ---- the wheel: the hoist winds one way, rests, winds back ----
	const wheelAngle = $derived(7.5 * Math.sin((t / 21) * TAU) + spin);

	// ---- the lantern ----
	const lantern = $derived.by(() => {
		const height = art.hook.lantern;
		const width = (height * NIGHT_LANTERN.width) / NIGHT_LANTERN.height;
		// its flame: never steady, lower in a gust
		const flame = 0.82 + 0.1 * Math.sin(t * 11.3) + 0.06 * Math.sin(t * 23.7 + 1.3) - 0.14 * air;
		// the glass is 0.62 of the way down the lantern from its ring
		const reach = height * 0.62;
		return {
			width,
			height,
			flame,
			glass: { x: art.hook.x - Math.sin(swing) * reach, y: art.hook.y + Math.cos(swing) * reach },
		};
	});

	// ---- the tunnel ----
	const fire = $derived(0.6 + 0.2 * Math.sin(t * 2.3) + 0.12 * Math.sin(t * 5.9 + 0.7) + 0.08 * Math.sin(t * 13.1 + 2.1));
	const coughAge = $derived(t - cough.at);
	// warm haze rolling out of the mouth along the ground; a cough adds a burst of it
	const HAZE = 8;
	const haze = $derived.by(() => {
		const [mx, my] = art.tunnel.mouth;
		const out: { id: number; x: number; y: number; size: number; alpha: number }[] = [];
		const puff = (id: number, k: number, seed: number, power: number) => {
			const a = bell(k);
			if (a <= 0) return;
			out.push({
				id,
				x: mx - 120 * unit + (rand(seed, 1) - 0.5) * 120 * unit + k * (520 + 260 * rand(seed, 2)) * unit * power,
				y: my - (40 + 110 * rand(seed, 3)) * unit - k * (60 + 150 * rand(seed, 4)) * unit,
				size: (260 + 520 * k) * unit * (0.8 + 0.5 * rand(seed, 5)),
				alpha: 0.17 * a * power,
			});
		};
		for (let i = 0; i < HAZE; i++) {
			const life = 7 + 4 * rand(i, 6);
			const n = Math.floor(t / life + rand(i, 7));
			puff(i, (t / life + rand(i, 7)) % 1, i * 17 + n * 3, 1);
		}
		if (coughAge >= 0 && coughAge < 3.2) {
			for (let i = 0; i < 6; i++) puff(100 + i, (coughAge - i * 0.07) / 3.2, 900 + i, 1.2 + cough.power);
		}
		return out;
	});
	// embers rising out of the mouth
	const EMBERS = 12;
	const embers = $derived.by(() => {
		const tunnel = art.tunnel;
		const out: { id: number; x: number; y: number; size: number; alpha: number }[] = [];
		const ember = (id: number, k: number, seed: number, lift: number) => {
			if (k <= 0 || k >= 1) return;
			const sway = Math.sin(k * 9 + rand(seed, 1) * TAU) * 26 * unit;
			out.push({
				id,
				x: tunnel.x + tunnel.w * (0.15 + 0.75 * rand(seed, 2)) + sway + k * 120 * unit * (rand(seed, 3) - 0.2),
				y: tunnel.y + tunnel.h * (0.95 - 0.35 * rand(seed, 4)) - k * tunnel.h * (0.5 + 0.7 * rand(seed, 5)) * lift,
				size: (9 + 10 * rand(seed, 6)) * unit,
				alpha: Math.sin(k * Math.PI) * (0.55 + 0.45 * Math.sin(k * 40 + seed)),
			});
		};
		for (let i = 0; i < EMBERS; i++) {
			const life = 3 + 2.5 * rand(i, 7);
			const n = Math.floor(t / life + rand(i, 8));
			ember(i, (t / life + rand(i, 8)) % 1, i * 13 + n * 5, 1);
		}
		if (coughAge >= 0 && coughAge < 2.2) {
			for (let i = 0; i < 10; i++) ember(100 + i, (coughAge - i * 0.04) / 2.2, 700 + i, 1.5);
		}
		return out;
	});
	// the gold in the ore cart: one piece or another catches the light
	const ore = $derived(
		art.ore.map(([x, y], i) => {
			const every = 2.6 + 2.2 * rand(i, 1);
			const u = ((t + rand(i, 2) * every) % every) / 0.7;
			return { x, y, k: u < 1 ? Math.sin(u * Math.PI) : 0, turn: t * 0.6 + i };
		}),
	);

	// ---- the mist on the canyon floor ----
	const mist = $derived(
		[0, 1, 2, 3].map((i) => {
			const width = art.width * (0.55 + 0.25 * rand(i, 1));
			const span = art.width + width;
			const pace = (12 + 10 * rand(i, 2)) * (i % 2 ? -1 : 1);
			const x = ((((rand(i, 3) * span + drift * pace * unit) % span) + span) % span) - width / 2;
			return {
				x,
				y: art.mist + (rand(i, 4) - 0.5) * 120 * unit,
				width,
				height: (190 + 120 * rand(i, 5)) * unit,
				alpha: 0.075 + 0.04 * Math.sin(t * 0.21 + i * 2),
			};
		}),
	);

	const MOONLIGHT = 0xbcd2ff;
	const FLAME = 0xffa23a;
	const FIRE = 0xff9230;
	const HAZE_TINT = 0xe2a560;
	const MIST = 0x93a6dc;
</script>

<Container x={fit.x} y={fit.y} scale={fit.scale}>
	<!-- the painting: a clear sky, an empty hook, an empty cabin -->
	<Container>
		{#if tall}
			<Sprite key="bsNightPlateTall" width={art.width} height={art.height} />
		{:else}
			<Sprite key="bsNightPlateWide" width={art.width} height={art.height} />
		{/if}
	</Container>

	<!-- the sky's own life, under the clouds -->
	<BaseSprite texture={softLight} tint={MOONLIGHT} anchor={0.5} x={art.moon.x} y={art.moon.y} width={art.moon.r * 6} height={art.moon.r * 6} alpha={moonHalo} blendMode="add" />
	<Container>
		{#each stars as star, i (i)}
			<BaseSprite texture={star.cross ? glint : softLight} tint={0xffffff} anchor={0.5} x={star.x} y={star.y} width={star.size * (star.cross ? 2.4 : 1)} height={star.size * (star.cross ? 2.4 : 1)} alpha={star.alpha} blendMode="add" />
		{/each}
	</Container>
	<Container>
		{#if shooting}
			<BaseSprite texture={softLight} tint={0xffffff} anchor={{ x: 0.85, y: 0.5 }} x={shooting.x} y={shooting.y} rotation={shooting.rotation} width={shooting.length} height={shooting.length * 0.035} alpha={shooting.alpha} blendMode="add" />
		{/if}
	</Container>

	<!-- the clouds, and the wheel in its cabin: both behind the front layer -->
	<Container>
		{#each clouds as cloud (cloud.id)}
			<Sprite key={cloud.key} x={cloud.x} y={cloud.y} width={cloud.width} height={cloud.height} alpha={0.94} />
		{/each}
	</Container>
	<Container x={art.wheel.x} y={art.wheel.y} scale={{ x: art.wheel.squash, y: 1 }}>
		<Sprite key={NIGHT_WHEEL.key} anchor={0.5} rotation={wheelAngle} width={art.wheel.r * 2} height={art.wheel.r * 2} />
	</Container>

	<!-- the painting again without its sky: rock, canyon and tower stand in front of all that -->
	<Container>
		{#if tall}
			<Sprite key="bsNightFrontTall" x={art.front.x} y={art.front.y} width={art.front.width} height={art.front.height} />
		{:else}
			<Sprite key="bsNightFrontWide" x={art.front.x} y={art.front.y} width={art.front.width} height={art.front.height} />
		{/if}
	</Container>

	<!-- the mist on the canyon floor -->
	<Container>
		{#each mist as bank, i (i)}
			<BaseSprite texture={softLight} tint={MIST} anchor={0.5} x={bank.x} y={bank.y} width={bank.width} height={bank.height} alpha={bank.alpha} blendMode="add" />
		{/each}
	</Container>

	<!-- the lantern on its hook: the light it throws on the timber, the lantern, its flame -->
	<BaseSprite texture={softLight} tint={FLAME} anchor={0.5} x={lantern.glass.x + lantern.height * 0.5} y={lantern.glass.y} width={lantern.height * 6} height={lantern.height * 7} alpha={0.3 * lantern.flame} blendMode="add" />
	<Container x={art.hook.x} y={art.hook.y} rotation={swing}>
		<Sprite key={NIGHT_LANTERN.key} anchor={{ x: 0.5, y: 0.05 }} width={lantern.width} height={lantern.height} />
	</Container>
	<BaseSprite texture={softLight} tint={FLAME} anchor={0.5} x={lantern.glass.x} y={lantern.glass.y} width={lantern.height * 2.2} height={lantern.height * 2.2} alpha={0.75 * lantern.flame} blendMode="add" />

	<!-- the tunnel: the fire's light inside and on the ground before it, haze, embers, the ore's gold -->
	<BaseSprite texture={softLight} tint={FIRE} anchor={0.5} x={art.tunnel.glow[0]} y={art.tunnel.glow[1]} width={art.tunnel.w * 1.7} height={art.tunnel.h * 1.5} alpha={0.42 * fire} blendMode="add" />
	<BaseSprite texture={softLight} tint={FIRE} anchor={0.5} x={art.tunnel.mouth[0]} y={art.tunnel.mouth[1]} width={art.tunnel.w * 2.6} height={art.tunnel.h * 0.5} alpha={0.3 * fire} blendMode="add" />
	<Container>
		{#each haze as puff (puff.id)}
			<BaseSprite texture={softLight} tint={HAZE_TINT} anchor={0.5} x={puff.x} y={puff.y} width={puff.size} height={puff.size * 0.6} alpha={puff.alpha} blendMode="add" />
		{/each}
	</Container>
	<Container>
		{#each embers as ember (ember.id)}
			<BaseSprite texture={softLight} tint={0xffc060} anchor={0.5} x={ember.x} y={ember.y} width={ember.size} height={ember.size} alpha={ember.alpha} blendMode="add" />
		{/each}
	</Container>
	<Container>
		{#each ore as nugget, i (i)}
			<BaseSprite texture={glint} tint={0xffe08a} anchor={0.5} x={nugget.x} y={nugget.y} rotation={nugget.turn} width={(30 + 60 * nugget.k) * unit} height={(30 + 60 * nugget.k) * unit} alpha={nugget.k} blendMode="add" />
		{/each}
	</Container>
</Container>
