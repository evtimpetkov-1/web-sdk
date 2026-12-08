<script lang="ts" module>
	/** the act's length, s (LoadingScreen's cycle keeps this much room for it) */
	export const BOMB_CLONER_ACT = 6.5;
</script>

<script lang="ts">
	import { Container, SpineProvider, SpineTrack, Sprite } from 'pixi-svelte';

	/**
	 * The intro's BOMBS & CLONERS panel acting the two features with the game's own rigs and
	 * in the game's own order (Evtim, 2026-12-03: the cloner "is not playing anything, it
	 * would be nice if it spawns some cloner symbols like it does in the game").
	 *
	 * At rest: the bomb (its fuse beating) and the cloner, side by side as in his preview.
	 * The act, `u` seconds in:
	 *   1. the bomb blows and leaves a Wild (`explode_wild`);
	 *   2. the two tiles move apart into a row of three as a royal drops in on the right;
	 *   3. the cloner casts and throws a copy of its sign onto each neighbour (the game's
	 *      ghost, same arc), which lands in the clone effect's `splat`: both become cloners;
	 *   4. all three burst (`flood`) into the same paying symbol, which lands.
	 * The row then rests until the cycle's reset fades it back to the bomb and the cloner.
	 * Times follow the game's clonerActivate (cast 0.5 s, signs leave 0.2 s in, 0.38 s
	 * flights 0.06 s apart, splat swaps at 0.36 s, flood at 0.52 s). Origin = the middle of
	 * the panel's art row. Every part that comes and goes has a persistent Container of its
	 * own (pixi-svelte appends a remounted child at the END of its parent).
	 */
	type Props = {
		/** s since this panel's act started in the current cycle; negative = at rest */
		u: number;
		/** the cycle's number: rigs are keyed on it so each cycle plays them afresh */
		cycleN: number;
		/** 0 -> 1 as the cycle ends: the row fades back to the bomb and the cloner */
		resetK: number;
		/** the art row's height, px */
		artH: number;
		/** the tiles' entrance, 0 -> 1 */
		pop: number;
		/** the bomb's fuse may beat (the panel hangs still) */
		alive: boolean;
	};
	const props: Props = $props();

	const ASPECT = 297 / 321; // a tile's width / height
	const BOMB_AT = 0.3;
	const WILD_AT = BOMB_AT + 2.25; // explode_wild is 2.3 s and ends on the W
	const SLIDE_AT = WILD_AT + 0.05;
	const SLIDE_S = 0.35;
	const ROYAL_AT = SLIDE_AT + 0.15;
	const CAST_AT = ROYAL_AT + 0.7;
	const FLY_AT = CAST_AT + 0.2;
	const FLIGHT = 0.38;
	const ARRIVE = [FLY_AT + FLIGHT, FLY_AT + 0.06 + FLIGHT]; // left, right
	const SPLAT_S = 0.9;
	const SPLAT_SWAP = 0.36;
	const FLOOD_AT = ARRIVE[1] + SPLAT_S + 0.1;
	const FLOOD_S = 1.0;
	const PAY_AT = FLOOD_AT + 0.52;
	const LAND_S = 0.55;
	// the game's ghost (MovingClones): cloner_ghost.png, 219x269
	const GHOST = { width: 0.55, aspect: 269 / 219, tint: 0xd8ffc0, alpha: 0.85, arc: 0.8 };

	const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
	const smooth = (x: number) => x * x * (3 - 2 * x);
	const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
	const quartInOut = (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2);

	const u = $derived(props.u);
	// 0 = the pair at rest, 1 = the row of three
	const slide = $derived(u < 0 ? 0 : smooth(clamp01((u - SLIDE_AT) / SLIDE_S)));
	const step = $derived(props.artH * ASPECT);
	const tile = $derived.by(() => {
		const height = props.artH * lerp(0.94, 0.9, slide);
		return { width: height * ASPECT, height };
	});
	const left = $derived({ x: step * lerp(-0.56, -0.82, slide), rotation: lerp(-0.08, 0, slide) });
	const mid = $derived({ x: step * lerp(0.56, 0, slide), rotation: lerp(0.08, 0, slide) });
	const right = $derived({ x: step * 0.82 });

	const leftPhase = $derived(
		u < BOMB_AT ? 'armed' : u < WILD_AT ? 'explode' : u < ARRIVE[0] + SPLAT_SWAP ? 'wild' : u < PAY_AT ? 'cloner' : 'pay',
	);
	const midPhase = $derived(u < CAST_AT ? 'still' : u < CAST_AT + 0.5 ? 'cast' : u < PAY_AT ? 'still' : 'pay');
	const rightPhase = $derived(
		u < ROYAL_AT
			? 'none'
			: u < ROYAL_AT + 0.1
				? 'fall'
				: u < ROYAL_AT + 0.1 + LAND_S
					? 'land'
					: u < ARRIVE[1] + SPLAT_SWAP
						? 'royal'
						: u < PAY_AT
							? 'cloner'
							: 'pay',
	);
	const royalFall = $derived(clamp01((u - ROYAL_AT) / 0.1));
	const armedRig = $derived(leftPhase === 'armed' && props.alive && props.resetK === 0);
	const payLands = $derived(u >= PAY_AT && u < PAY_AT + LAND_S);
	const flood = $derived(u >= FLOOD_AT && u < FLOOD_AT + FLOOD_S);
	const splat = (i: number) => u >= ARRIVE[i] && u < ARRIVE[i] + SPLAT_S;

	// the two signs in flight, from the cloner to its neighbours
	const ghosts = $derived(
		[left.x, right.x].map((to, i) => {
			const k = clamp01((u - FLY_AT - i * 0.06) / FLIGHT);
			const rise = clamp01(k / 0.4);
			const fall = clamp01((k - 0.4) / 0.6);
			// up for the first 40% of the flight, down onto the target for the rest
			const height = k < 0.4 ? 1 - (1 - rise) ** 2 : 1 - fall * fall;
			return {
				flying: u >= FLY_AT + i * 0.06 && k < 1,
				x: lerp(mid.x, to, quartInOut(k)),
				y: -GHOST.arc * tile.height * height,
				scale: k < 0.4 ? lerp(0.6, 1, 1 - (1 - rise) ** 2) : lerp(1, 0.7, fall * fall),
			};
		}),
	);
	// what stands while the cycle resets: the row fades out, the pair fades in
	const rowAlpha = $derived(1 - props.resetK);
