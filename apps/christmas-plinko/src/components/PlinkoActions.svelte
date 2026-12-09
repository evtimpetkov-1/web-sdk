<script lang="ts">
	/**
	 * ANTE and 100 BALLS (Evtim, 2026-12-09: "We will need an ante button and 100x button which will release 100 balls.
	 * It will require confirmation screen on click"; the math spec's ante and _100 modes). HTML, rendered by GenericUI in
	 * its `actions` place (the rail's lower band under RISK; a row over the DROP row upright), sized in the bar's units.
	 * - ANTE: a switch. Switching it ON asks first (PaidConfirm: Stake confirms a mode costing more than 2x); off is one
	 *   press. While it is on, every drop costs 10x and the pins are x10 / x15 / x25.
	 * - 100 BALLS: a switch too (Evtim, 2026-12-09: "100 balls should be active for a next spin, we just need the first
	 *   confirmation, once they fall down the feature should remain active"): switching it ON asks first; while it is on
	 *   every DROP is one round of 100 balls in the selected risk (and ante); off is one press.
	 * Both wait while balls are falling or a request is out (the board's pins belong to the round in the air).
	 *
	 * LOOK (Evtim, 2026-12-09: "I want better, prettier buttons for ante and for 100 balls"): each has its own colour and
	 * its own picture from the board: ANTE his purple x5 pin in plum and gold, 100 BALLS a stack of his snowballs in ice
	 * blue. Off they are dark and tinted; ON the whole button lights up in its colour with a glow, a light sweeps across
	 * it now and then and its picture comes alive (the pin pulses, the snowballs bob). Under the name sits a real TOGGLE
	 * with the line's small text beside it (Evtim, 2026-12-09, of the little Christmas bulb that marked on / off in the
	 * corner: "what is this thing ... if it is switch/pill it is small"); the name is fitted to the button's width (it
	 * ran out of the 100 BALLS button on desktop).
	 */
	import { stateBet } from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import assets from '../game/assets';
	import config from '../game/config';
	import { getContext } from '../game/context';
	import { SWITCH_OFF_RATE } from '../game/sound';
	import { hundredMode } from '../game/drop';
	import { modeKey } from '../game/stateGame.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';

	const context = getContext();
	const ante = $derived(context.stateGameDerived.ante());
	const hundred = $derived(context.stateGameDerived.hundred());
	const locked = $derived(context.stateGame.ballsInFlight > 0 || !context.stateXstateDerived.isIdle() || stateBet.autoSpinsCounter > 0);
	const hundredCost = $derived(config.betModes[hundredMode().toLowerCase() as keyof typeof config.betModes]?.cost ?? 100);
	const hundredPrice = $derived(numberToCurrencyString(stateBet.betAmount * hundredCost));
	// what one drop costs with the Ante on (with 100 BALLS too, if that is on)
	const anteCost = $derived(config.betModes[modeKey(context.stateGameDerived.mode(), true, hundred).toLowerCase() as keyof typeof config.betModes]?.cost ?? 10);
	const antePrice = $derived(numberToCurrencyString(stateBet.betAmount * anteCost));

	/** how wide a letter of a label is, in its font size: capitals outside the Latin alphabet are wider (Cyrillic ran out) */
	const wide = (text: string) => ([...text].some((c) => c.charCodeAt(0) > 0x24f) ? 0.86 : 0.66);
	const fit = (text: string) => `--len: ${text.length}; --cw: ${wide(text)}`;
	/** a name with a smaller tag after it (the tag is drawn at TAG of the name's size) */
	const TAG = 0.78;
	const fitRow = (name: string, tag: string) => `--len: ${(name.length + 0.6 + tag.length * TAG).toFixed(1)}; --cw: ${Math.max(wide(name), wide(tag))}`;

	const press = (wasOn: boolean) =>
		context.eventEmitter.broadcast(wasOn ? { type: 'soundOnce', name: 'sfx_cp_switch', rate: SWITCH_OFF_RATE, forcePlay: true } : { type: 'soundPressGeneral' });
	const toggleAnte = () => {
		if (locked) return;
		// off = the switch's own sound, lower; on = a plain press (its card opens, the switch sounds once confirmed)
		press(ante);
		if (ante) stateBet.activeBetModeKey = modeKey(context.stateGameDerived.mode(), false, hundred);
		else context.stateGame.confirm = 'ante';
	};
	const toggleHundred = () => {
		if (locked) return;
		press(hundred);
		if (hundred) stateBet.activeBetModeKey = modeKey(context.stateGameDerived.mode(), ante, false);
		else context.stateGame.confirm = 'hundred';
	};
