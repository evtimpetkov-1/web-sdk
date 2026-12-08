<script lang="ts">
	/**
	 * The risk switch: BASE / HIGH / EXTREME (Evtim, 2026-12-08: "three modes UI of a somekind base high
	 * extreme modes"). Each is its own RGS mode at 1x; the choice is the bet's mode
	 * (stateBet.activeBetModeKey) and the board's slots follow it. Locked while any ball is still falling
	 * or a request is out, so a round's risk never changes under it. HTML, in the generic bar's look;
	 * placed by stateGameDerived.boardStage(): a column left of the board on wide screens, a row under it
	 * on upright ones.
	 */
	import { stateBet } from 'state-shared';

	import { getContext } from '../game/context';
	import { modeName } from '../game/modeNames';
	import { RISK_MODES } from '../game/stateGame.svelte';

	const context = getContext();
	const place = $derived(context.stateGameDerived.boardStage().mode);
	const unit = $derived(Math.max(0.6, Math.min(1.4, context.stateLayoutDerived.mainLayoutStandard().scale * 1.6)));
	const locked = $derived(context.stateGame.ballsInFlight > 0 || !context.stateXstateDerived.isIdle());
	const active = $derived(context.stateGameDerived.mode());

	const pick = (key: string) => {
		if (locked) return;
		stateBet.activeBetModeKey = key.toUpperCase();
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
	};
</script>

<div
	class="modes {place.kind}"
	class:locked
	style="left: {place.x}px; top: {place.y}px; --u: {unit};"
	role="radiogroup"
	aria-label="Risk"
>
	{#each RISK_MODES as key (key)}
		<button
			type="button"
			role="radio"
			aria-checked={active === key}
			class:on={active === key}
			class={key}
			disabled={locked && active !== key}
			onclick={() => pick(key)}
		>
			{(modeName(key) ?? key).toUpperCase()}
		</button>
	{/each}
</div>

<style lang="scss">
	.modes {
		position: absolute;
		z-index: 5;
		display: flex;
		gap: calc(8px * var(--u));
		transform: translate(-50%, -50%);
		padding: calc(6px * var(--u));
		border-radius: calc(14px * var(--u));
		background: rgba(10, 14, 24, 0.72);
		box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45);
		touch-action: manipulation;
		&.column {
			flex-direction: column;
		}
	}
	button {
		min-width: calc(108px * var(--u));
		padding: calc(10px * var(--u)) calc(14px * var(--u));
		border: 2px solid rgba(255, 255, 255, 0.14);
		border-radius: calc(10px * var(--u));
		background: rgba(255, 255, 255, 0.06);
		color: rgba(255, 255, 255, 0.82);
		font: 700 calc(15px * var(--u)) / 1 Inter, sans-serif;
		letter-spacing: 0.08em;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background 0.15s,
			border-color 0.15s,
			color 0.15s;
		&.on {
			color: #1a1205;
			background: #ffc83d;
			border-color: #ffc83d;
		}
		&.on.high {
			background: #ff8a3d;
			border-color: #ff8a3d;
		}
		&.on.extreme {
			color: #fff;
			background: #d0243a;
			border-color: #d0243a;
		}
		&:disabled {
			opacity: 0.35;
			cursor: default;
		}
	}
	.locked button.on {
		cursor: default;
	}
	@media (hover: hover) {
		.modes:not(.locked) button:not(.on):hover {
			background: rgba(255, 255, 255, 0.14);
		}
	}
</style>
