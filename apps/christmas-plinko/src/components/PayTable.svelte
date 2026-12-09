<script lang="ts">
	/**
	 * THE TOP OF THE INFO PAGE: the hero (logo, what the game is, its key figures), how to play in three steps, the WIN
	 * TABLE (config.tables: per risk the presents from the outer edge to the middle, drawn with the board's own
	 * presents, the amount at the current bet under each) and the multiplier pins. English only until approved
	 * (i18n/english.ts). Laid out as a designed page (Evtim, 2026-12-09: the first version was plain text, "no efford
	 * at all, nothing centered, no emotion"); the look is shared with GameRules through infoStyles.scss.
	 * Figures come from config; nothing here is a statistic.
	 */
	import { stateBet } from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import assets from '../game/assets';
	import config from '../game/config';
	import { RISK_TONES, SLOT_FILLS } from '../game/constants';
	import { RISK_NAMES } from '../game/modeNames';
	import { RISK_MODES } from '../game/stateGame.svelte';
	import { tx } from '../i18n/translate';
	import { formatPercent, formatTimes } from '../i18n/format';
	import { i18nDerived } from '../i18n/i18nDerived';

	type Props = { embedded?: boolean };
	const props: Props = $props();
	void props;

	// the present of each value tier (SLOT_FILLS order: red, orange, yellow, cream) and its number's colour
	const GIFTS = [assets.pkGiftRed.src, assets.pkGiftOrange.src, assets.pkGiftYellow.src, assets.pkGiftCream.src];
	const tier = (value: number) => Math.max(0, SLOT_FILLS.findIndex(([min]) => value >= min));
	const risks = $derived(
		RISK_MODES.map((risk) => {
			const table = config.tables[risk];
			const half = table.slice(0, Math.ceil(table.length / 2));
			return {
				risk,
				name: RISK_NAMES[risk](),
				tone: RISK_TONES[risk],
				prizes: half.map((value, place) => ({
					place,
					gift: GIFTS[tier(value)],
					dark: tier(value) >= 2,
					times: formatTimes(value),
					amount: numberToCurrencyString(stateBet.betAmount * value),
				})),
			};
		}),
	);
	const ante = $derived(i18nDerived.ante());
	const hundred = $derived(i18nDerived.hundredBalls());
	// the hero's max win = the logo's: the top prize of ONE ball, 20,000x (Evtim, 2026-12-09: "change this to 20000x"; it
	// showed the modes table's highest figure, 80,795.4x of a 100-ball round with Ante, which the table still lists)
	const topWin = formatTimes(Math.max(...Object.values(config.tables).flat()));
	const rtp = formatPercent(config.rtp, 2);
	const rows = config.rows;
	const presents = config.rows + 1;
</script>