</script>

<div class="actions" data-test="plinko-actions">
	<button class="act ante" class:on={ante} disabled={locked} aria-pressed={ante} data-test="ante-button" onclick={toggleAnte}>
		<span class="icon" aria-hidden="true"><img src={assets.pkPinX5.src} alt="" draggable="false" /></span>
		<span class="text">
			<!-- the name with what it does beside it; under them the switch and what a drop costs with it on (Evtim,
			     2026-12-09: "ANTE pins x5 is on the first row, the second row is the bet cost next to the switch button") -->
			<span class="name" style={fitRow(i18nDerived.ante(), i18nDerived.antePins())}>
				{i18nDerived.ante()}<em>{i18nDerived.antePins()}</em>
			</span>
			<span class="line">
				<i class="toggle" aria-hidden="true"><i></i></i>
				<span class="sub amount" style={fit(antePrice)}>{antePrice}</span>
			</span>
		</span>
	</button>
	<button class="act hundred" class:on={hundred} disabled={locked} aria-pressed={hundred} data-test="hundred-button" onclick={toggleHundred}>
		<span class="icon balls" aria-hidden="true">
			<img class="b1" src={assets.pkSnowball.src} alt="" draggable="false" />
			<img class="b2" src={assets.pkSnowball.src} alt="" draggable="false" />
			<img class="b3" src={assets.pkSnowball.src} alt="" draggable="false" />
		</span>
		<span class="text">
			<span class="name" style={fit(i18nDerived.hundredBalls())}>{i18nDerived.hundredBalls()}</span>
			<span class="line">
				<i class="toggle" aria-hidden="true"><i></i></i>
				<span class="sub amount" style={fit(hundredPrice)}>{hundredPrice}</span>
			</span>
		</span>
	</button>
</div>

