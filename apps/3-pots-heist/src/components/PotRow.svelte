<script lang="ts" module>
	import { UI_ART } from '../game/heistArt';

	// in units of the plate's width
	const PLATE_RATIO = UI_ART.stone_plate[1] / UI_ART.stone_plate[0];
	/** how far the bag (with its loot) stands above the plate's top */
	const BAG_RISE = 0.64;
	/** a row of `count` pots with plates `plateWidth` wide: its width and height (the plate's top is BAG_RISE x plateWidth down) */
	export const potRowSize = (count: number, plateWidth: number, gap: number) => ({
		width: count * plateWidth + Math.max(0, count - 1) * gap,
		height: plateWidth * (BAG_RISE + PLATE_RATIO),
		plateTop: plateWidth * BAG_RISE,
	});
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { BaseSprite, Container, SpineProvider, SpineTrack, Sprite } from 'pixi-svelte';

	import { BAG_ART } from '../game/heistArt';
	import { FEATURE_POT, POTS, type BagKey, type FeatureKey } from '../game/types';
	import { i18nDerived, showsBakedArt } from '../i18n/i18nDerived';
	import Lettering from './Lettering.svelte';
	import { softLight } from '../game/softLight';

	/**
	 * The pots as Evtim drew them for the free spins intro (free_spins_intro/
	 * 3_pot_heist_fs_intro_preview.png, 2026-12-01): each loot bag stands on a stone plate that
	 * carries its feature in his lettering (+2 ROWS, MOVING COLLECT (WILD), MULTIPLIER REEL).
	 * ONE component for the game intro (all three) and the free spins intro (the pots that
	 * opened): "the bottom half of the screen where the bags are should be the same in the game
	 * intro and in the fs intro (showing only the won pots)".
	 * The bags are the game's own rigs, breathing at level 3; while `alive` one of them takes a
	 * `hit` every couple of seconds (never the same twice running).
	 * His lettering bakes the English words: other languages draw the same words as text.
	 * Origin: the row's centre x, the TOP of the plates (the bags stand above y 0).
	 */
	type Props = {
		/** which pots, left to right */
		features: readonly FeatureKey[];
		plateWidth: number;
		gap: number;
		/** per pot, 0 = not there yet, 1 = in place (an entrance); all in place when left out */
		pops?: number[];
		/** the bags take a hit now and then */
		alive?: boolean;
		/** per pot, the plate's and its words' alpha (0 while the intro's PotDemo stands in its place); 1 when left out */
		plates?: number[];
		/** per pot, the bag's fill level (1 = empty .. 5): a rise by one plays its `up_<a>_<b>`, then that level's
		 *  idle; 3 when left out (the free spins intro) */
		levels?: number[];
		/** false: the plates and their words only (the game intro stands its feature demos in the bags' place) */
		bags?: boolean;
		/** per pot, how far the bag is in (0 = swapped out for its feature demo on the game intro, 1 = in); 1 when left out */
		bagIn?: number[];
		/** per pot, the words' life while its feature is presented on the game intro: scale, a gold light behind (0..1), a sway (rad) */
		textFx?: { scale: number; glow: number; tilt: number }[];
	};
	const props: Props = $props();

	const P = $derived(props.plateWidth);
	const plate = $derived({ width: P, height: P * PLATE_RATIO });
	const baked = $derived(showsBakedArt());

	// his lettering: [frame, its width on the plate in plate widths] (read off his preview)
	const ART: Record<FeatureKey, { key: keyof typeof UI_ART; width: number }> = {
		expand: { key: 'txt_expand', width: 0.82 },
		collector: { key: 'txt_collector', width: 0.62 },
		multiplier: { key: 'txt_multiplier', width: 0.72 },
	};
	const TEXT: Record<FeatureKey, () => string> = {
		expand: i18nDerived.introPotExpand,
		collector: i18nDerived.introPotCollector,
		multiplier: i18nDerived.introPotMultiplier,
	};
	const artSize = (key: FeatureKey) => {
		const [width, height] = UI_ART[ART[key].key];
		return { width: P * ART[key].width, height: (P * ART[key].width * height) / width };
	};

	// a loot bag (the game's rig) with its ground line a little INTO the plate's top, centred on the plate
	const BAG_RIG: Record<BagKey, string> = { cash: 'phBagCash', gem: 'phBagGem', gold: 'phBagGold' };
	const BAG_WIDTH = 0.8;
	const BAG_SINK = 0.05;
	const bagBox = (key: BagKey) => {
		const art = BAG_ART[key];
		const [x0, , x1] = art.bagBox;
		const [width, height] = art.canvas;
		const scale = (P * BAG_WIDTH) / (x1 - x0);
		return {
			x: (width / 2 - (x0 + x1) / 2) * scale,
			y: P * BAG_SINK - (art.groundY - height / 2) * scale,
			width: width * scale,
			height: height * scale,
		};
	};

	// ---- the bags' fill (the game intro fills them 1 -> 2 -> 3: LoadingScreen) ----
	let shown = $state<Record<BagKey, number>>({ cash: 0, gem: 0, gold: 0 });
	let upping = $state<Record<BagKey, { from: number; to: number } | null>>({ cash: null, gem: null, gold: null });
	$effect(() => {
		props.features.forEach((key, i) => {
			const bag = POTS[FEATURE_POT[key]].bag;
			const want = props.levels?.[i] ?? 3;
			const have = untrack(() => shown[bag]);
			if (want === have || untrack(() => upping[bag])) return;
			// a rise by one is animated; the first level, a jump or a drop is set at once
			if (have > 0 && want === have + 1) upping[bag] = { from: have, to: want };
			else shown[bag] = want;
		});
	});
	const levelOf = (bag: BagKey, index: number) => shown[bag] || (props.levels?.[index] ?? 3);

	// ---- the bags' life ----
	const HIT_FIRST_MS = 1400;
	const HIT_EVERY_MS = [1500, 3200] as const;
	let hitting = $state<Record<BagKey, boolean>>({ cash: false, gem: false, gold: false });
	$effect(() => {
		if (!props.alive) return;
		const bags = props.features.map((key) => POTS[FEATURE_POT[key]].bag);
		let last: BagKey | null = null;
		let timer: ReturnType<typeof setTimeout>;
		const next = (delay: number) => {
			timer = setTimeout(() => {
				const free = bags.filter((bag) => (bags.length === 1 || bag !== last) && !hitting[bag]);
				const bag = free[Math.floor(Math.random() * free.length)];
				if (bag) {
					hitting[bag] = true;
					last = bag;
				}
				next(HIT_EVERY_MS[0] + Math.random() * (HIT_EVERY_MS[1] - HIT_EVERY_MS[0]));
			}, delay);
		};
		next(HIT_FIRST_MS);
		return () => clearTimeout(timer);
	});
