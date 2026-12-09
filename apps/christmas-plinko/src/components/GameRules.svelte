<script lang="ts">
	/**
	 * THE GAME RULES, written from the math spec (iCloud `christmas plinko/Christmas Plinko — Game Spec.docx`, its
	 * "Game rules (player-facing)" draft) and from what the game does, ENGLISH ONLY until Evtim approves the wording
	 * (i18n/english.ts; the translations follow). Under the win table in the generic UI's info page: the two switches
	 * as feature cards in their buttons' colours, every mode with its cost, RTP and max win (config), the general
	 * rules, a guide that shows and names EVERY control of the bar (Engine [235]) and the general disclaimer ([185]).
	 * No statistics (odds, how often): only RTP, max win and cost. A designed page, not a text file (Evtim,
	 * 2026-12-09: "no efford at all, nothing centered, no emotion"); the look is shared with PayTable (infoStyles.scss).
	 */
	import { GenericIcon } from 'components-ui-html';

	import assets from '../game/assets';
	import { i18nDerived } from '../i18n/i18nDerived';
	import { tx } from '../i18n/translate';
	import { formatPercent, formatTimes } from '../i18n/format';
	import config, { ANTE_PIN_FACTOR } from '../game/config';
	import { GAME_VERSION, RISK_TONES, SLOT_FILLS } from '../game/constants';
	import { modeName, RISK_NAMES } from '../game/modeNames';
	import { RISK_MODES, modeKey } from '../game/stateGame.svelte';
	import type { RgsMode } from '../game/rulesData';

	type Props = { embedded?: boolean };
	const props: Props = $props();
	void props;

	// the 12 modes, by risk
	const groups = RISK_MODES.map((risk) => ({
		risk,
		name: RISK_NAMES[risk](),
		tone: RISK_TONES[risk],
		modes: [
			[false, false],
			[true, false],
			[false, true],
			[true, true],
		].map(([ante, hundred]) => {
			const key = modeKey(risk, ante, hundred).toLowerCase() as RgsMode;
			return {
				key,
				name: modeName(key) ?? key,
				cost: formatTimes(config.betModes[key].cost),
				rtp: formatPercent(config.betModes[key].rtp, 2),
				maxWin: formatTimes(config.betModes[key].max_win),
			};
		}),
	}));
	const anteCost = formatTimes(config.betModes.base_ante.cost);
	const hundredCost = formatTimes(config.betModes.base_100.cost);
	const bothCost = formatTimes(config.betModes.base_ante_100.cost);
	const PINS = [
		{ src: assets.pkPinX2.src, blank: assets.pkPinX2Blank.src, times: 2 },
		{ src: assets.pkPinX3.src, blank: assets.pkPinX3Blank.src, times: 3 },
		{ src: assets.pkPinX5.src, blank: assets.pkPinX5Blank.src, times: 5 },
	];
	const rtp = formatPercent(config.rtp, 2);
	const ante = $derived(i18nDerived.ante());
	const hundred = $derived(i18nDerived.hundredBalls());
	const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;
	const chipTones = SLOT_FILLS.map(([, fill]) => hex(fill));

	type Icon = { kind: 'drop' | 'risk' | 'ante' | 'hundred' | 'steps' | 'readouts' | 'history' } | { kind: 'gi'; name: 'auto' | 'turbo' | 'menu' | 'soundOn' | 'music' | 'info' };
	const controls = $derived<{ icon: Icon; name: string; text: string }[]>([
		{
			icon: { kind: 'drop' },
			name: tx('Drop'),
			text: tx('The round button with the snowball, or the Space bar: drop a ball at the current bet, or 100 balls while __0__ is on. With a switch on it has a red rim and shows what the drop costs.', [hundred], 'The round button with the snowball, or the Space bar: drop a ball at the current play amount, or 100 balls while __0__ is on. With a switch on it has a red rim and shows the value the drop is played for.'),
		},
		{ icon: { kind: 'risk' }, name: i18nDerived.risk(), text: tx('Base, High or Extreme. The prizes in the presents and the multiplier pins change with it.') },
		{ icon: { kind: 'ante' }, name: ante, text: tx('Switch it on or off. The button lights up while it is on.') },
		{ icon: { kind: 'hundred' }, name: hundred, text: tx('Switch it on or off. Confirming it drops the first 100 balls.') },
		{ icon: { kind: 'steps' }, name: '− / +', text: tx('Lower or raise the bet.', [], 'Lower or raise the play amount.') },
		{
			icon: { kind: 'gi', name: 'auto' },
			name: tx('Autoplay'),
			text: tx('Choose a number of drops and start. While it runs, Drop shows a stop square: press it to stop.'),
		},
		{
			icon: { kind: 'gi', name: 'turbo' },
			name: tx('Turbo'),
			text: tx('The balls fall faster. Pressing Drop quickly several times in a row also speeds them up while you keep pressing.'),
		},
		{ icon: { kind: 'gi', name: 'menu' }, name: tx('Menu'), text: tx('Opens Sound and Info.') },
		{ icon: { kind: 'gi', name: 'soundOn' }, name: tx('Sound'), text: tx('All game sounds on or off.') },
		{ icon: { kind: 'gi', name: 'info' }, name: tx('Info'), text: tx('Opens this page: the win table and the game rules.') },
		{
			icon: { kind: 'readouts' },
			name: tx('Balance · Win · Bet', [], 'Balance · Win · Play'),
			text: tx('Your balance, the win of the last round that landed, and what one drop costs with the switches that are on.', [], 'Your balance, the win of the last round that landed, and the value one drop is played for with the switches that are on.'),
		},
		{
			icon: { kind: 'history' },
			name: i18nDerived.history(),
			text: tx('The last balls that landed and what each won, the newest first. A ball that collected multiplier pins shows them on a badge.'),
		},
	]);