<style lang="scss">
	.actions {
		--act-h: calc(var(--u) * 74);
		align-self: stretch;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: calc(var(--u) * 14);
	}
	/* a phone held sideways and the popouts: the height the column has room for */
	:global(.rail.touch) .actions {
		--act-h: calc(var(--u) * 72);
	}
	/* upright: over the side buttons, as wide as the deck, with DROP's top rising between them (ANTE over Menu and
	   Risk, 100 BALLS over Turbo and Autoplay), and bigger there (Evtim, 2026-12-09: they were "a bit small") */
	:global([data-mode='stack']) .actions {
		--act-h: calc(var(--u) * 118);
		width: 100%;
		gap: calc(var(--u) * 196);
	}

	/* each button's colours: c1 = its light, c2 = its depth, edge = the rim when on, ink = the small line when off */
	.ante {
		--c1: #c25be6;
		--c2: #5e1287;
		--edge: #ffc53d;
		--ink: #e0a4ff;
		--glow: rgba(194, 91, 230, 0.55);
	}
	.hundred {
		--c1: #8fd8ff;
		--c2: #1f5fb8;
		--edge: #f2fbff;
		--ink: #a9e1ff;
		--glow: rgba(120, 200, 255, 0.55);
	}

	/* inside the bar's overlay, which takes no presses of its own (its pointer-events are off): a button's own reset */
	.act {
		appearance: none;
		border: 0;
		margin: 0;
		cursor: pointer;
		pointer-events: auto;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
		position: relative;
		overflow: hidden;
		isolation: isolate;
		height: var(--act-h);
		min-width: 0;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: calc(var(--act-h) * 0.12);
		padding: 0 calc(var(--act-h) * 0.14) 0 calc(var(--act-h) * 0.1);
		border-radius: var(--btn-radius);
		background:
			linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0) 55%),
			linear-gradient(160deg, color-mix(in srgb, var(--c2) 42%, #12141b), #11131a 75%);
		box-shadow:
			inset 0 0 0 calc(var(--u) * 2.5) color-mix(in srgb, var(--c1) 38%, transparent),
			inset 0 calc(var(--u) * -4) 0 rgba(0, 0, 0, 0.28),
			0 calc(var(--u) * 4) calc(var(--u) * 10) rgba(0, 0, 0, 0.35);
		color: #fff;
		font-family: var(--gui-font);
		text-align: left;
		transition:
			box-shadow 180ms ease,
			transform 120ms ease,
			filter 120ms ease,
			opacity 160ms ease;

		@media (hover: hover) {
			&:hover:not(:disabled) {
				filter: brightness(1.12);
			}
		}
		&:active:not(:disabled) {
			transform: scale(0.95);
		}
		&:disabled {
			opacity: 0.45;
		}
		&.on:disabled {
			opacity: 0.8;
		}
	}

	/* ON: the button lit in its own colour, a rim, a glow round it, and a light sweeping across it now and then */
	.act.on {
		background:
			radial-gradient(120% 90% at 25% 15%, rgba(255, 255, 255, 0.35), rgba(255, 255, 255, 0) 55%),
			linear-gradient(160deg, var(--c1), var(--c2));
		box-shadow:
			inset 0 0 0 calc(var(--u) * 3) var(--edge),
			inset 0 calc(var(--u) * -5) 0 rgba(0, 0, 0, 0.22),
			0 0 calc(var(--u) * 22) var(--glow);
		animation: lit-pop 420ms cubic-bezier(0.3, 1.6, 0.5, 1);

		&::after {
			content: '';
			position: absolute;
			inset: 0;
			z-index: -1;
			background: linear-gradient(105deg, transparent 35%, rgba(255, 255, 255, 0.45) 50%, transparent 65%);
			transform: translateX(-120%);
			animation: sweep 3.2s ease-in-out 0.4s infinite;
		}
		.sub {
			color: rgba(255, 255, 255, 0.92);
		}
		.name {
			text-shadow: 0 calc(var(--u) * 2) calc(var(--u) * 4) rgba(0, 0, 0, 0.35);
		}
	}

	.icon {
		position: relative;
		flex: 0 0 auto;
		width: calc(var(--act-h) * 0.6);
		height: calc(var(--act-h) * 0.6);
		display: grid;
		place-items: center;

		img {
			width: 100%;
			height: 100%;
			object-fit: contain;
			filter: drop-shadow(0 calc(var(--u) * 3) calc(var(--u) * 3) rgba(0, 0, 0, 0.45));
		}
	}
	.ante.on .icon img {
		animation: pin-pulse 1.4s ease-in-out infinite;
		filter: drop-shadow(0 0 calc(var(--u) * 8) rgba(255, 210, 90, 0.9));
	}

	/* three snowballs in a stack */
	.balls {
		width: calc(var(--act-h) * 0.66);

		img {
			position: absolute;
			width: 56%;
			height: 56%;
		}
		.b1 {
			left: 0;
			bottom: 2%;
		}
		.b2 {
			right: 0;
			bottom: 2%;
		}
		.b3 {
			left: 22%;
			top: 2%;
		}
	}
	.hundred.on .balls img {
		filter: drop-shadow(0 0 calc(var(--u) * 6) rgba(210, 240, 255, 0.95));
		animation: bob 0.9s ease-in-out infinite;
	}
	.hundred.on .balls .b2 {
		animation-delay: -0.3s;
	}
	.hundred.on .balls .b3 {
		animation-delay: -0.6s;
	}

	.text {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: calc(var(--act-h) * 0.08);
		min-width: 0;
		container-type: inline-size;
	}
	/* the name and the small text shrink to the room they have (a long word in another language, a big amount) */
	.name {
		font-size: min(calc(var(--act-h) * 0.27), calc(100cqw / (var(--len, 6) * var(--cw, 0.66))));
		font-weight: 900;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		line-height: 1;
		white-space: nowrap;
	}
	/* the tag after a name ("PINS ×5"): on the same line, in capitals, in the button's light colour (Evtim, 2026-12-09:
	   "can be all caps and be a bit bigger, now its barely visible"; it was 0.62 of the name's size, in lower case) */
	.name em {
		margin-inline-start: 0.4em;
		font-style: normal;
		font-size: 0.78em;
		font-weight: 900;
		letter-spacing: 0.03em;
		text-transform: uppercase;
		color: var(--ink);
	}
	.on .name em {
		color: rgba(255, 255, 255, 0.92);
	}
	.line {
		display: flex;
		align-items: center;
		gap: calc(var(--act-h) * 0.1);
		min-width: 0;
	}
	.sub {
		font-size: min(calc(var(--act-h) * 0.2), calc((100cqw - var(--act-h) * 0.62) / (var(--len, 7) * (var(--cw, 0.66) - 0.06))));
		font-weight: 700;
		color: var(--ink);
		line-height: 1;
		white-space: nowrap;
	}

	/* the toggle: a track with a knob; ON = the track in the button's rim colour, the knob at the right */
	.toggle {
		position: relative;
		flex: none;
		width: calc(var(--act-h) * 0.5);
		height: calc(var(--act-h) * 0.27);
		border-radius: 99px;
		background: rgba(255, 255, 255, 0.2);
		box-shadow: inset 0 0 0 calc(var(--u) * 1.5) rgba(255, 255, 255, 0.25);
		transition: background-color 160ms ease;

		i {
			position: absolute;
			top: 50%;
			left: 7%;
			height: 76%;
			aspect-ratio: 1;
			transform: translateY(-50%);
			border-radius: 50%;
			background: #fff;
			box-shadow: 0 calc(var(--u) * 1.5) calc(var(--u) * 3) rgba(0, 0, 0, 0.45);
			transition: left 160ms cubic-bezier(0.3, 1.4, 0.5, 1);
		}
	}
	/* upright: the buttons are wide there, so the toggle goes to the button's RIGHT END, larger, and the name and the
	   price fill the middle (Evtim, 2026-12-09: "a lot of empty space in the right side of the ante and 100balls
	   buttons"; in the bar's narrow column the toggle stays under the name) */
	:global([data-mode='stack']) .act {
		padding-right: calc(var(--act-h) * 0.9);
		gap: calc(var(--act-h) * 0.14);
	}
	:global([data-mode='stack']) .icon {
		width: calc(var(--act-h) * 0.68);
		height: calc(var(--act-h) * 0.68);
	}
	:global([data-mode='stack']) .balls {
		width: calc(var(--act-h) * 0.76);
	}
	:global([data-mode='stack']) .toggle {
		position: absolute;
		right: calc(var(--act-h) * 0.17);
		top: 50%;
		transform: translateY(-50%);
		width: calc(var(--act-h) * 0.6);
		height: calc(var(--act-h) * 0.33);
	}
	/* the name and, under it, the cost, both centred in the room between the picture and the toggle ("cost of ante and
	   cost of balls can be centered") */
	:global([data-mode='stack']) .text {
		align-items: center;
		text-align: center;
	}
	:global([data-mode='stack']) .line {
		justify-content: center;
	}
	:global([data-mode='stack']) .name {
		font-size: min(calc(var(--act-h) * 0.3), calc(100cqw / (var(--len, 6) * var(--cw, 0.66))));
	}
	:global([data-mode='stack']) .sub {
		font-size: min(calc(var(--act-h) * 0.24), calc(100cqw / (var(--len, 7) * (var(--cw, 0.66) - 0.06))));
	}

	.on .toggle {
		background: rgba(12, 10, 24, 0.55);
		box-shadow:
			inset 0 0 0 calc(var(--u) * 1.5) var(--edge),
			0 0 calc(var(--u) * 10) var(--glow);

		i {
			left: 52%;
			background: var(--edge);
		}
	}

	@keyframes lit-pop {
		0% {
			transform: scale(0.94);
		}
		60% {
			transform: scale(1.05);
		}
		100% {
			transform: scale(1);
		}
	}
	@keyframes sweep {
		0%,
		55% {
			transform: translateX(-120%);
		}
		85%,
		100% {
			transform: translateX(120%);
		}
	}
	@keyframes pin-pulse {
		0%,
		100% {
			transform: scale(1) rotate(0deg);
		}
		50% {
			transform: scale(1.1) rotate(-6deg);
		}
	}
	@keyframes bob {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-9%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.act.on,
		.act.on::after,
		.act.on .icon img {
			animation: none;
		}
	}
</style>