</script>

{#each props.features as key, index (key)}
	{@const pop = props.pops?.[index] ?? 1}
	{@const bag = POTS[FEATURE_POT[key]].bag}
	<!-- it pops in about the plate's middle -->
	<Container
		x={(index - (props.features.length - 1) / 2) * (P + props.gap)}
		y={plate.height / 2}
		scale={0.55 + 0.45 * pop}
		alpha={Math.min(1, pop * 1.5)}
	>
		<Container y={-plate.height / 2}>
			<Container alpha={props.plates?.[index] ?? 1}>
				<Sprite key="stone_plate.png" anchor={{ x: 0.5, y: 0 }} {...plate} />
			</Container>
			{#if props.bags !== false}
				<Container scale={0.2 + 0.8 * (props.bagIn?.[index] ?? 1)} alpha={props.bagIn?.[index] ?? 1}>
				<SpineProvider key={BAG_RIG[bag]} {...bagBox(bag)}>
					{#if upping[bag]}
						{@const up = upping[bag]}
						<SpineTrack
							trackIndex={0}
							animationName={`up_${up?.from}_${up?.to}`}
							listener={{
								complete: () => {
									if (up) shown[bag] = up.to;
									upping[bag] = null;
								},
							}}
						/>
					{:else if hitting[bag]}
						<SpineTrack trackIndex={0} animationName={`hit_${levelOf(bag, index)}`} listener={{ complete: () => (hitting[bag] = false) }} />
					{:else}
						<SpineTrack trackIndex={0} loop animationName={`idle_${levelOf(bag, index)}`} />
					{/if}
				</SpineProvider>

				</Container>
			{/if}
			{@const fx = props.textFx?.[index] ?? { scale: 1, glow: 0, tilt: 0 }}
			<Container alpha={props.plates?.[index] ?? 1}>
				<Container y={plate.height * 0.52} scale={fx.scale} rotation={fx.tilt}>
					<!-- a soft gold light behind the words while its feature is presented (the intro) -->
					<BaseSprite texture={softLight()} tint={0xffc84a} anchor={0.5} width={P * 1.05} height={plate.height * 1.0} alpha={0.55 * fx.glow} blendMode="add" />
					{#if baked}
						<Sprite key={`${ART[key].key}.png`} anchor={0.5} {...artSize(key)} />
						<!-- the same lettering again, added: the words brighten -->
						<Sprite key={`${ART[key].key}.png`} anchor={0.5} {...artSize(key)} alpha={0.35 * fx.glow} blendMode="add" />
					{:else}
						<Lettering
							text={TEXT[key]()}
							look="gold"
							size={P * 0.13}
							y={0}
							wrapWidth={P * 0.8}
							maxWidth={P * 0.84}
							maxHeight={plate.height * 0.74}
						/>
					{/if}
				</Container>
			</Container>
		</Container>
	</Container>
{/each}
