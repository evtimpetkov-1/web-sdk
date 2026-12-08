<script lang="ts">
	/**
	 * PLACEHOLDER win table (2026-12-08): what each gift box pays, at the current bet,
	 * from config.multipliers (made up until the math). Rendered at the top of the
	 * generic UI's info page.
	 */
	import { stateBet } from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import config from '../game/config';

	type Props = { embedded?: boolean };
	const props: Props = $props();
	void props;

	const boxes = $derived(
		config.multipliers.map((multiplier, slot) => ({
			slot,
			multiplier: `${Number(multiplier.toFixed(2))}×`,
			win: numberToCurrencyString(stateBet.betAmount * multiplier),
		})),
	);
</script>

<div class="paytable">
	<h2>Gift boxes</h2>
	<p>A ball pays the multiplier of the box it lands in. Values are shown for the current bet.</p>
	<div class="boxes">
		{#each boxes as box (box.slot)}
			<div class="box">
				<strong>{box.multiplier}</strong>
				<span>{box.win}</span>
			</div>
		{/each}
	</div>
</div>

<style lang="scss">
	.paytable {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	h2 {
		margin: 0;
		font-size: 1.05rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	p {
		margin: 0;
	}
	.boxes {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(4.6rem, 1fr));
		gap: 0.4rem;
	}
	.box {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0.4rem 0.2rem;
		border-radius: 0.5rem;
		background: rgba(255, 255, 255, 0.08);
		strong {
			font-size: 1rem;
		}
		span {
			font-size: 0.8rem;
			opacity: 0.75;
		}
	}
</style>
