<script lang="ts">
	/**
	 * PLACEHOLDER rules (2026-12-08), English only, until the math spec arrives. Already
	 * in the shape Engine checks: RTP and max win per mode from config, how a drop pays,
	 * a UI guide that names EVERY button of the generic bar (Engine [235]: the other
	 * games missed Music and Info), and the general disclaimer ([185]).
	 * Rendered inside the generic UI's info page (GenericInfo), under the paytable.
	 */
	import { i18nDerived } from '../i18n/i18nDerived';
	import { formatPercent, formatTimes } from '../i18n/format';
	import config from '../game/config';
	import { GAME_VERSION } from '../game/constants';
	import { modeName } from '../game/modeNames';
	import type { RgsMode } from '../game/rulesData';

	type Props = { embedded?: boolean };
	const props: Props = $props();
	void props;

	const modes = (Object.keys(config.betModes) as RgsMode[]).map((mode) => ({
		name: modeName(mode) ?? mode,
		cost: formatTimes(config.betModes[mode].cost),
		rtp: formatPercent(config.betModes[mode].rtp, 2),
		maxWin: formatTimes(config.betModes[mode].max_win),
	}));
</script>

<div class="rules">
	<section>
		<h2>{i18nDerived.rulesOverview()}</h2>
		<p>
			Drop a snowball from the top. It bounces off every row of pins, going left or right, and lands in
			one of the {config.rows + 1} slots at the bottom. The slot it lands in pays its multiplier times
			the bet. A ball that touches a ×2, ×3 or ×5 pin on its way multiplies its win by it.
		</p>
		<p>All payouts are multiples of the bet.</p>
	</section>

	<section>
		<h2>{i18nDerived.rulesGameModes()}</h2>
		<table>
			<thead>
				<tr>
					<th>{i18nDerived.colMode()}</th>
					<th>{i18nDerived.colCost()}</th>
					<th>{i18nDerived.colRtp()}</th>
					<th>{i18nDerived.colMaxWin()}</th>
				</tr>
			</thead>
			<tbody>
				{#each modes as mode (mode.name)}
					<tr>
						<td>{mode.name}</td>
						<td>{mode.cost}</td>
						<td>{mode.rtp}</td>
						<td>{mode.maxWin}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>

	<section>
		<h2>{i18nDerived.rulesUiGuide()}</h2>
		<ul>
			<li>Spin: drop a ball at the current bet. You can drop the next ball while others are still falling. While a drop is being sent the button shows Stop, which ends autoplay.</li>
			<li>Base / High / Extreme: choose the board's risk. The multipliers in the slots change with it. It can be changed when no ball is falling.</li>
			<li>Autoplay: drop automatically a chosen number of times.</li>
			<li>Turbo: speed up the drops.</li>
			<li>+/−: increase or decrease the bet.</li>
			<li>Menu (☰): open the menu.</li>
			<li>Sound: turn all game sounds on or off.</li>
			<li>Music: turn the music on or off.</li>
			<li>Info: open this page (win table and game rules).</li>
		</ul>
	</section>

	<section class="disclaimer">
		<h2>{i18nDerived.rulesDisclaimer()}</h2>
		<p>{i18nDerived.rulesDisclaimerText()}</p>
		<p class="copyright">TM and &copy; 2026 Engine.</p>
	</section>

	<div class="version">v{GAME_VERSION}</div>
</div>

<style lang="scss">
	.rules {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		line-height: 1.45;
	}
	h2 {
		margin: 0 0 0.4rem;
		font-size: 1.05rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	p,
	ul {
		margin: 0 0 0.4rem;
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 0.3rem 0.5rem;
		text-align: start;
		border-bottom: 1px solid rgba(255, 255, 255, 0.12);
	}
	.copyright,
	.version {
		opacity: 0.6;
		font-size: 0.85rem;
	}
</style>