<div class="page">
	<section class="hero block">
		<img class="logo" src={assets.pkLogo.src} alt="Christmas Plinko" draggable="false" />
		<p class="lead">
			{tx('Snowballs, a Christmas tree full of lights and __0__ presents under it. Pick your risk, drop a ball and see which present it lands in.', [presents])}
		</p>
		<div class="stats">
			<div class="stat"><strong>{rtp}</strong><span>{i18nDerived.colRtp()}</span></div>
			<div class="stat gold"><strong>{topWin}</strong><span>{i18nDerived.colMaxWin()}</span></div>
			<div class="stat"><strong>{rows}</strong><span>{tx('Rows of pins')}</span></div>
			<div class="stat"><strong>{presents}</strong><span>{tx('Presents')}</span></div>
		</div>
	</section>

	<section class="block">
		<h2 class="title">{tx('How to play')}</h2>
		<div class="steps">
			<div class="card step">
				<span class="num">1</span>
				<div class="pic risks">
					{#each RISK_MODES as risk (risk)}
						<span class="pill" style={`--tone: ${RISK_TONES[risk].tone}; --ink: ${RISK_TONES[risk].ink}`}>{RISK_NAMES[risk]()}</span>
					{/each}
				</div>
				<h3>{tx('Choose a risk')}</h3>
				<p>{tx('Base, High or Extreme. Each has its own prizes in the presents and its own multiplier pins on the tree.')}</p>
			</div>
			<div class="card step">
				<span class="num">2</span>
				<div class="pic"><span class="drop"><img src={assets.pkSnowball.src} alt="" draggable="false" /></span></div>
				<h3>{tx('Press Drop')}</h3>
				<p>
					{tx('A snowball comes out of the snow globe and bounces left or right off each of the __0__ rows of pins. You can drop the next ball before this one lands.', [rows])}
				</p>
			</div>
			<div class="card step">
				<span class="num">3</span>
				<div class="pic"><span class="gift big"><img src={GIFTS[0]} alt="" draggable="false" /><strong>{formatTimes(200)}</strong></span></div>
				<h3>{tx('Win the present')}</h3>
				<p>
					{tx('The ball wins the prize of the present it lands in, multiplied by the bet. The win is added to the balance when the ball lands.', [], 'The ball wins the prize of the present it lands in, multiplied by the play amount. The win is added to the balance when the ball lands.')}
				</p>
			</div>
		</div>
	</section>

	<section class="block">
		<h2 class="title">{i18nDerived.ptTitle()}</h2>
		<p class="lead">
			{tx('The presents are the same on both sides of the tree: each row shows them from the outer edge to the middle. The amounts are for the current bet.', [], 'The presents are the same on both sides of the tree: each row shows them from the outer edge to the middle. The amounts are for the current play amount.')}
		</p>
		<div class="tables">
			{#each risks as row (row.risk)}
				<div class="card risk">
					<span class="pill" style={`--tone: ${row.tone.tone}; --ink: ${row.tone.ink}`}>{row.name}</span>
					<div class="prizes">
						{#each row.prizes as prize (prize.place)}
							<div class="prize">
								<span class="gift" class:dark={prize.dark} style={`--len: ${prize.times.length}`}>
									<img src={prize.gift} alt="" draggable="false" />
									<strong>{prize.times}</strong>
								</span>
								<span class="amount" style={`--len: ${prize.amount.length}`}>{prize.amount}</span>
							</div>
						{/each}
					</div>
					<div class="ends"><span>{tx('Edge')}</span><span>{tx('Middle')}</span></div>
				</div>
			{/each}
		</div>
	</section>

	<section class="block">
		<h2 class="title">{tx('Multiplier pins')}</h2>
		<div class="card pins">
			<div class="sum">
				<img src={assets.pkPinX2.src} alt="×2" draggable="false" />
				<i>×</i>
				<img src={assets.pkPinX5.src} alt="×5" draggable="false" />
				<i>=</i>
				<b>×10</b>
			</div>
			<p>
				{tx('The coloured pins marked ×2, ×3 and ×5 are multiplier pins, fixed on the tree for each risk. A ball that touches one multiplies the prize of its present by that pin, and two pins multiply each other.')}
			</p>
			<p class="dim">
				{tx('The ball carries what it has collected on a badge. No multiplier pin stands on the two outermost paths, so the two corner prizes are never multiplied. __0__ makes every pin 5 times bigger; __1__ drops 100 balls in one round: both are explained below.', [ante, hundred])}
			</p>
		</div>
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
		margin: 0 0 0.3rem;
		font-size: 0.98rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	/* ---- hero */
	.hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0.6rem 0 0.2rem;
		background: radial-gradient(60% 55% at 50% 32%, rgba(255, 200, 61, 0.16), transparent 70%);
	}
	.logo {
		width: min(15rem, 62%);
		height: auto;
		margin-bottom: 0.7rem;
		filter: drop-shadow(0 0.5rem 1.2rem rgba(255, 170, 40, 0.35));
		animation: float 4.5s ease-in-out infinite;
	}
	.stats {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
	}
	.stat {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 6.2rem;
		padding: 0.55rem 0.9rem;
		border-radius: 0.8rem;
		background: rgba(255, 255, 255, 0.07);
		box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.1);

		strong {
			font-size: 1.25rem;
			font-weight: 900;
		}
		span {
			font-size: 0.66rem;
			font-weight: 700;
			letter-spacing: 0.12em;
			text-transform: uppercase;
			color: rgba(255, 255, 255, 0.6);
		}
		&.gold {
			background: linear-gradient(160deg, #ffd766, #f29a17);
			color: #2a1602;
			box-shadow: 0 0 1.2rem rgba(255, 190, 60, 0.35);

			span {
				color: rgba(42, 22, 2, 0.75);
			}
		}
	}

	/* ---- how to play */
	.steps {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.8rem;
	}
	.step {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;

		p {
			font-size: 0.9rem;
			color: rgba(255, 255, 255, 0.82);
		}
	}
	.num {
		position: absolute;
		top: -0.6rem;
		left: 50%;
		transform: translateX(-50%);
		display: grid;
		place-items: center;
		width: 1.7rem;
		height: 1.7rem;
		border-radius: 50%;
		background: #ffc83d;
		color: #1a1205;
		font-weight: 900;
		box-shadow: 0 0.2rem 0.5rem rgba(0, 0, 0, 0.4);
	}
	.pic {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 5.4rem;
		margin: 0.5rem 0 0.5rem;
	}
	.risks {
		flex-direction: column;
		gap: 0.25rem;

		.pill {
			padding: 0.14rem 0.8rem;
			font-size: 0.7rem;
		}
	}
	.drop {
		display: grid;
		place-items: center;
		width: 4.6rem;
		height: 4.6rem;
		border-radius: 50%;
		background: #15171d;
		box-shadow:
			inset 0 0 0 0.28rem #ffc83d,
			0 0 1.2rem rgba(255, 200, 61, 0.35);

		img {
			width: 54%;
			animation: bob 1.6s ease-in-out infinite;
		}
	}

	/* ---- a present with its number on its front, as on the board */
	.gift {
		position: relative;
		display: block;
		width: 100%;
		container-type: inline-size;

		img {
			display: block;
			width: 100%;
			height: auto;
		}
		strong {
			position: absolute;
			left: 0;
			right: 0;
			top: 62%;
			transform: translateY(-50%);
			text-align: center;
			font-size: min(1rem, calc(88cqw / (var(--len, 4) * 0.62)));
			font-weight: 900;
			white-space: nowrap;
			color: #fff;
			text-shadow:
				0 0 0.2em rgba(74, 18, 6, 0.9),
				0 0.08em 0.1em rgba(74, 18, 6, 0.9);
		}
		&.dark strong {
			color: #5a2a06;
			text-shadow: none;
		}
		&.big {
			width: 4.6rem;
			--len: 4;
		}
	}

	/* ---- win table */
	.tables {
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
	}
	.risk {
		padding-top: 0.9rem;
	}
	.prizes {
		display: grid;
		grid-template-columns: repeat(9, minmax(0, 1fr));
		gap: 0.45rem;
		margin-top: 0.8rem;
	}
	.prize {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.2rem;
		min-width: 0;
		container-type: inline-size;
	}
	.amount {
		font-size: min(0.78rem, calc(96cqw / (var(--len, 5) * 0.6)));
		font-weight: 700;
		white-space: nowrap;
		color: rgba(255, 255, 255, 0.8);
	}
	.ends {
		display: flex;
		justify-content: space-between;
		margin-top: 0.5rem;
		font-size: 0.66rem;
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.45);
	}

	/* ---- multiplier pins */
	.pins {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.7rem;

		p {
			max-width: 40rem;
		}
		.dim {
			font-size: 0.88rem;
			color: rgba(255, 255, 255, 0.66);
		}
	}
	.sum {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.7rem;

		img {
			width: 4rem;
			height: 4rem;
			object-fit: contain;
			filter: drop-shadow(0 0.25rem 0.5rem rgba(0, 0, 0, 0.5));
		}
		img:first-child {
			animation: pulse 2.4s ease-in-out infinite;
		}
		img:nth-of-type(2) {
			animation: pulse 2.4s ease-in-out 0.4s infinite;
		}
		i {
			font-style: normal;
			font-size: 1.5rem;
			font-weight: 900;
			color: rgba(255, 255, 255, 0.6);
		}
		b {
			display: grid;
			place-items: center;
			min-width: 4.4rem;
			height: 3.2rem;
			padding: 0 0.6rem;
			border-radius: 0.8rem;
			background: linear-gradient(160deg, #ffd766, #f29a17);
			color: #2a1602;
			font-size: 1.5rem;
			font-weight: 900;
			box-shadow: 0 0 1.2rem rgba(255, 190, 60, 0.4);
			animation: pulse 2.4s ease-in-out 0.8s infinite;
		}
	}

	@keyframes float {
		0%,
		100% {
			transform: translateY(0) rotate(-1deg);
		}
		50% {
			transform: translateY(-0.35rem) rotate(1deg);
		}
	}
	@keyframes bob {
		0%,
		100% {
			transform: translateY(-8%);
		}
		50% {
			transform: translateY(10%);
		}
	}
	@keyframes pulse {
		0%,
		70%,
		100% {
			transform: scale(1);
		}
		35% {
			transform: scale(1.12);
		}
	}

	/* a phone: one step a row, the nine presents on two rows */
	@media (max-width: 640px) {
		.steps {
			grid-template-columns: 1fr;
			gap: 1.1rem;
		}
		.prizes {
			grid-template-columns: repeat(5, minmax(0, 1fr));
		}
		.ends {
			display: none;
		}
		.sum img {
			width: 3.2rem;
			height: 3.2rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.logo,
		.drop img,
		.sum img,
		.sum b {
			animation: none;
		}
	}
</style>
