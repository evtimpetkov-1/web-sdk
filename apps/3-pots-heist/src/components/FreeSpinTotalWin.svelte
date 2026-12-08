<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut, cubicOut } from 'svelte/easing';

	import { FadeContainer } from 'components-pixi';
	import { stateBet } from 'state-shared';
	import { bookEventAmountToWinCurrencyString } from 'utils-shared/amount';

	import BoardContainer from './BoardContainer.svelte';
	import { getContext } from '../game/context';
	import { TOTAL_WIN_PLACE } from '../game/constants';
	import { TOTAL_BELOW } from '../game/stateGame.svelte';
	import CounterLine from './CounterLine.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';
	import { drawnOrder } from '../i18n/format';

	/**
	 * TOTAL WIN: the feature's running total (the book's last setTotalWin), one line in
	 * the right half of the frame's bottom steel. Shown for the same span as the free
	 * spins counter.
	 */
	const context = getContext();
	const line = $derived(context.stateGameDerived.counterLine());
	// under the frame, larger, on the intro's purple brush stroke (Evtim, 2026-12-03; constants.ts TOTAL_WIN_PLACE),
	// or on the frame's steel as it was
	const below = TOTAL_WIN_PLACE === 'below';
	const at = $derived(context.stateGameDerived.totalWinAt());

	const shown = new Tween(0, { duration: 400, easing: cubicOut });
	// a Collect's value that has flown to the line counts in at once (the book's setTotalWin only comes at the
	// spin's end, and then replaces it): 2026-12-02, with the punch below
	let landed = $state(0);
	$effect(() => {
		const total = stateBet.winBookEventAmount;
		landed = 0;
		shown.set(total);
	});
	const bump = new Tween(1);
	// only the amount swells, the words stand still (CounterLine)
	const BUMP = { scale: 1.65, up: 110, down: 380 };

	let show = $state(false);

	context.eventEmitter.subscribeOnMount({
		freeSpinCounterShow: () => (show = true),
		freeSpinCounterHide: () => (show = false),
		// under the frame it would stand right under the outro's own count: it leaves as the outro comes
		freeSpinOutroShow: () => (show = false),
		counterBump: async ({ amount }) => {
			if (context.stateGame.gameType !== 'freegame') return;
			landed += amount;
			shown.set(stateBet.winBookEventAmount + landed);
			await bump.set(BUMP.scale, { duration: BUMP.up, easing: cubicOut });
			await bump.set(1, { duration: BUMP.down, easing: backOut });
		},
	});
</script>

<FadeContainer {show}>
	<BoardContainer>
		<CounterLine
			id="total"
			x={at.x}
			y={at.y}
			label={i18nDerived.totalWin()}
			amount={drawnOrder(bookEventAmountToWinCurrencyString(shown.current))}
			size={below ? TOTAL_BELOW.size : line.size}
			maxWidth={below ? TOTAL_BELOW.maxWidth : line.maxWidth}
			swash={below ? { height: TOTAL_BELOW.height, min: TOTAL_BELOW.swashMin } : undefined}
			bump={bump.current}
		/>
	</BoardContainer>
</FadeContainer>
