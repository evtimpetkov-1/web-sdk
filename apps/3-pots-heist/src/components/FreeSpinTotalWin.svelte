<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut, cubicOut } from 'svelte/easing';

	import { FadeContainer } from 'components-pixi';
	import { stateBet } from 'state-shared';
	import { bookEventAmountToWinCurrencyString } from 'utils-shared/amount';

	import BoardContainer from './BoardContainer.svelte';
	import { getContext } from '../game/context';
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
			x={line.right}
			y={line.y}
			label={i18nDerived.totalWin()}
			amount={drawnOrder(bookEventAmountToWinCurrencyString(shown.current))}
			size={line.size}
			maxWidth={line.maxWidth}
			bump={bump.current}
		/>
	</BoardContainer>
</FadeContainer>
