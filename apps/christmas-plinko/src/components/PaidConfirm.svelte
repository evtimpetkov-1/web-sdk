<script lang="ts">
	/**
	 * The CONFIRMATION of a paid switch (stateGame.confirm; Evtim, 2026-12-09: "It will require confirmation screen on
	 * click", then "we just need the first confirmation"; Stake: a mode costing more than 2x is confirmed): ANTE or
	 * 100 BALLS as it is switched ON (confirming 100 BALLS also drops the first 100 at once). The price is what each drop costs with it on, the other switch included (100x a
	 * drop; 1,000x with both). The shop's confirmation card in look (white card, the cost, back and CONFIRM). A press
	 * that opened it cannot also confirm it: nothing acts for 250 ms (the shop's ghost-click guard).
	 */
	import { OnHotkey } from 'components-shared';
	import { zIndex } from 'constants-shared/zIndex';
	import { stateBet } from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import config from '../game/config';
	import { getContext } from '../game/context';
	import { modeKey } from '../game/stateGame.svelte';
	import { modeName } from '../game/modeNames';
	import { i18nDerived } from '../i18n/i18nDerived';

	const context = getContext();
	const kind = $derived(context.stateGame.confirm);
	// the mode switching it on leads to: the other switch stays as it is
	const key = $derived(
		modeKey(
			context.stateGameDerived.mode(),
			kind === 'ante' || context.stateGameDerived.ante(),
			kind === 'hundred' || context.stateGameDerived.hundred(),
		),
	);
	const cost = $derived(config.betModes[key.toLowerCase() as keyof typeof config.betModes]?.cost ?? 1);
	const price = $derived(numberToCurrencyString(stateBet.betAmount * cost));
	const affordable = $derived(stateBet.betAmount > 0 && stateBet.balanceAmount >= stateBet.betAmount * cost);

	let armed = $state(false);
	$effect(() => {
		if (!kind) {
			armed = false;
			return;
		}
		armed = false;
		const timer = setTimeout(() => (armed = true), 250);
		return () => clearTimeout(timer);
	});

	const close = () => {
		if (!armed) return;
		context.stateGame.confirm = '';
	};
	const confirm = () => {
		if (!armed || !affordable) return;
		context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_cp_confirm', forcePlay: true });
		// read before closing: `key` follows `kind`
		const what = kind;
		// the Ante's switch is seen to go on a moment later (100 BALLS starts its round at once: the globe's own sounds)
		if (what === 'ante') setTimeout(() => context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_cp_switch', forcePlay: true }), 180);
		const mode = key;
		context.stateGame.confirm = '';
		if (what) stateBet.activeBetModeKey = mode;
		// 100 BALLS: the confirmation IS the first drop (Evtim, 2026-12-09: "when 100balls is confirmed, the round should
		// start automatically not to wait for spin button click"); it then stays on for the next presses of DROP
		if (what === 'hundred') context.eventEmitter.broadcast({ type: 'bet' });
	};
</script>

{#if kind}
	<OnHotkey hotkey="Escape" onpress={close} />
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div
		class="veil"
		style={`z-index: ${zIndex.modal + 2};`}
		data-test="paid-confirm"
		onclick={(event) => {
			if (event.target === event.currentTarget) close();
		}}
	>
		<div class="card" role="dialog" aria-modal="true" aria-label={kind === 'ante' ? i18nDerived.ante() : i18nDerived.hundredBalls()}>
			<div class="head" class:ante={kind === 'ante'}>
				<span class="badge">{kind === 'ante' ? '×5' : '100'}</span>
				<h2>{kind === 'ante' ? i18nDerived.ante() : i18nDerived.hundredBalls()}</h2>
				<span class="mode">{modeName(key) ?? key}</span>
			</div>
			<div class="body">
				<p>{kind === 'ante' ? i18nDerived.anteText() : i18nDerived.hundredText()}</p>
				<div class="cost-label">{i18nDerived.costPerDrop()}</div>
				<div class="price amount" data-test="paid-confirm-price">{price}</div>
				<div class="actions">
					<button class="cta off" aria-label="Back" onclick={close}>✕</button>
					<button class="cta" data-test="paid-confirm-button" disabled={!affordable} onclick={confirm}>
						{i18nDerived.confirm()}
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}

<style lang="scss">
	.veil {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		padding: 0.8rem;
		background: rgba(8, 9, 12, 0.62);
		font-family: var(--gui-font, 'Inter', system-ui, sans-serif);
		animation: veil-in 160ms ease-out;
		touch-action: none;
	}

	.card {
		width: min(19rem, 100%);
		max-height: 100%;
		overflow-y: auto;
		border-radius: 0.6rem;
		background: #ffffff;
		color: #14161b;
		box-shadow: 0 0.4rem 1.2rem rgba(0, 0, 0, 0.45);
		animation: card-in 200ms cubic-bezier(0.34, 1.4, 0.6, 1);
	}

	/* a dark head with the choice's mark, as the shop's picture strip */
	.head {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.3rem;
		padding: 0.9rem 0.8rem 0.75rem;
		background: #1a1c22;
		color: #fff;

		h2 {
			margin: 0;
			font-size: 1.05rem;
			font-weight: 800;
			letter-spacing: 0.05em;
			text-transform: uppercase;
		}
	}
	.badge {
		display: grid;
		place-items: center;
		min-width: 2.6rem;
		height: 2.6rem;
		padding: 0 0.5rem;
		box-sizing: border-box;
		border-radius: 99px;
		background: var(--gui-accent, #ffc83d);
		color: var(--gui-on-accent, #16130a);
		font-size: 1.1rem;
		font-weight: 900;
	}
	.mode {
		font-size: 0.72rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.62);
	}

	.body {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
		padding: 0.8rem 0.8rem 0.85rem;
		text-align: center;

		p {
			margin: 0;
			font-size: 0.8rem;
			line-height: 1.35;
			color: #4a4f59;
		}
	}
	.cost-label {
		margin-top: 0.3rem;
		font-size: 0.66rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #5b606b;
	}
	.price {
		font-size: 1.5rem;
		font-weight: 800;
	}

	.actions {
		align-self: stretch;
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.45rem;
		margin-top: 0.3rem;
	}
	.cta {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0.7rem 0.5rem;
		border-radius: 0.4rem;
		background: var(--gui-accent, #ffc83d);
		color: var(--gui-on-accent, #16130a);
		font-size: 0.9rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		transition: filter 120ms ease;

		&:hover:not(:disabled) {
			filter: brightness(1.07);
		}
		&:disabled {
			opacity: 0.35;
		}
		&.off {
			padding-inline: 0.9rem;
			background: #14161b;
			color: #fff;
		}
	}

	@keyframes veil-in {
		from {
			opacity: 0;
		}
	}
	@keyframes card-in {
		from {
			transform: scale(0.9);
			opacity: 0;
		}
	}
</style>
