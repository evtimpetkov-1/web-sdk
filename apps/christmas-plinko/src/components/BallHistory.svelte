<script lang="ts">
	/**
	 * The last balls landed, INSIDE THE BAR (Evtim, 2026-12-09: "I think we should implement the history inside the
	 * bar too"): rendered by GenericUI in its column (`railInfo`), so sized in the bar's units (--u) and lettered like
	 * its captions. Newest first, reading order: HISTORY_BAR (three rows of four), the newest at the top left pops in and the others
	 * slide on; empty places are faint outlines, so nothing moves while the history fills. Chips are the presents'
	 * colours (SLOT_FILLS); a ball that collected multiplier pins glows in its pin colour with its xN badge.
	 */
	import { cubicOut } from 'svelte/easing';

	import { HISTORY_BAR, PIN_TONES, SLOT_FILLS } from '../game/constants';
	import { stateGame } from '../game/stateGame.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';

	const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
	const label = (multiplier: number) => `${Number(multiplier.toFixed(2))}x`;
	const times = (multiplier: number) => `×${Number(multiplier.toFixed(2))}`;
	const look = (multiplier: number) => SLOT_FILLS.find(([min]) => multiplier >= min) ?? SLOT_FILLS[SLOT_FILLS.length - 1];
	const pinTone = (pins: number) => (pins > 1 ? PIN_TONES.find((tone) => pins >= tone.min) : undefined);

	/**
	 * chips slide one place along their row as a new one comes in; the one that wraps to the next row fades in there
	 * instead (sliding, it crossed its whole row over the others)
	 */
	const shift = (_node: Element, { from, to }: { from: DOMRect; to: DOMRect }) => {
		const dx = from.left - to.left;
		const dy = from.top - to.top;
		if (Math.abs(dy) > 2) return { duration: 220, easing: cubicOut, css: (t: number) => `opacity: ${t}; transform: scale(${0.85 + 0.15 * t})` };
		return { duration: 220, easing: cubicOut, css: (_t: number, u: number) => `transform: translate(${u * dx}px, ${u * dy}px)` };
	};

	const SIZE = HISTORY_BAR.columns * HISTORY_BAR.rows;
	const entries = $derived(stateGame.history.slice(0, SIZE));
	const empty = $derived(Math.max(0, SIZE - entries.length));
</script>

<div class="history" role="list" aria-label={i18nDerived.history()} data-test="ball-history">
	<span class="caption">{i18nDerived.history()}</span>
	<div class="chips" style={`--columns: ${HISTORY_BAR.columns}`}>
		{#each entries as entry, i (entry.id)}
			{@const [, fill, ink] = look(entry.multiplier)}
			{@const tone = pinTone(entry.pins)}
			<div
				class="chip"
				class:newest={i === 0}
				class:long={label(entry.multiplier).length === 5}
				class:longer={label(entry.multiplier).length > 5}
				class:pinned={!!tone}
				role="listitem"
				style={`--fill: ${hex(fill)}; --ink: ${hex(ink)}; --age: ${1 - i * 0.045};${tone ? ` --pin: ${hex(tone.badge)};` : ''}`}
				animate:shift
			>
				<span class="value">{label(entry.multiplier)}</span>
				{#if tone}
					<span class="badge" class:small={times(entry.pins).length > 3}>{times(entry.pins)}</span>
				{/if}
			</div>
		{/each}
		{#each { length: empty } as _, i (i)}
			<div class="chip empty" aria-hidden="true"></div>
		{/each}
	</div>
</div>

<style lang="scss">
	.history {
		--chip-h: calc(var(--u) * 46);
		--chip-fs: calc(var(--u) * 25);
		--chip-gap: calc(var(--u) * 14);
		--row-gap: calc(var(--u) * 24);
		--badge: calc(var(--u) * 30);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: calc(var(--u) * 10);
		width: 100%;
	}
	/* the bar's touch sizes (phone landscape, popouts): its captions grow there too */
	:global(.rail.touch) .history {
		--chip-h: calc(var(--u) * 50);
		--chip-fs: calc(var(--u) * 29);
		--chip-gap: calc(var(--u) * 14);
		--row-gap: calc(var(--u) * 22);
		--badge: calc(var(--u) * 38);
	}

	/* the bar's caption look (BALANCE, WIN, BET, RISK) */
	.caption {
		font-size: var(--fs-label);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--gui-dim);
		white-space: nowrap;
		line-height: 1.1;
	}

	.chips {
		width: 100%;
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		column-gap: var(--chip-gap);
		/* clear rows, with room for a badge riding the top edge of a chip in the row below */
		row-gap: var(--row-gap);
	}

	.chip {
		position: relative;
		height: var(--chip-h);
		box-sizing: border-box;
		display: grid;
		place-items: center;
		border-radius: calc(var(--u) * 11);
		border: calc(var(--u) * 3.5) solid #6b3208;
		background: var(--fill);
		color: var(--ink);
		opacity: var(--age);
		/* a sheen over the top third, as the presents' lids */
		background-image: linear-gradient(rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0.3));
		background-size: calc(100% - var(--u) * 10) 28%;
		background-position: 50% calc(var(--u) * 3);
		background-repeat: no-repeat;
	}
	.chip.pinned {
		opacity: 1;
		box-shadow:
			0 0 0 calc(var(--u) * 3) #ffd75e,
			0 0 calc(var(--u) * 14) calc(var(--u) * 5) var(--pin);
		z-index: 1;
	}
	.chip.newest {
		animation: pop 320ms cubic-bezier(0.34, 1.7, 0.6, 1) both;
	}
	.chip.empty {
		border: calc(var(--u) * 2.5) dashed rgba(255, 255, 255, 0.16);
		background: rgba(255, 255, 255, 0.03);
		opacity: 1;
	}

	.value {
		font-size: var(--chip-fs);
		font-weight: 800;
		line-height: 1;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.02em;
	}
	/* "1230x" and longer still fit inside the chip's border */
	.chip.long .value {
		font-size: calc(var(--chip-fs) * 0.72);
	}
	.chip.longer .value {
		font-size: calc(var(--chip-fs) * 0.6);
	}

	/* what the pins came to, on the chip's top right corner, over every neighbour */
	.badge {
		position: absolute;
		top: calc(var(--badge) * -0.5);
		right: calc(var(--badge) * -0.35);
		z-index: 2;
		min-width: var(--badge);
		height: var(--badge);
		box-sizing: border-box;
		padding: 0 calc(var(--u) * 4);
		border-radius: calc(var(--badge) / 2);
		display: grid;
		place-items: center;
		background: var(--pin);
		border: calc(var(--u) * 2.5) solid #fff;
		box-shadow: 0 calc(var(--u) * 2) calc(var(--u) * 5) rgba(58, 10, 10, 0.55);
		color: #fff;
		font-size: calc(var(--badge) * 0.46);
		font-weight: 800;
		line-height: 1;
		white-space: nowrap;
	}
	.badge.small {
		font-size: calc(var(--badge) * 0.38);
	}

	@keyframes pop {
		from {
			transform: scale(0.4);
			opacity: 0;
		}
		60% {
			opacity: 1;
		}
		to {
			transform: scale(1);
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.chip.newest {
			animation: none;
		}
	}
</style>
