<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut, cubicOut } from 'svelte/easing';

	import { Container, Rectangle } from 'pixi-svelte';
	import { ResponsiveText } from 'components-pixi';
	import { MainContainer } from 'components-layout';
	import { stateBet } from 'state-shared';
	import { bookEventAmountToWinCurrencyString, numberToCurrencyString } from 'utils-shared/amount';

	import { getContext } from '../game/context';
	import { replayTotalCost } from '../game/replayRound';
	import { REPLAY_STRIP, replayStripRow } from '../game/replayStrip';
	import { i18nDerived } from '../i18n/i18nDerived';

	/**
	 * The readouts that stay on screen WHILE a replay plays back.
	 *
	 * Replay mode hides the whole <UI> (no balance, no spin, no bet selector, no
	 * autoplay), which left nothing visible at all. The approval docs' replay
	 * "Keep / Show" column asks for the win amount, the replay bet amount and
	 * the currency to remain visible throughout — this is that, and nothing
	 * more: no buttons, so there is no route back into normal play.
	 *
	 * Styled as the game's own bottom bar (the generic UI's: Inter, dim captions over white amounts; until
	 * 2026-12-08 it read stateUiTheme's fonts, whose Cinzel this game does not load, so it showed a plain serif) so
	 * it reads as part of the game rather than a platform overlay — the balance column is simply given over to a
	 * standing REPLAY marker. Ported from Kraken's Wilds, where it passed review.
	 *
	 * In free spins a fourth column shows the spins LEFT (stateGame.freeSpinsLeft, kept by FreeSpinCounter): in
	 * normal play that count is inside Spin, and a replay has no bar (Evtim, 2026-12-08: "in replay - can you move
	 * the free spins left counter somewhere and make it more visible"). It punches up as it changes.
	 */
	const context = getContext();

	const w = $derived(context.stateLayoutDerived.mainLayoutStandard().width);
	const h = $derived(context.stateLayoutDerived.mainLayoutStandard().height);
	const cx = $derived(w * 0.5);
	const isDesktop = $derived(context.stateLayoutDerived.layoutType() === 'desktop');

	/**
	 * Copied from the real bars so the plate lands exactly where the player is
	 * used to it: desktop runs a shorter bar and smaller type, every other
	 * layout shares the taller one (see LayoutDesktop vs Portrait / Landscape /
	 * Tablet in components-ui-pixi).
	 */
	const rowY = $derived(h - replayStripRow(context.stateLayoutDerived.layoutType()));

	// the generic bar's lettering (GenericUI: Inter 700, captions uppercase in 62% white, amounts white)
	const labelStyle = $derived({
		fontFamily: ['Inter', 'sans-serif'],
		fontSize: isDesktop ? 26 : 34,
		fontWeight: '700' as const,
		// (62% white over the strip's near-black, as one solid colour: a text style has no alpha of its own)
		fill: 0xa2a2a6,
		letterSpacing: 1.5,
	});

	const valueStyle = $derived({
		fontFamily: ['Inter', 'sans-serif'],
		fontSize: isDesktop ? 33 : 44,
		fontWeight: '700' as const,
		fill: 0xffffff,
		letterSpacing: 1,
		dropShadow: { color: 0x000000, blur: 3, distance: 2, alpha: 0.5 },
	});
	// the standing REPLAY marker stays the most visible caption: the accent gold, not the dim captions' grey
	const markerStyle = $derived({ ...labelStyle, fill: 0xffc83d });
	// the spins left: larger than the amounts, in the game's gold
	const countStyle = $derived({ ...valueStyle, fontSize: isDesktop ? 40 : 52, fill: 0xffc83d });

	/**
	 * Three proportional columns, mirroring the real bar's BALANCE / WIN / BET
	 * rhythm with the balance slot given over to a standing REPLAY marker.
	 * Everything is a fraction of the standard width, so the same numbers hold
	 * for the 1920-wide layouts and the 1080-wide portrait one — absolute
	 * offsets collided with the WIN column in portrait.
	 */
	// the strip behind the readouts, standard units
	const STRIP_HEIGHT = REPLAY_STRIP.half * 2;
	// the spins left while free spins run (undefined outside them): then the strip has four columns
	const spinsLeft = $derived(context.stateGame.freeSpinsLeft);
	const four = $derived(spinsLeft !== undefined);
	const markerX = $derived(w * (four ? 0.125 : 0.2));
	const spinsX = $derived(w * 0.375);
	const winX = $derived(w * (four ? 0.625 : 0.5));
	const betX = $derived(w * (four ? 0.875 : 0.8));
	const markerMaxWidth = $derived(w * (four ? 0.2 : 0.22));
	// a safety cap only — it never binds on the amounts themselves
	const columnMaxWidth = $derived(w * (four ? 0.23 : 0.26));
	// the count punches up as it changes
	const punch = new Tween(1);
	let shown: number | undefined;
	$effect(() => {
		const now = spinsLeft;
		if (shown !== undefined && now !== undefined && now !== shown) {
			punch.set(1.35, { duration: 110, easing: cubicOut }).then(() => punch.set(1, { duration: 320, easing: backOut }));
		}
		shown = now;
	});

	const winValue = $derived(bookEventAmountToWinCurrencyString(stateBet.winBookEventAmount));
	// the REAL cost: base bet x the round's cost multiplier. Not
	// stateBetDerived.betCost(), which only applies a multiplier for 'activate'
	// modes and so would report a bought round at its base bet.
	const betValue = $derived(numberToCurrencyString(replayTotalCost()));