</script>

<!-- the paying symbol every cloner turns into: lands, then rests -->
{#snippet pay()}
	<Container>
		<Sprite key="h4.png" anchor={0.5} {...tile} alpha={payLands ? 0 : 1} />
	</Container>
	<Container>
		{#if payLands}
			{#key props.cycleN}
				<SpineProvider key="msH4Anim" {...tile}>
					<SpineTrack trackIndex={0} animationName="land" />
				</SpineProvider>
			{/key}
		{/if}
	</Container>
{/snippet}

<!-- the clone effect over a tile (the game's CloneFx: its box is the tile's height, square) -->
{#snippet cloneFx(kind: 'splat' | 'flood')}
	{#key props.cycleN}
		<SpineProvider key="msCloneFx" width={tile.height} height={tile.height}>
			<SpineTrack trackIndex={0} animationName={kind} />
		</SpineProvider>
	{/key}
{/snippet}

<Container alpha={rowAlpha}>
	<!-- left: the bomb, the Wild it leaves, a cloner, the paying symbol -->
	<Container x={left.x} rotation={left.rotation} scale={props.pop}>
		<Container>
			<Sprite key="bs_i_sym_bomb.png" anchor={0.5} {...tile} alpha={leftPhase === 'armed' && !armedRig ? 1 : 0} />
		</Container>
		<Container>
			{#if armedRig}
				<SpineProvider key="msBombAnim" {...tile}>
					<SpineTrack trackIndex={0} animationName="idle" loop />
				</SpineProvider>
			{:else if leftPhase === 'explode'}
				{#key props.cycleN}
					<SpineProvider key="msBombAnim" {...tile}>
						<SpineTrack trackIndex={0} animationName="explode_wild" />
					</SpineProvider>
				{/key}
			{/if}
		</Container>
		<Container>
			{#if leftPhase === 'wild'}
				<Sprite key="wild.png" anchor={0.5} {...tile} />
			{:else if leftPhase === 'cloner'}
				<Sprite key="bs_i_sym_cloner.png" anchor={0.5} {...tile} />
			{/if}
		</Container>
		<Container>
			{#if leftPhase === 'pay'}
				{@render pay()}
			{/if}
		</Container>
		<Container>
			{#if splat(0)}
				{@render cloneFx('splat')}
			{:else if flood}
				{@render cloneFx('flood')}
			{/if}
		</Container>
	</Container>

	<!-- right: a royal drops in, becomes a cloner, then the paying symbol -->
	<Container x={right.x} y={rightPhase === 'fall' ? -props.artH * 0.5 * (1 - royalFall * royalFall) : 0}>
		<Container>
			{#if rightPhase === 'fall' || rightPhase === 'royal'}
				<Sprite key="A.png" anchor={0.5} {...tile} alpha={rightPhase === 'fall' ? royalFall : 1} />
			{:else if rightPhase === 'cloner'}
				<Sprite key="bs_i_sym_cloner.png" anchor={0.5} {...tile} />
			{/if}
		</Container>
		<Container>
			{#if rightPhase === 'land'}
				{#key props.cycleN}
					<SpineProvider key="msAAnim" {...tile}>
						<SpineTrack trackIndex={0} animationName="land" />
					</SpineProvider>
				{/key}
			{/if}
		</Container>
		<Container>
			{#if rightPhase === 'pay'}
				{@render pay()}
			{/if}
		</Container>
		<Container>
			{#if splat(1)}
				{@render cloneFx('splat')}
			{:else if flood}
				{@render cloneFx('flood')}
			{/if}
		</Container>
	</Container>

	<!-- middle: the cloner itself -->
	<Container x={mid.x} rotation={mid.rotation} scale={props.pop}>
		<Container>
			<Sprite key="bs_i_sym_cloner.png" anchor={0.5} {...tile} alpha={midPhase === 'still' ? 1 : 0} />
		</Container>
		<Container>
			{#if midPhase === 'cast'}
				{#key props.cycleN}
					<SpineProvider key="msClonerAnim" {...tile}>
						<SpineTrack trackIndex={0} animationName="cast" />
					</SpineProvider>
				{/key}
			{/if}
		</Container>
		<Container>
			{#if midPhase === 'pay'}
				{@render pay()}
			{/if}
		</Container>
		<Container>
			{#if flood}
				{@render cloneFx('flood')}
			{/if}
		</Container>
	</Container>

	<!-- the signs in flight, over everything -->
	<Container>
		{#each ghosts as ghost, i (i)}
			{#if ghost.flying}
				<Container x={ghost.x} y={ghost.y} scale={ghost.scale}>
					<Sprite
						key="msClonerGhost"
						anchor={0.5}
						width={GHOST.width * tile.height}
						height={GHOST.width * tile.height * GHOST.aspect}
						tint={GHOST.tint}
						alpha={GHOST.alpha}
					/>
				</Container>
			{/if}
		{/each}
	</Container>
</Container>

<!-- the pair as it rests, fading back in while the cycle resets -->
<Container alpha={props.resetK}>
	{#if props.resetK > 0}
		{@const height = props.artH * 0.94}
		<Sprite key="bs_i_sym_bomb.png" anchor={0.5} x={-step * 0.56} rotation={-0.08} width={height * ASPECT} height={height} />
		<Sprite key="bs_i_sym_cloner.png" anchor={0.5} x={step * 0.56} rotation={0.08} width={height * ASPECT} height={height} />
	{/if}
</Container>
