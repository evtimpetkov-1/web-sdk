<script lang="ts">
	import { i18nDerived } from '../i18n/i18nDerived';
	import { tx } from '../i18n/translate';
	import { fill, formatNumber, formatOrList, formatPercent, formatTimes } from '../i18n/format';
	import config from '../game/config';
	import { ANTE_1_FACTOR, ANTE_2_FACTOR, FREE_SPINS } from '../game/buyOptions';
	import { modeName } from '../game/modeNames';
	import { GAME_VERSION } from '../game/constants';

	/**
	 * The game rules, the second half of the generic UI's info page (GenericInfo; the paytable comes first).
	 * Written on 2026-12-02 from the math's spec (iCloud "3 Pots Heist/3 Pot Heist - Game Rules
	 * Specification.docx"). Evtim approved the English on 2026-12-03 and the sentences became translation
	 * keys: each is written here once, through tx() (i18n/translate.ts), with its figures as __n__ placeholders
	 * and the stake.us wording beside every sentence that needs one; the 16 other languages are in
	 * i18n/messagesMap. The general UI guide and the disclaimer are the texts the earlier games were approved
	 * with. After changing a sentence here: change its key in all 17 files and run
	 * tools/i18n-check/check-3-pots-heist.mjs.
	 *
	 * What the page may show of the math: RTP, max win and cost. No probabilities, frequencies or odds tables
	 * (Evtim, 2026-10-24), so the spec's "1 in 180", "low multipliers are the most common" and the buy modes'
	 * draw percentages are left out. THE ONE EXCEPTION, at his word (2026-12-03: "pot boost and super pot boost
	 * - remove more often and much more often, first is 2x more often, second one is x10 more often"): the two
	 * boosts say how much more often Free Spins trigger, the same figures their shop cards show (buyOptions.ts). Every obtainable value of a feature is listed, never how
	 * likely it is. Every figure comes from config.ts, never typed here.
	 *
	 * The features are named as the game shows them (Evtim's lettering): +2 Rows, Moving Collect, Multiplier
	 * Reel; the spec calls them Expand, Roaming Collector and Multiplier Bar.
	 *
	 * Max win: one per mode in the Game Modes table (Stake asks for it; config.betModes[..].max_win, off the
	 * dashboard, 2026-12-08), as Dynamite Gulch's rules have it; the overview names the largest (config.topMaxWin).
	 */
	const bet = $derived(i18nDerived.betWord());

	// the modes' names as running text (modeNames.ts)
	const mode = (key: keyof typeof config.betModes) => modeName(key) ?? '';
	const spins = formatNumber(FREE_SPINS);
	const coinValues = $derived(formatOrList(config.coinValues.map(formatTimes)));
	const multiplierValues = $derived(formatOrList(config.multiplierValues.map(formatTimes)));
	const modes = $derived(
		(Object.keys(config.betModes) as (keyof typeof config.betModes)[]).map((key) => ({
			name: mode(key),
			cost: formatTimes(config.betModes[key].cost),
			rtp: formatPercent(config.betModes[key].rtp, 2),
			maxWin: formatTimes(config.betModes[key].max_win),
		})),
	);

	// which features a round has, per combination of open Pots (the spec's table)
	const YES = '✓';
	const NO = '–';
	const COMBOS: { pots: string; rows: 4 | 6; collect: boolean; reel: boolean }[] = [
		{ pots: '1', rows: 6, collect: false, reel: false },
		{ pots: '2', rows: 4, collect: true, reel: false },
		{ pots: '3', rows: 4, collect: false, reel: true },
		{ pots: '1 + 2', rows: 6, collect: true, reel: false },
		{ pots: '1 + 3', rows: 6, collect: false, reel: true },
		{ pots: '2 + 3', rows: 4, collect: true, reel: true },
		{ pots: '1 + 2 + 3', rows: 6, collect: true, reel: true },
	];
</script>