</script>

<MainContainer standard alignVertical="bottom">
	<!-- a plain dark strip behind the readouts, as wide as any screen (the generic bar's look) -->
	<Rectangle x={-w * 2} y={rowY - STRIP_HEIGHT / 2} width={w * 5} height={STRIP_HEIGHT * 2} backgroundColor={0x0b0c10} alpha={0.86} />

	<!-- standing REPLAY marker, in the slot the balance readout normally holds,
	     so it stays obvious throughout that this is a replay, not a live round -->
	<Container x={markerX} y={rowY}>
		<ResponsiveText
			text={i18nDerived.replay()}
			style={markerStyle}
			anchor={0.5}
			maxWidth={markerMaxWidth}
		/>
	</Container>

	<!-- FREE SPINS LEFT (free spins only) -->
	{#if four}
		<Container x={spinsX} y={rowY}>
			<ResponsiveText
				text={i18nDerived.freeSpinsLeft()}
				style={labelStyle}
				anchor={{ x: 0.5, y: 1 }}
				y={-6}
				maxWidth={columnMaxWidth}
			/>
			<Container y={4 + (isDesktop ? 20 : 26)} scale={punch.current}>
				<ResponsiveText text={`${spinsLeft}`} style={countStyle} anchor={{ x: 0.5, y: 0.5 }} maxWidth={columnMaxWidth} />
			</Container>
		</Container>
	{/if}

	<!-- WIN -->
	<Container x={winX} y={rowY}>
		<ResponsiveText
			text={i18nDerived.win()}
			style={labelStyle}
			anchor={{ x: 0.5, y: 1 }}
			y={-6}
			maxWidth={columnMaxWidth}
		/>
		<ResponsiveText
			text={winValue}
			style={valueStyle}
			anchor={{ x: 0.5, y: 0 }}
			y={4}
			maxWidth={columnMaxWidth}
		/>
	</Container>

	<!-- BET — the amount the round actually cost -->
	<Container x={betX} y={rowY}>
		<ResponsiveText
			text={i18nDerived.bet()}
			style={labelStyle}
			anchor={{ x: 0.5, y: 1 }}
			y={-6}
			maxWidth={columnMaxWidth}
		/>
		<ResponsiveText
			text={betValue}
			style={valueStyle}
			anchor={{ x: 0.5, y: 0 }}
			y={4}
			maxWidth={columnMaxWidth}
		/>
	</Container>
</MainContainer>
