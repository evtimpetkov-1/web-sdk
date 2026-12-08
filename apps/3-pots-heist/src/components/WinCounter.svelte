<script lang="ts" module>
	export type EmitterEventWinCounter =
		| { type: 'winCounterShow' }
		| { type: 'winCounterHide' }
		| { type: 'winCounterUpdate'; amount: number }
		/** a collected value has just landed on the counter line (BoardFx): the line punches up */
		| { type: 'counterBump'; amount: number };
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut, cubicOut } from 'svelte/easing';

	import { FadeContainer } from 'components-pixi';
	import { bookEventAmountToWinCurrencyString } from 'utils-shared/amount';

	import BoardContainer from './BoardContainer.svelte';
	import { getContext } from '../game/context';
	import { reachesTotalBet } from '../game/utils';
	import { TOTAL_WIN_PLACE } from '../game/constants';
	import { TOTAL_BELOW } from '../game/stateGame.svelte';
	import CounterLine from './CounterLine.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';
	import { drawnOrder } from '../i18n/format';

	/**
	 * The base game's WIN line: what the spin paid. Under the frame, on the intro's purple brush stroke, as TOTAL
	 * WIN is in free spins (Evtim, 2026-12-03: "the win amount which is on top of the reels frame (bottom part)
	 * needs to have purple background similiar to total win and be below the reels frame"; constants.ts
	 * TOTAL_WIN_PLACE, 'frame' = on the frame's bottom steel as it was). A win that reaches the bet counts up; a smaller one just
	 * shows. It stays up after its round and leaves when the next spin starts. In free
	 * spins the TOTAL WIN line stands in for it (FreeSpinTotalWin).
	 */
	const context = getContext();
	const line = $derived(context.stateGameDerived.counterLine());
	const below = TOTAL_WIN_PLACE === 'below';
	const at = $derived(context.stateGameDerived.winAt());
	const COUNT_MS = 500;
	// only the amount swells, the word stands still (CounterLine)
	const BUMP = { scale: 1.65, up: 110, down: 380 };

	let show = $state(false);
	const amount = new Tween(0, { duration: COUNT_MS, easing: cubicOut });
	const visible = $derived(show && context.stateGame.gameType !== 'freegame');
	// the figure frozen as the line fades out, so the next spin's reset does not flash
	let frozen = $state<number | null>(null);
	const shown = $derived(frozen ?? amount.current);
	// the punch when a collected value lands on it (Evtim, 2026-12-02: "the amount of the counter should have
	// some scale up animation to show it was bumped up")
	const bump = new Tween(1);
	const punch = async () => {
		await bump.set(BUMP.scale, { duration: BUMP.up, easing: cubicOut });
		await bump.set(1, { duration: BUMP.down, easing: backOut });
	};

	context.eventEmitter.subscribeOnMount({
		winCounterShow: () => {
			// already up for this spin (a second amount landing on it): it counts on from where it stands
			if (show && frozen === null) return;
			frozen = null;
			amount.set(0, { duration: 0 });
			show = true;
		},
		winCounterHide: () => {
			if (show) frozen = amount.current;
			show = false;
		},
		counterBump: () => {
			if (context.stateGame.gameType !== 'freegame') punch();
		},
		winCounterUpdate: async (emitterEvent) => {
			await amount.set(emitterEvent.amount, {
				duration: reachesTotalBet(emitterEvent.amount) ? COUNT_MS : 0,
			});
		},
	});
</script>

<FadeContainer show={visible}>
	<BoardContainer>
		<CounterLine
			id="win"
			x={at.x}
			y={at.y}
			label={i18nDerived.win()}
			amount={drawnOrder(bookEventAmountToWinCurrencyString(shown))}
			size={below ? TOTAL_BELOW.size : line.size}
			maxWidth={below ? TOTAL_BELOW.maxWidth : line.maxWidth}
			swash={below ? { height: TOTAL_BELOW.height, min: TOTAL_BELOW.swashMin * 0.72 } : undefined}
			bump={bump.current}
		/>
	</BoardContainer>
</FadeContainer>