<div class="panel embedded">
	<section>
		<h2>{i18nDerived.rulesOverview()}</h2>
		<p>
			{tx(
				'3 Pot Heist is a __0__-reel, __1__-row ways slot with __2__ ways to win. Coins and a Collect can land on the reels, and three Pots can open Free Spins with their own features.',
				[config.numReels, config.numRows[0], formatNumber(config.ways.base)],
			)}
		</p>
		<ul>
			<li>{tx('The theoretical return to player (RTP) is __0__ in every mode.', [formatPercent(config.rtp, 2)])}</li>
			<li>
				{tx(
					'The maximum win is __0__ the base bet.',
					[formatTimes(config.topMaxWin)],
					'The maximum win is __0__ the base play amount.',
				)}
			</li>
			<li>{tx('The maximum win of each mode, listed under Game Modes, is the highest win that mode can award.')}</li>
		</ul>
	</section>

	<section>
		<h2>{tx('Ways Wins')}</h2>
		<p>
			{tx(
				'A paying symbol wins when it lands on 3 or more adjacent reels, starting from the leftmost reel, in any rows.',
				[],
				'A regular symbol wins when it lands on 3 or more adjacent reels, starting from the leftmost reel, in any rows.',
			)}
		</p>
		<ul>
			<li>
				{tx(
					'Ways: the number of ways is the number of that symbol on each reel, multiplied together. The win is the pay for that symbol, shown in the paytable per way, times the number of ways.',
					[],
					'Ways: the number of ways is the number of that symbol on each reel, multiplied together. The win is the value of that symbol, shown in the win table per way, times the number of ways.',
				)}
			</li>
			<li>
				{tx(
					'Each symbol pays only its longest win. Several symbols can win at the same time, and all their wins are added together.',
					[],
					'Each symbol awards only its longest win. Several symbols can win at the same time, and all their wins are added together.',
				)}
			</li>
			<li>
				{tx('All payouts are multiples of the base bet.', [], 'All win amounts are multiples of the base play amount.')}
			</li>
			<li>
				{tx(
					'Wild: lands on reels 2 to 6. It substitutes for every paying symbol at the same time and counts toward each of them. It does not pay on its own.',
					[],
					'Wild: lands on reels 2 to 6. It substitutes for every regular symbol at the same time and counts toward each of them. It has no win of its own.',
				)}
			</li>
		</ul>
	</section>

	<section>
		<h2>{tx('Coins and Collect')}</h2>
		<p>
			{tx(
				'Coins carry a value. A Collect collects the values of all Coins on the screen and pays their total.',
				[],
				'Coins carry a value. A Collect collects the values of all Coins on the screen and awards their total.',
			)}
		</p>
		<ul>
			<li>
				{tx(
					'Values: each Coin is worth __0__ the base bet.',
					[coinValues],
					'Values: each Coin is worth __0__ the base play amount.',
				)}
			</li>
			<li>
				{tx(
					'Base game: Coins land on reels 1 to 5 and at most one Collect lands on reel 6. Coins pay only when a Collect is on the screen.',
					[],
					'Base game: Coins land on reels 1 to 5 and at most one Collect lands on reel 6. Coins are awarded only when a Collect is on the screen.',
				)}
			</li>
			<li>
				{tx('Free Spins: Coins and Collects can land on any reel, and up to two Collects can land on the same spin.')}
			</li>
			<li>
				{tx(
					'Several Collects: every Collect collects the full total of all Coins. Two Collects pay the total twice.',
					[],
					'Several Collects: every Collect collects the full total of all Coins. Two Collects award the total twice.',
				)}
			</li>
		</ul>
	</section>

	<section>
		<h2>{tx('Pots')}</h2>
		<p>
			{tx(
				'Three Pot symbols can land on the reels: cash, diamond and gold. Each one belongs to a loot bag above the reels and to one Free Spins feature.',
				[],
				'Three Pot symbols can land on the reels: banknotes, diamond and gold. Each one belongs to a loot bag above the reels and to one Free Spins feature.',
			)}
		</p>
		<ul>
			<li>
				{tx(
					'Pot 1 (cash): +2 Rows. Pot 2 (diamond): Moving Collect. Pot 3 (gold): Multiplier Reel.',
					[],
					'Pot 1 (banknotes): +2 Rows. Pot 2 (diamond): Moving Collect. Pot 3 (gold): Multiplier Reel.',
				)}
			</li>
			<li>
				{tx(
					'Landing: each reel can show at most one Pot. Pots do not pay and do not count for ways wins.',
					[],
					'Landing: each reel can show at most one Pot. Pots have no win of their own and do not count for ways wins.',
				)}
			</li>
			<li>
				{tx(
					'Opening: when Pots are on the screen, they may open at the end of the spin. Only Pot types that are on the screen can open, and every Pot of a type that opens takes part.',
				)}
			</li>
			<li>
				{tx(
					'Combinations: one, two or all three Pot types can open on the same spin. The Free Spins are played with the features of every Pot type that opened.',
				)}
			</li>
			<li>
				{tx(
					'Loot bags: a Pot symbol that lands is thrown into its bag. How full a bag looks is for show only: it does not change whether a Pot opens.',
				)}
			</li>
			<li>{tx('Pots do not land in Free Spins.')}</li>
		</ul>
	</section>

	<section>
		<h2>{i18nDerived.rulesOrderOfPlay()}</h2>
		<p>{tx('Each base game spin resolves in this order:')}</p>
		<ol>
			<li>{tx('The reels stop, with any Coins, Collect and Pots.')}</li>
			<li>
				{tx('The Collect win and the ways wins are paid.', [], 'The Collect win and the ways wins are awarded.')}
			</li>
			<li>{tx('If Pots are on the screen, they may open and award Free Spins.')}</li>
		</ol>
	</section>

	<section>
		<h2>{i18nDerived.rulesFreeSpins()}</h2>
		<p>
			{tx('Open Pots award __0__ Free Spins, played with the features of every Pot type that opened.', [spins])}
		</p>
		<ul>
			<li>{tx('Free Spins follow all base game rules, with the differences below.')}</li>
			<li>
				{tx(
					'Features: the features of the open Pots are active on every free spin, for the whole round. Features from several Pots work together.',
				)}
			</li>
			<li>{tx('Coins and Collects: can land on any reel, with up to two Collects per spin.')}</li>
			<li>
				{tx('No retriggers: the round is always __0__ Free Spins. No Pots land during Free Spins.', [spins])}
			</li>
		</ul>
		<table class="modes">
			<thead>
				<tr>
					<th>{tx('Open Pots')}</th>
					<th>{tx('Screen')}</th>
					<th>{tx('Moving Collect')}</th>
					<th>{tx('Multiplier Reel')}</th>
				</tr>
			</thead>
			<tbody>
				{#each COMBOS as combo}
					<tr>
						<th>{combo.pots}</th>
						<td>{config.numReels}×{combo.rows}</td>
						<td>{combo.collect ? YES : NO}</td>
						<td>{combo.reel ? YES : NO}</td>
					</tr>
				{/each}
			</tbody>
		</table>

		<h3>{tx('Pot 1: +2 Rows')}</h3>
		<p>
			{tx(
				'The screen grows to __0__ reels × 6 rows for the whole Free Spins round, with __1__ ways to win. Coins, Collects, the Moving Collect and the Multiplier Reel work the same way on the bigger screen.',
				[config.numReels, formatNumber(config.ways.expanded)],
			)}
		</p>

		<h3>{tx('Pot 2: Moving Collect')}</h3>
		<p>{tx('On every free spin, a Moving Collect lands on a random position of the screen.')}</p>
		<ul>
			<li>
				{tx('Landing: it can land on any reel and any row, including reel 1. It replaces the symbol in that position.')}
			</li>
			<li>
				{tx(
					'Wild: it substitutes for every paying symbol, like a Wild, and counts on whichever reel it lands.',
					[],
					'Wild: it substitutes for every regular symbol, like a Wild, and counts on whichever reel it lands.',
				)}
			</li>
			<li>
				{tx(
					'Collect: it also collects the values of all Coins on the screen, like a Collect. Together with regular Collects, each one pays the full total of all Coins.',
					[],
					'Collect: it also collects the values of all Coins on the screen, like a Collect. Together with regular Collects, each one awards the full total of all Coins.',
				)}
			</li>
		</ul>

		<h3>{tx('Pot 3: Multiplier Reel')}</h3>
		<p>{tx('On every free spin, the Multiplier Reel spins with the reels and stops on one multiplier.')}</p>
		<ul>
			<li>{tx('Values: the reel stops on __0__.', [multiplierValues])}</li>
			<li>
				{tx(
					'Display: the value between the pointers is the multiplier for the spin; the values around it are its neighbours on the reel.',
				)}
			</li>
			<li>{tx('Wins: the multiplier multiplies every ways win and every Collect win of that spin.')}</li>
			<li>{tx('Duration: the multiplier applies to one spin only. A new multiplier is drawn on every free spin.')}</li>
		</ul>
	</section>

	<section>
		<h2>{i18nDerived.rulesGameModes()}</h2>
		<p>
			{tx(
				'The game has six modes, chosen in the bonus menu. Each one costs a multiple of the base bet.',
				[],
				'The game has six modes, chosen in the bonus menu. Each one has a value that is a multiple of the base play amount.',
			)}
		</p>
		<table class="modes">
			<thead>
				<tr>
					<th>{tx('Mode')}</th>
					<th>{i18nDerived.colCost()}</th>
					<th>RTP</th>
					<th>{tx('Max win')}</th>
				</tr>
			</thead>
			<tbody>
				{#each modes as row}
					<tr>
						<th>{row.name}</th>
						<td>{row.cost}</td>
						<td>{row.rtp}</td>
						<td>{row.maxWin}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<ul>
			<li>
				{tx(
					'__0__: Free Spins trigger __1__ more often, and the base game has more Wilds and more Collects. It stays on for every spin until it is switched off.',
					[mode('ante_1'), formatTimes(ANTE_1_FACTOR)],
				)}
			</li>
			<li>
				{tx(
					'__0__: Free Spins trigger __1__ more often, and the base game has many more Wilds and more Collects. It stays on for every spin until it is switched off.',
					[mode('ante_2'), formatTimes(ANTE_2_FACTOR)],
				)}
			</li>
			<li>
				{tx(
					'__0__: goes straight into __1__ Free Spins, without a base game spin, with one Pot feature drawn at random.',
					[mode('buy_single'), spins],
				)}
			</li>
			<li>
				{tx(
					'__0__: goes straight into __1__ Free Spins with two Pot features drawn at random.',
					[mode('buy_double'), spins],
				)}
			</li>
			<li>{tx('__0__: goes straight into __1__ Free Spins with all three Pot features.', [mode('buy_triple'), spins])}</li>
		</ul>
	</section>

	<section>
		<h2>{i18nDerived.rulesGeneral()}</h2>
		<ul>
			<li>
				{tx('All wins of a spin, and all wins of a Free Spins round, are added together into the round\'s total win.')}
			</li>
			<li>
				{tx(
					'Free Spins are played at the base bet of the spin that awarded them.',
					[],
					'Free Spins are played at the base play amount of the spin that awarded them.',
				)}
			</li>
			<li>{tx('Pots award Free Spins in any position.')}</li>
		</ul>
	</section>

	<section>
		<h2>{i18nDerived.rulesUiGuide()}</h2>
		<ul>
			<li>{fill(i18nDerived.uiSpin(), bet)}</li>
			<li>{i18nDerived.uiStop()}</li>
			<li>{i18nDerived.uiAutoplay()}</li>
			<li>{i18nDerived.uiTurbo()}</li>
			<li>{fill(i18nDerived.uiPlusMinus(), bet)}</li>
			<li>
				{tx(
					'Bonus (the cat): Open the bonus menu with the __0__ and __1__ switches and the three Free Spins modes.',
					[mode('ante_1'), mode('ante_2')],
				)}
			</li>
			<li>{i18nDerived.uiMenu()}</li>
			<!-- the generic UI has one info page (this one) and no settings popup -->
			<li>{i18nDerived.uiGameRules()}</li>
			<li>{i18nDerived.uiSound()}</li>
		</ul>
	</section>

	<section class="disclaimer">
		<h2>{i18nDerived.rulesDisclaimer()}</h2>
		<p>{i18nDerived.rulesDisclaimerText()}</p>
		<!-- "Engine", not "Stake Engine": Stake review 2026-10-29 (their docs
		     template still says Stake Engine) -->
		<p class="copyright">TM and &copy; 2026 Engine.</p>
	</section>

	<div class="version">v{GAME_VERSION}</div>
</div>

<style lang="scss">
	/* the shared modal theme (static/css/modal-theme.css): charcoal glass,
	   acid green accent, Alfa Slab One headings */
	.panel {
		/* above the Popup's click-to-close layer (z 2), under its X (z 101) */
		position: relative;
		z-index: 100;
		box-sizing: border-box;
		width: min(640px, 92vw);
		/* dvh = the visible height (iOS vh includes the area behind the browser bars) */
		max-height: 86vh;
		max-height: 86dvh;
		overflow-y: auto;
		padding: 2rem 1.6rem 1rem;
		background: var(--modal-panel-bg);
		border: var(--modal-panel-border);
		border-radius: var(--modal-panel-radius);
		box-shadow: var(--modal-panel-shadow);
		color: var(--modal-text);
		font-family: 'Inter', sans-serif;
		scrollbar-width: thin;
		scrollbar-color: rgba(242, 181, 58, 0.35) transparent;
	}

	.logo {
		display: block;
		width: min(220px, 55%);
		height: auto;
		margin: 0 auto 1.4rem;
	}

	section {
		margin-bottom: 1.5rem;
	}

	h2 {
		margin: 0 0 0.5rem;
		text-align: center;
		font-family: var(--ms-display-font, 'Alfa Slab One', 'Inter', sans-serif);
		font-size: 1.4rem;
		font-weight: 400;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--modal-accent);
		text-shadow:
			0 2px 3px rgba(0, 0, 0, 0.9),
			0 0 14px rgba(242, 181, 58, 0.3);
	}

	h3 {
		margin: 1rem 0 0.3rem;
		text-align: center;
		font-size: 1rem;
		font-weight: 700;
		color: var(--modal-accent);
	}

	p,
	li {
		font-size: 0.95rem;
		line-height: 1.55;
		color: rgba(242, 246, 234, 0.82);
	}

	p {
		margin: 0 0 0.5rem;
	}

	ul,
	ol {
		margin: 0 0 0.5rem;
		padding: 0;
	}

	ul {
		list-style: none;

		li {
			position: relative;
			/* (logical sides: in Arabic the page runs right to left and the bullet belongs on the right) */
			padding-inline-start: 1.2rem;

			&::before {
				content: '•';
				position: absolute;
				inset-inline-start: 0.2rem;
				color: var(--modal-accent);
			}
		}
	}

	ol {
		padding-inline-start: 1.6rem;

		li::marker {
			color: var(--modal-accent);
			font-weight: 700;
		}
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.9rem;
		font-variant-numeric: tabular-nums;
	}

	th,
	td {
		padding: 0.4rem 0.5rem;
		border-bottom: 1px solid var(--modal-border);
		text-align: end;
		color: rgba(242, 246, 234, 0.88);
	}

	thead th {
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--modal-accent);
	}

	/* figures stay on one line. Headers and mode names wrap, and hyphenate (the
	   html lang is the player's language) or break mid-word as a last resort:
	   Finnish, Russian and Indonesian ran the table wider than a phone panel */
	td {
		white-space: nowrap;
	}

	th {
		hyphens: auto;
		overflow-wrap: anywhere;
	}

	th:first-child,
	td:first-child {
		text-align: start;
	}

	tbody th {
		font-weight: 700;
	}

	.modes {
		margin-top: 0.75rem;
	}

	.disclaimer {
		padding-top: 1rem;
		border-top: 1px solid var(--modal-border);

		p {
			font-size: 0.85rem;
			line-height: 1.5;
			color: rgba(242, 246, 234, 0.55);
		}
	}

	.copyright {
		text-align: center;
	}

	.version {
		text-align: center;
		font-size: 0.7rem;
		color: rgba(242, 246, 234, 0.35);
	}

	@media screen and (max-width: 500px) {
		.panel {
			width: 94vw;
			padding: 1.6rem 1rem 0.8rem;
		}

		h2 {
			font-size: 1.2rem;
		}

		p,
		li {
			font-size: 0.85rem;
		}

		table {
			font-size: 0.75rem;
		}

		th,
		td {
			padding: 0.35rem 0.3rem;
		}
	}

	/* landscape phones: use the height */
	@media screen and (max-height: 500px) {
		.panel {
			/* the whole visible height minus the popup's 1rem padding */
			max-height: calc(100vh - 2rem);
			max-height: calc(100dvh - 2rem);
			padding-top: 1.2rem;
		}

		/* a third of the visible height at 160px; the rules matter more here */
		.logo {
			width: min(120px, 30%);
			margin-bottom: 0.6rem;
		}
	}

	/* inside the generic info page: content only, in the page's plain voice */
	.panel.embedded {
		z-index: auto;
		width: 100%;
		max-height: none;
		overflow: visible;
		padding: 0;
		background: none;
		border: 0;
		border-radius: 0;
		box-shadow: none;

		:global(h1),
		:global(h2),
		:global(h3) {
			font-family: inherit;
			font-weight: 800;
			letter-spacing: 0.06em;
			text-shadow: none;
		}
		:global(h1) {
			font-size: 1.3rem;
		}
		:global(h2) {
			font-size: 1.05rem;
		}
	}

</style>