</script>

<div class="page">
	<section class="block">
		<h2 class="title">{tx('The two switches')}</h2>
		<div class="features">
			<div class="feature ante">
				<img class="mark" src={assets.pkPinX5.src} alt="" draggable="false" />
				<h3>{ante}</h3>
				<span class="chip">{tx('__0__ the bet per drop', [anteCost], '__0__ the play amount per drop')}</span>
				<div class="turns">
					{#each PINS as pin (pin.times)}
						<div class="turn">
							<img src={pin.src} alt={`×${pin.times}`} draggable="false" />
							<i>▶</i>
							<span class="made"><img src={pin.blank} alt="" draggable="false" /><b>×{pin.times * ANTE_PIN_FACTOR}</b></span>
						</div>
					{/each}
				</div>
				<p>
					{tx('While __0__ is on, every multiplier pin is __1__ times bigger and each drop costs __2__ the bet. The prizes in the presents stay the same.', [ante, ANTE_PIN_FACTOR, anteCost], 'While __0__ is on, every multiplier pin is __1__ times bigger and each drop is played for __2__ the play amount. The prizes in the presents stay the same.')}
				</p>
				<p class="dim">{tx('Switching it on asks you to confirm. It then stays on until you switch it off.')}</p>
			</div>

			<div class="feature hundred">
				<span class="mark balls">
					<img src={assets.pkSnowball.src} alt="" draggable="false" />
					<img src={assets.pkSnowball.src} alt="" draggable="false" />
					<img src={assets.pkSnowball.src} alt="" draggable="false" />
				</span>
				<h3>{hundred}</h3>
				<span class="chip">{tx('__0__ the bet per drop', [hundredCost], '__0__ the play amount per drop')}</span>
				<span class="chip soft">{tx('__0__ with __1__', [bothCost, ante])}</span>
				<p>
					{tx('While __0__ is on, each press of Drop releases 100 balls in one round. Each ball plays and wins exactly like a single ball of the chosen risk, and the round wins the sum of all 100.', [hundred])}
				</p>
				<p class="dim">
					{tx('Switching it on asks you to confirm, and the first 100 balls are dropped as you confirm. It then stays on until you switch it off. The next 100 can be dropped when the last ones have landed.')}
				</p>
			</div>
		</div>
	</section>

	<section class="block">
		<h2 class="title">{i18nDerived.rulesGameModes()}</h2>
		<p class="lead">
			{tx('The risk and the two switches make 12 game modes. What one drop costs and the highest win one drop can bring are multiples of the bet.', [], 'The risk and the two switches make 12 game modes. The value one drop is played for and the highest win one drop can bring are multiples of the play amount.')}
		</p>
		<div class="card modes">
			<table>
				<thead>
					<tr>
						<th>{i18nDerived.colMode()}</th>
						<th>{i18nDerived.colCost()}</th>
						<th>{i18nDerived.colRtp()}</th>
						<th>{i18nDerived.colMaxWin()}</th>
					</tr>
				</thead>
				{#each groups as group (group.risk)}
					<tbody style={`--tone: ${group.tone.tone}`}>
						{#each group.modes as mode (mode.key)}
							<tr>
								<td><i class="dot"></i>{mode.name}</td>
								<td>{mode.cost}</td>
								<td>{mode.rtp}</td>
								<td class="win">{mode.maxWin}</td>
							</tr>
						{/each}
					</tbody>
				{/each}
			</table>
		</div>
	</section>

	<section class="block">
		<h2 class="title">{i18nDerived.rulesGeneral()}</h2>
		<ul class="card checks">
			<li><GenericIcon name="check" size="1.1rem" /><span>{tx('The theoretical return to player (RTP) is __0__ in every mode.', [rtp])}</span></li>
			<li>
				<GenericIcon name="check" size="1.1rem" />
				<span>
					{tx('The result of a drop is decided by the game server at the moment the drop is made. The path the ball takes shows that result and cannot be changed afterwards.')}
				</span>
			</li>
			<li>
				<GenericIcon name="check" size="1.1rem" />
				<span>
					{tx('All prizes are multiples of the bet. With a switch on, the prizes are still counted from the bet, not from what the drop costs.', [], 'All prizes are multiples of the play amount. With a switch on, the prizes are still counted from the play amount, not from the value the drop is played for.')}
				</span>
			</li>
			<li>
				<GenericIcon name="check" size="1.1rem" />
				<span>{tx('Every drop is a round of its own. You can drop the next ball while others are still falling; each win is added to the balance when its ball lands.')}</span>
			</li>
			<li><GenericIcon name="check" size="1.1rem" /><span>{tx('The risk and the switches can be changed when no ball is falling.')}</span></li>
			<li>
				<GenericIcon name="check" size="1.1rem" />
				<span>{tx('A ball that keeps to the outer side of the tree, where the highest prizes are, glows and leaves a trail. The trail shows where the ball is, not where it will land.')}</span>
			</li>
		</ul>
	</section>

	<section class="block">
		<h2 class="title">{i18nDerived.rulesUiGuide()}</h2>
		<div class="controls">
			{#each controls as control (control.name)}
				<div class="control">
					<span class="icon" data-kind={control.icon.kind}>
						{#if control.icon.kind === 'gi'}
							<GenericIcon name={control.icon.name} size="1.5rem" />
						{:else if control.icon.kind === 'drop'}
							<img src={assets.pkSnowball.src} alt="" draggable="false" />
						{:else if control.icon.kind === 'risk'}
							{#each RISK_MODES as risk (risk)}<i style={`background: ${RISK_TONES[risk].tone}`}></i>{/each}
						{:else if control.icon.kind === 'ante'}
							<img src={assets.pkPinX5.src} alt="" draggable="false" />
						{:else if control.icon.kind === 'hundred'}
							<img src={assets.pkSnowball.src} alt="" draggable="false" /><img src={assets.pkSnowball.src} alt="" draggable="false" />
						{:else if control.icon.kind === 'steps'}
							<GenericIcon name="minus" size="1rem" /><GenericIcon name="plus" size="1rem" />
						{:else if control.icon.kind === 'readouts'}
							<!-- a small readout, no currency sign: the game runs in every currency (Evtim, 2026-12-09: "I dont like
							     that we have a doller sign here") -->
							<em></em><b>0.00</b>
						{:else}
							{#each chipTones.slice(0, 3) as tone (tone)}<i style={`background: ${tone}`}></i>{/each}
						{/if}
					</span>
					<div class="what">
						<strong>{control.name}</strong>
						<span>{control.text}</span>
					</div>
				</div>
			{/each}
		</div>
	</section>

	<section class="disclaimer">
		<h2 class="title small">{i18nDerived.rulesDisclaimer()}</h2>
		<p>{i18nDerived.rulesDisclaimerText()}</p>
		<p class="copyright">TM and &copy; 2026 Engine. · v{GAME_VERSION}</p>
	</section>
</div>

<style lang="scss">
	@use './infoStyles.scss';

	.page {
		line-height: 1.45;
	}
	p {
		margin: 0;
	}
	h3 {
		margin: 0;
		font-size: 1.35rem;
		font-weight: 900;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	/* ---- the two switches, in their buttons' colours */
	.features {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.9rem;
	}
	.feature {
		position: relative;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.55rem;
		padding: 1.2rem 1.1rem 1.3rem;
		border-radius: 1.1rem;
		text-align: center;
		color: #fff;

		&.ante {
			background:
				radial-gradient(90% 60% at 50% 0%, rgba(255, 255, 255, 0.28), transparent 60%),
				linear-gradient(165deg, #b04ad6, #4f0f73);
			box-shadow:
				inset 0 0 0 2px #ffc53d,
				0 0 1.6rem rgba(194, 91, 230, 0.3);
		}
		&.hundred {
			background:
				radial-gradient(90% 60% at 50% 0%, rgba(255, 255, 255, 0.35), transparent 60%),
				linear-gradient(165deg, #6fc3f5, #184f9e);
			box-shadow:
				inset 0 0 0 2px #f2fbff,
				0 0 1.6rem rgba(120, 200, 255, 0.3);
		}
		p {
			max-width: 26rem;
			font-size: 0.92rem;
		}
		.dim {
			font-size: 0.82rem;
			color: rgba(255, 255, 255, 0.8);
		}
	}
	.mark {
		width: 4.4rem;
		height: 4.4rem;
		object-fit: contain;
		filter: drop-shadow(0 0 0.8rem rgba(255, 215, 110, 0.8));
		animation: pulse 2.2s ease-in-out infinite;

		&.balls {
			position: relative;
			display: block;
			filter: drop-shadow(0 0 0.7rem rgba(220, 244, 255, 0.9));

			img {
				position: absolute;
				width: 56%;
			}
			img:nth-child(1) {
				left: 0;
				bottom: 2%;
			}
			img:nth-child(2) {
				right: 0;
				bottom: 2%;
			}
			img:nth-child(3) {
				left: 22%;
				top: 2%;
			}
		}
	}
	.chip {
		display: inline-flex;
		padding: 0.3rem 0.9rem;
		border-radius: 99px;
		background: rgba(10, 8, 20, 0.45);
		font-size: 0.8rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;

		&.soft {
			margin-top: -0.25rem;
			background: rgba(10, 8, 20, 0.25);
		}
	}
	.turns {
		display: flex;
		justify-content: center;
		gap: 1rem;
		margin: 0.2rem 0;
	}
	.turn {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.1rem;

		> img {
			width: 2.2rem;
			height: 2.2rem;
			object-fit: contain;
		}
		i {
			font-style: normal;
			font-size: 0.7rem;
			transform: rotate(90deg);
			color: rgba(255, 255, 255, 0.7);
		}
	}
	.made {
		position: relative;
		display: grid;
		place-items: center;
		width: 3.6rem;
		height: 3.6rem;

		img {
			position: absolute;
			inset: 0;
			width: 100%;
			height: 100%;
			object-fit: contain;
			filter: drop-shadow(0 0 0.5rem rgba(255, 215, 110, 0.7));
		}
		b {
			position: relative;
			font-size: 1.1rem;
			font-weight: 900;
			color: #fff6e2;
			text-shadow:
				0 0 0.15em #3a0a0a,
				0 0.06em 0.1em #3a0a0a;
		}
	}

	/* ---- game modes */
	.modes {
		padding: 0.5rem 0.6rem 0.7rem;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}
	th {
		padding: 0.55rem 0.4rem;
		font-size: 0.68rem;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.55);
		text-align: center;
	}
	td {
		padding: 0.5rem 0.4rem;
		text-align: center;
		border-top: 1px solid rgba(255, 255, 255, 0.07);
	}
	th:first-child,
	td:first-child {
		text-align: start;
		padding-inline-start: 0.7rem;
		font-weight: 700;
	}
	/* each risk's four rows carry its colour down their left edge */
	tbody tr td:first-child {
		box-shadow: inset 3px 0 0 var(--tone);
	}
	tbody tr:first-child td {
		border-top: 1px solid rgba(255, 255, 255, 0.22);
	}
	.dot {
		display: inline-block;
		width: 0.55rem;
		height: 0.55rem;
		margin-inline-end: 0.5rem;
		border-radius: 50%;
		background: var(--tone);
	}
	.win {
		font-weight: 800;
		color: #ffd766;
	}

	/* ---- general rules */
	.checks {
		list-style: none;
		margin: 0 auto;
		max-width: 46rem;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		text-align: start;

		li {
			display: flex;
			align-items: flex-start;
			gap: 0.6rem;
			color: rgba(255, 255, 255, 0.88);
		}
		:global(.gi) {
			margin-top: 0.15rem;
			color: #ffd766;
		}
	}

	/* ---- the controls */
	.controls {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.6rem;
	}
	.control {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		padding: 0.7rem 0.8rem;
		border-radius: 0.9rem;
		background: rgba(255, 255, 255, 0.05);
		box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
	}
	.icon {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.15rem;
		width: 3rem;
		height: 3rem;
		border-radius: 0.8rem;
		background: #1c1f27;
		box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
		color: #fff;

		img {
			width: 62%;
			height: 62%;
			object-fit: contain;
		}
		i {
			width: 0.6rem;
			height: 0.6rem;
			border-radius: 50%;
		}
		b {
			font-size: 0.95rem;
			font-weight: 900;
			line-height: 1;
			color: #ffd766;
		}
		/* the readout: a caption line over its figure */
		&[data-kind='readouts'] {
			flex-direction: column;
			gap: 0.28rem;

			em {
				width: 1.3rem;
				height: 0.2rem;
				border-radius: 0.1rem;
				background: rgba(255, 255, 255, 0.45);
			}
		}
		&[data-kind='drop'] {
			border-radius: 50%;
			box-shadow: inset 0 0 0 0.2rem #ffc83d;
		}
		&[data-kind='hundred'] img {
			width: 40%;
			height: 40%;
			margin: 0 -0.2rem;
		}
		&[data-kind='history'] i {
			width: 0.7rem;
			height: 0.5rem;
			border-radius: 0.15rem;
		}
	}
	.what {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		min-width: 0;
		text-align: start;

		strong {
			font-size: 0.92rem;
			font-weight: 800;
			letter-spacing: 0.06em;
			text-transform: uppercase;
		}
		span {
			font-size: 0.85rem;
			color: rgba(255, 255, 255, 0.74);
		}
	}

	/* ---- disclaimer */
	.disclaimer {
		max-width: 46rem;
		margin: 0 auto;
		text-align: center;

		.small {
			font-size: 0.85rem;
			color: rgba(255, 255, 255, 0.6);
		}
		p {
			font-size: 0.82rem;
			color: rgba(255, 255, 255, 0.6);
		}
		.copyright {
			margin-top: 0.6rem;
			font-size: 0.75rem;
			opacity: 0.8;
		}
	}

	@keyframes pulse {
		0%,
		100% {
			transform: scale(1);
		}
		50% {
			transform: scale(1.08);
		}
	}

	@media (max-width: 640px) {
		.features,
		.controls {
			grid-template-columns: 1fr;
		}
		th,
		td {
			padding-inline: 0.2rem;
			font-size: 0.82rem;
		}
		th {
			font-size: 0.6rem;
			letter-spacing: 0.06em;
		}
		.dot {
			display: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.mark {
			animation: none;
		}
	}
</style>
