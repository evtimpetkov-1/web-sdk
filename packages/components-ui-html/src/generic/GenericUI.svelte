<script lang="ts" module>
	export type EmitterEventGenericUi =
		| { type: 'uiShow' }
		| { type: 'uiHide' }
		| { type: 'stopButtonClick' }
		| { type: 'stopButtonEnable' }
		| { type: 'soundPressGeneral' }
		| { type: 'soundPressBet' }
		| { type: 'bet' }
		| { type: 'autoBet' };
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		stateBet,
		stateBetDerived,
		stateConfig,
		stateMetaDerived,
		stateModal,
		stateSound,
		stateUi,
		AUTO_SPINS_TEXT_OPTIONS,
		AUTO_SPINS_TEXT_OPTION_MAP,
	} from 'state-shared';
	import { EnableSpaceHold, OnHotkey } from 'components-shared';
	import { getContextEventEmitter } from 'utils-event-emitter';
	import { getContextLayout } from 'utils-layout';
	import { getContextXstate } from 'utils-xstate';
	import { numberToCurrencyString, bookEventAmountToWinCurrencyString } from 'utils-shared/amount';
	import { waitForTimeout } from 'utils-shared/wait';

	import GenericIcon from './GenericIcon.svelte';
	import StudioCat from '../studio/StudioCat.svelte';
	import { stateGenericBuy } from './stateGenericBuy.svelte';
	import { createBetPress } from './betPress.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';

	/**
	 * THE GENERIC UI (2026-11-18): one bottom bar for every game, in HTML over the
	 * canvas, with no game art in it. It replaces components-ui-pixi's <UI> and a
	 * game's own bar dressing (strip, deck, buy slot) when the game mounts this
	 * instead; nothing here reads a game's assets, fonts or colours, so a change in
	 * this folder changes every game that uses it.
	 *
	 * What it holds: balance / win / bet readouts, a bet stepper that walks the RGS
	 * bet levels in place (no bet menu popup) with a bar showing where the bet is in
	 * the range, Spin / Stop, Turbo (on the bar, not in the menu), Autoplay with its
	 * options in a panel anchored over the bar, a menu (sound, music, info) and the
	 * bonus button, which opens stateModal 'buyBonus' (GenericShop).
	 *
	 * Sizes are in `--u`, the px of one unit of the SDK's standard main layout
	 * (1920x1080, 1080x1920 portrait, 1920x1920 tablet), so the bar scales with the
	 * canvas exactly as the Pixi bar did and sits where the games' boards leave room:
	 * - row   (desktop): one plate centred at the bottom, Spin riding its top edge
	 * - side  (phone landscape, Stake's popouts): readouts in a strip, buttons in a
	 *         column on the right
	 * - stack (portrait, tablet): readouts in a strip, buttons in a row over it
	 * - rail  (desktop and phone landscape, only for a game that asks: `rail`): everything in one column at the
	 *         right edge of the window, so the game has the full height
	 *
	 * Mount it OUTSIDE the Pixi <App>, while the game is on screen and not in replay.
	 */
	type Props = {
		/** false hides the bonus button (a game with no modes to offer) */
		bonus?: boolean;
		/**
		 * How long after it is mounted the bar comes in, in ms. The default (350, then a 220 ms fade) leaves a game's
		 * own opening (curtains, a fade) its moment. 0 = on screen from the first frame, with no fade: for a game whose
		 * board simply appears (Christmas Plinko, 2026-12-09, Evtim: "I dont like that the UI is appearing with a delay
		 * after the tree"). Read once, at mount.
		 */
		enterDelay?: number;
		/** false leaves the Music switch out of the menu: for a game that has no music (Christmas Plinko, 2026-12-09) */
		music?: boolean;
		/**
		 * A count shown INSIDE Spin, in place of its arrows and its stop square: the free spins left (3 Pot Heist, 2026-12-03,
		 * Evtim: "I want the free spins counter for the free spins left embedded in the spin button"). The game
		 * owns the number and hands it in while its feature runs; undefined (the default) = Spin as it always was.
		 */
		spinCount?: number;
		/**
		 * A game's own face for Spin, drawn in place of its arrows and its stop square (Christmas Plinko,
		 * 2026-12-08: a DROP button). A press does what Spin's press does. undefined = Spin as it always was.
		 */
		spinFace?: Snippet;
		/** Spin's rim in a game's colour (Christmas Plinko: the risk mode's); undefined = the bar's white */
		spinTone?: string;
		/**
		 * A game setting of a few choices INSIDE the bar (Christmas Plinko's RISK: BASE / HIGH / EXTREME,
		 * 2026-12-08, Evtim picked "in the bar" over the tree or the DROP button). Desktop: a segmented switch
		 * before BET in the plate; phone landscape and popouts: the same in the strip; portrait and tablet:
		 * one button beside the menu that names the current choice and opens the list over the bar.
		 * The game owns the value and what a pick does; undefined = no such control.
		 */
		picker?: Picker;
		/**
		 * The whole bar in ONE COLUMN at the right edge on desktop and phone landscape (Christmas Plinko,
		 * 2026-12-08, Evtim: "move the whole UI to the right, this way we will free some space to make the tree
		 * ... bigger"): menu, balance, win, the picker, the bet stepper, then Turbo / Spin / Autoplay; the game
		 * keeps the full height and the width left of it (its stage must leave RAIL_W units + the margin, below).
		 * Portrait and tablet keep their stack. undefined / false = the bar as it always was.
		 */
		rail?: boolean;
		/**
		 * A game's own panel in the rail's upper half, under BALANCE and WIN, just above the Spin row (Christmas
		 * Plinko, 2026-12-09: the last balls' history, Evtim: "implement the history inside the bar too"). Only
		 * drawn in the rail; undefined = nothing there. It may use the bar's variables (--u, --fs-label, --gui-*).
		 */
		railInfo?: Snippet;
		/**
		 * A game's own action buttons (Christmas Plinko, 2026-12-09: ANTE and 100 BALLS): in the rail's lower band under
		 * the picker, and upright (portrait, tablet) as a row over the Spin row (the game's stage keeps its height:
		 * ACTIONS_ROW units). The game owns what they do. undefined = nothing there.
		 */
		actions?: Snippet;
		/**
		 * What the Turbo button shows as on. undefined = the player's own setting (isTurboPersistent), as always;
		 * Christmas Plinko hands in stateBet.isTurbo, so a turbo it switches on by itself while drops are spammed
		 * lights the button too.
		 */
		turboShown?: boolean;
	};
	type Picker = {
		label: string;
		value: string;
		options: { key: string; text: string; tone?: string; ink?: string }[];
		/** the switch is shown but cannot change (e.g. while a round is in play) */
		locked?: boolean;
		onpick: (key: string) => void;
	};
	const props: Props = $props();
	// read once: how the bar ARRIVES cannot change afterwards
	const ENTER_MS = (() => props.enterDelay ?? 350)();

	const context = {
		...getContextEventEmitter<EmitterEventGenericUi>(),
		...getContextXstate(),
		...getContextLayout(),
	};
	const { eventEmitter, stateXstateDerived, stateLayoutDerived } = context;

	// ------------------------------------------------------------------ layout
	const mode = $derived.by(() => {
		const type = stateLayoutDerived.layoutType();
		if (props.rail && (type === 'desktop' || type === 'landscape')) return 'rail' as const;
		if (type === 'desktop') return 'row' as const;
		if (type === 'landscape') return 'side' as const;
		return 'stack' as const;
	});
	const main = $derived(stateLayoutDerived.mainLayoutStandard());

	// ------------------------------------------------------------------ show / hide
	// (0 = there from the first frame, with the game: no wait and no fade)
	let shown = $state(ENTER_MS <= 0);
	$effect(() => {
		if (ENTER_MS <= 0) return;
		// in after the game's own opening (curtains, fade) has had its moment
		const timer = setTimeout(() => (shown = true), ENTER_MS);
		return () => clearTimeout(timer);
	});
	const FADE_MS = 220;
	eventEmitter.subscribeOnMount({
		uiShow: async () => {
			if (shown) return;
			shown = true;
			await waitForTimeout(FADE_MS);
		},
		uiHide: async () => {
			if (!shown) return;
			shown = false;
			menuOpen = false;
			pickerOpen = false;
			await waitForTimeout(FADE_MS);
		},
		// a slam stop plays the rest of the round in turbo, then hands the setting back
		stopButtonClick: () => stateBetDerived.updateIsTurbo(true, { persistent: false }),
		stopButtonEnable: () => stateBetDerived.updateIsTurbo(false, { persistent: false }),
	});

	// the shop and the info page take the whole screen: the bar steps aside
	const covered = $derived(
		['buyBonus', 'buyBonusConfirm', 'gameRules', 'payTable'].includes(stateModal.modal?.name ?? ''),
	);

	const idle = $derived(stateXstateDerived.isIdle());
	const press = () => eventEmitter.broadcast({ type: 'soundPressGeneral' });

	// ------------------------------------------------------------------ readouts
	const balance = $derived(numberToCurrencyString(stateBet.balanceAmount));
	const win = $derived(bookEventAmountToWinCurrencyString(stateBet.winBookEventAmount));
	const bet = $derived(numberToCurrencyString(stateBetDerived.betCost()));

	// ------------------------------------------------------------------ bet stepper
	const levels = $derived([...stateConfig.betAmountOptions].sort((a, b) => a - b));
	// the level in use; a bet that is not on a level (never minted here) counts as
	// the highest level under it
	const levelIndex = $derived(
		Math.max(
			0,
			levels.findLastIndex((level) => level <= stateBet.betAmount),
		),
	);
	const betProgress = $derived(levels.length > 1 ? levelIndex / (levels.length - 1) : 1);
	const canLower = $derived(idle && levelIndex > 0);
	const canRaise = $derived(idle && levelIndex < levels.length - 1);
	const stepBet = (direction: -1 | 1) => {
		if (direction < 0 ? !canLower : !canRaise) return;
		press();
		stateBetDerived.setBetAmount(levels[levelIndex + direction]);
	};

	// ------------------------------------------------------------------ spin
	const betPress = createBetPress(context);
	// dead while any popup is up: Space under the buy confirm started a plain spin
	const spinLocked = $derived(stateModal.modal !== null);
	const spinKey = $derived(betPress.key);
	const spinPress = () => {
		if (spinLocked) return;
		betPress.press();
	};
	// a game's count inside Spin (props.spinCount)
	const counting = $derived(props.spinCount !== undefined);

	// ------------------------------------------------------------------ turbo
	const turboOn = $derived(props.turboShown ?? stateBet.isTurboPersistent);
	const toggleTurbo = () => {
		if (stateBet.isSpaceHold) return;
		press();
		stateBetDerived.updateIsTurbo(!stateBet.isTurboPersistent, { persistent: true });
	};

	// ------------------------------------------------------------------ autoplay
	const autoRunning = $derived(stateBetDerived.hasAutoBetCounter());
	const autoOpen = $derived(stateModal.modal?.name === 'autoSpin');
	const autoDisabled = $derived.by(() => {
		if (stateBet.isSpaceHold) return true;
		if (!idle && !autoRunning) return true;
		if (!autoRunning && !autoOpen && !stateBetDerived.isBetCostAvailable()) return true;
		return false;
	});
	const autoPress = () => {
		if (autoDisabled) return;
		press();
		if (autoRunning) stateBet.autoSpinsCounter = 0;
		else stateModal.modal = autoOpen ? null : { name: 'autoSpin' };
	};
	const autoCount = $derived(
		stateBet.autoSpinsCounter === Infinity ? '∞' : `${stateBet.autoSpinsCounter}`,
	);
	// Autoplay asks for the number of spins and nothing else (Evtim, 2026-11-18:
	// "remove lose limit and single win limit, only the number of spins should be
	// selected"). The panel with its Start button is still the confirmation step
	// Stake asks for. The SDK's two limits are set to "none" on every start, so a
	// value left in the state by another UI can never stop a run.
	const startAuto = () => {
		if (!stateBetDerived.isBetCostAvailable()) return;
		stateBet.autoSpinsCounter = AUTO_SPINS_TEXT_OPTION_MAP[stateUi.autoSpinsText];
		stateBet.autoSpinsLossLimitAmount = Infinity;
		stateBet.autoSpinsSingleWinLimitAmount = Infinity;
		if (stateBetDerived.activeBetMode()?.type === 'buy') stateBet.activeBetModeKey = 'BASE';
		press();
		eventEmitter.broadcast({ type: 'autoBet' });
		stateModal.modal = null;
	};

	// ------------------------------------------------------------------ menu
	let menuOpen = $state(false);
	const toggleMenu = () => {
		press();
		pickerOpen = false;
		menuOpen = !menuOpen;
	};
	$effect(() => {
		stateUi.menuOpen = menuOpen;
	});
	// a popup opened from anywhere closes the menu under it
	$effect(() => {
		if (stateModal.modal) {
			menuOpen = false;
			pickerOpen = false;
		}
	});

	// ------------------------------------------------------------------ a game's picker (props.picker)
	let pickerOpen = $state(false);
	const pickerCurrent = $derived(props.picker?.options.find((option) => option.key === props.picker?.value));
	const pick = (key: string) => {
		const picker = props.picker;
		pickerOpen = false;
		if (!picker || picker.locked || key === picker.value) return;
		press();
		picker.onpick(key);
	};
	const togglePicker = () => {
		if (props.picker?.locked) return;
		press();
		menuOpen = false;
		pickerOpen = !pickerOpen;
	};
	$effect(() => {
		if (props.picker?.locked) pickerOpen = false;
	});
	const VOLUME_ON = 75;
	const soundOn = $derived(stateSound.volumeValueMaster > 0);
	const musicOn = $derived(soundOn && stateSound.volumeValueMusic > 0);
	const toggleSound = () => {
		press();
		stateSound.volumeValueMaster = soundOn ? 0 : VOLUME_ON;
	};
	const toggleMusic = () => {
		press();
		if (musicOn) {
			stateSound.volumeValueMusic = 0;
			return;
		}
		// music on means it is heard: the master comes on with it
		if (!soundOn) stateSound.volumeValueMaster = VOLUME_ON;
		stateSound.volumeValueMusic = VOLUME_ON;
	};
	const openInfo = () => {
		press();
		menuOpen = false;
		stateModal.modal = { name: 'gameRules' };
	};

	// ------------------------------------------------------------------ bonus
	const hasModes = $derived(
		stateMetaDerived.betModeMetaList().some((betMode) => betMode.type !== 'default'),
	);
	const showBonus = $derived(props.bonus !== false && hasModes);
	// A PAID MODE IS ON: a mode that charges more per spin is switched on, or a
	// bought mode is still selected after its round (stateGenericBuy.armedKey: Spin
	// then asks to confirm it again). As in the bars the games had before this one
	// (Evtim, 2026-11-18: "return the previous feature ... refer to the design of
	// no limit"): Spin wears a rim in the alert colour and a box naming what the
	// next spin costs, and the bonus button carries an X. The X, and only the X,
	// switches the mode off; the button itself always opens the shop (Evtim, the
	// same day: "it doesnt make sense to click the cat to disable the feature and
	// then click the cat again to open the menu").
	const paidMode = $derived.by(() => {
		const type = stateBetDerived.activeBetMode()?.type;
		return type === 'activate' || type === 'buy';
	});
	const modeOn = $derived(paidMode);
	// what the next spin costs in that mode. stateBetDerived.betCost() counts a
	// switch's multiplier only (a bought mode is paid for at the confirmation), so
	// the BET readout stays the base bet under an armed buy and this box names the
	// purchase.
	const paidCost = $derived(
		numberToCurrencyString(
			stateBet.betAmount * (stateBetDerived.activeBetMode()?.costMultiplier ?? 1),
		),
	);
	const leaveMode = () => {
		if (!idle) return;
		press();
		// an armed buy goes back to what was on before it; a switch is switched off
		const armed = stateGenericBuy.armedKey !== '' && stateBet.activeBetModeKey === stateGenericBuy.armedKey;
		stateBet.activeBetModeKey = armed ? stateGenericBuy.modeAfterBuy : 'BASE';
		stateGenericBuy.armedKey = '';
		stateGenericBuy.modeAfterBuy = 'BASE';
	};
	// The bonus button is the studio's CAT and nothing else: no tile, no words
	// (Evtim, 2026-11-18, after an accent disc with two words, a tile with a star
	// and a tile with the cat beside the words: "the buy button is not nice, leave
	// only the cat logo without the text"). The words stay as the button's name for
	// screen readers and as its tooltip. The version with the tile and the words:
	// art-review/studio/royal-cat-gaming/alt/GenericUI_bonus_tile_with_words_2026-11-18.svelte
	const openShop = () => {
		if (!idle) return;
		press();
		menuOpen = false;
		stateModal.modal = { name: 'buyBonus' };
	};
</script>

<!-- Space: a press spins / stops, a hold spins on in turbo -->
<EnableSpaceHold />
<OnHotkey hotkey="Space" disabled={spinLocked} onpress={betPress.press} />
<OnHotkey
	hotkey="Escape"
	onpress={() => {
		menuOpen = false;
		pickerOpen = false;
		if (autoOpen) stateModal.modal = null;
	}}
/>

{#snippet readout(label: string, value: string, kind: string, fit = false)}
	<!-- fit: the amount shrinks with its length to stay in the room it has (the rail's top row, between its corners) -->
	<div class="readout {kind}" class:fit style={fit ? `--len: ${Math.max(6, value.length)}` : undefined}>
		<span class="label">{label}</span>
		<span class="value amount">{value}</span>
	</div>
{/snippet}

{#snippet betBlock(flank: boolean)}
	<div class="bet" class:flank>
		{#if flank}
			<button class="step" disabled={!canLower} onclick={() => stepBet(-1)} aria-label="-">
				<GenericIcon name="minus" size="var(--step-icon)" />
			</button>
		{/if}
		<div class="bet-text">
			<span class="label">{i18nDerived.bet()}</span>
			<span class="value amount">{bet}</span>
			<!-- where the bet stands between the lowest and the highest level -->
			<span class="progress" aria-hidden="true"><i style={`width: ${betProgress * 100}%`}></i></span>
		</div>
		{#if flank}
			<button class="step" disabled={!canRaise} onclick={() => stepBet(1)} aria-label="+">
				<GenericIcon name="plus" size="var(--step-icon)" />
			</button>
		{:else}
			<div class="chevrons">
				<button class="step" disabled={!canRaise} onclick={() => stepBet(1)} aria-label="+">
					<GenericIcon name="chevronUp" size="var(--step-icon)" />
				</button>
				<button class="step" disabled={!canLower} onclick={() => stepBet(-1)} aria-label="-">
					<GenericIcon name="chevronDown" size="var(--step-icon)" />
				</button>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet spinButton()}
	<button
		class="spin"
		class:busy={!idle}
		class:dim={spinLocked || spinKey === 'spin_disabled' || spinKey === 'stop_disabled'}
		class:paid={paidMode}
		class:counting
		class:faced={!!props.spinFace}
		style={props.spinTone ? `--spin-rim: ${props.spinTone}` : undefined}
		data-test="spin-button"
		aria-label={counting ? `${i18nDerived.bet()} (${props.spinCount})` : i18nDerived.bet()}
		onclick={spinPress}
	>
		{#if counting}
			<!-- the count ALONE in the button: no stop square and no arrows while it is in (Evtim, 2026-12-03: "we
			     dont need a stop button in the spin button while the counter is inside", then "the spinning around
			     arrows - we dont need them while the free spins counter is inside"). A press still stops the spin -->
			{#key props.spinCount}
				<span
					class="count-in"
					class:long={`${props.spinCount}`.length > 2}
					data-test="spin-count">{props.spinCount}</span
				>
			{/key}
		{:else if props.spinFace && !(autoRunning && spinKey === 'stop_default')}
			<!-- a game's own face (props.spinFace): no arrows and no stop square, except while autoplay runs, when a
			     press stops it; a press always does Spin's press -->
			{@render props.spinFace()}
		{:else if spinKey === 'stop_default'}
			<GenericIcon name="stop" size="34%" />
		{:else}
			<span class="arrows" class:turning={!idle}><GenericIcon name="spin" size="100%" /></span>
		{/if}
		{#if paidMode}
			<span class="cost amount" data-test="spin-cost">{paidCost}</span>
		{/if}
	</button>
{/snippet}

{#snippet turboButton()}
	<button
		class="btn turbo"
		class:on={turboOn}
		disabled={stateBet.isSpaceHold}
		aria-pressed={turboOn}
		aria-label={i18nDerived.turbo()}
		onclick={toggleTurbo}
	>
		<GenericIcon name="turbo" size="var(--btn-icon)" />
	</button>
{/snippet}

{#snippet autoButton()}
	<button
		class="btn auto"
		class:on={autoRunning}
		disabled={autoDisabled}
		aria-label={i18nDerived.autoSpin()}
		onclick={autoPress}
	>
		{#if autoRunning}
			<span class="count">{autoCount}</span>
		{:else if autoOpen}
			<GenericIcon name="close" size="calc(var(--btn-icon) * 0.72)" />
		{:else}
			<GenericIcon name="auto" size="var(--btn-icon)" />
		{/if}
	</button>
{/snippet}

{#snippet bonusButton()}
	{#if showBonus}
		<div class="bonus-wrap">
			<button
				class="bonus"
				class:on={modeOn}
				disabled={!idle}
				data-test="bonus-button"
				aria-label={i18nDerived.buyBonus()}
				title={i18nDerived.buyBonus()}
				onclick={openShop}
			>
				<span class="cat-mask"><span class="cat"><StudioCat /></span></span>
			</button>
			{#if modeOn}
				<button
					class="off-x"
					disabled={!idle}
					data-test="mode-off-button"
					aria-label={i18nDerived.disable()}
					title={i18nDerived.disable()}
					onclick={leaveMode}
				>
					<GenericIcon name="close" size="50%" />
				</button>
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet menu()}
	<div class="menu-wrap">
		<button class="btn menu-btn" aria-label="Menu" aria-expanded={menuOpen} onclick={toggleMenu}>
			<GenericIcon name={menuOpen ? 'close' : 'menu'} size={`calc(var(--btn-icon) * ${menuOpen ? 0.72 : 0.9})`} />
		</button>
		{#if menuOpen}
			<div class="menu" role="menu">
				<button class="item" role="menuitemcheckbox" aria-checked={soundOn} onclick={toggleSound}>
					<GenericIcon name={soundOn ? 'soundOn' : 'soundOff'} size="1.5em" />
					<span>{i18nDerived.sound()}</span>
					<i class="state" class:on={soundOn}></i>
				</button>
				{#if props.music !== false}
					<button class="item" role="menuitemcheckbox" aria-checked={musicOn} onclick={toggleMusic}>
						<GenericIcon name={musicOn ? 'music' : 'musicOff'} size="1.5em" />
						<span>{i18nDerived.music()}</span>
						<i class="state" class:on={musicOn}></i>
					</button>
				{/if}
				<button class="item" role="menuitem" onclick={openInfo}>
					<GenericIcon name="info" size="1.5em" />
					<span>{i18nDerived.info()}</span>
				</button>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet chips(options: readonly string[], value: string, pick: (option: string) => void)}
	<div class="chips">
		{#each options as option (option)}
			<button class="chip" class:on={option === value} onclick={() => pick(option)}>
				{option}
			</button>
		{/each}
	</div>
{/snippet}

{#snippet pickerSwitch()}
	<!-- a game's picker as a segmented switch with its caption (desktop plate, phone-landscape strip) -->
	{#if props.picker}
		<div
			class="picker"
			class:locked={props.picker.locked}
			data-test="picker"
			style={`--chars: ${props.picker.options.reduce((sum, option) => sum + option.text.length, 0)}; --n: ${props.picker.options.length}`}
		>
			<span class="label">{props.picker.label}</span>
			<div class="segments" role="radiogroup" aria-label={props.picker.label}>
				{#each props.picker.options as option (option.key)}
					{@const on = option.key === props.picker.value}
					<button
						class="segment"
						class:on
						role="radio"
						aria-checked={on}
						disabled={props.picker.locked && !on}
						style={on && option.tone ? `--tone: ${option.tone}; --ink: ${option.ink ?? 'var(--gui-on-accent)'}` : undefined}
						onclick={() => pick(option.key)}
					>
						{option.text}
					</button>
				{/each}
			</div>
		</div>
	{/if}
{/snippet}

{#snippet pickerButton()}
	<!-- a game's picker on the touch layouts: one button naming the choice, the list opens over the bar -->
	{#if props.picker}
		<div class="picker-wrap">
			<button
				class="btn picker-btn"
				disabled={props.picker.locked}
				aria-label={`${props.picker.label}: ${pickerCurrent?.text ?? ''}`}
				aria-expanded={pickerOpen}
				data-test="picker-button"
				style={pickerCurrent?.tone ? `--tone: ${pickerCurrent.tone}` : undefined}
				onclick={togglePicker}
			>
				<span class="label">{props.picker.label}</span>
				<span class="picked" style={`--len: ${Math.max(5, (pickerCurrent?.text ?? '').length)}`}>{pickerCurrent?.text ?? ''}</span>
			</button>
			{#if pickerOpen}
				<div class="picker-list" role="radiogroup" aria-label={props.picker.label}>
					{#each props.picker.options as option (option.key)}
						{@const on = option.key === props.picker.value}
						<button
							class="item"
							class:on
							role="radio"
							aria-checked={on}
							style={option.tone ? `--tone: ${option.tone}` : undefined}
							onclick={() => pick(option.key)}
						>
							<i class="dot"></i>
							<span>{option.text}</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet autoPanel()}
	{#if autoOpen}
		<div class="auto-panel" role="dialog" aria-label={i18nDerived.autoSpins()} data-test="autoplay-panel">
			<h2>{i18nDerived.autoSpins()}</h2>
			<h3 data-test="number-of-rounds">{i18nDerived.numberOfRounds()}</h3>
			{@render chips(
				AUTO_SPINS_TEXT_OPTIONS,
				stateUi.autoSpinsText,
				(option) => (stateUi.autoSpinsText = option as typeof stateUi.autoSpinsText),
			)}
			<button class="start" disabled={!stateBetDerived.isBetCostAvailable()} onclick={startAuto}>
				{i18nDerived.startAutoplay()}
			</button>
		</div>
	{/if}
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="gui"
	class:shown={shown && !covered}
	data-mode={mode}
	style={`--u: ${main.scale}px; --mw: ${main.width}; --mh: ${main.height};`}
	onmousedown={(event) => {
		// a click must not leave a button focused: Space would then press it again
		// on top of the Space hotkey
		event.preventDefault();
	}}
>
	{#if menuOpen || autoOpen || pickerOpen}
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<div
			class="away"
			onclick={() => {
				menuOpen = false;
				pickerOpen = false;
				if (autoOpen) stateModal.modal = null;
			}}
		></div>
	{/if}

	{#if mode === 'rail'}
		<!--
			Three bands, Spin in the exact vertical middle (Evtim, 2026-12-09: "for sure the button should be in the
			middle"), in his order (same day): a game's panel on top (Christmas Plinko: its ball history), WIN with the
			menu in the right corner under it; Turbo / Spin / Autoplay; then the picker, the bet and BALANCE downwards.
			The two outer bands are equal, so Spin stays centred whatever they hold.
		-->
		<div class="rail" class:touch={stateLayoutDerived.layoutType() === 'landscape'}>
			<div class="rail-head">
				<!-- the game's panel on top, then WIN centred with the menu in the right corner, just above the Spin row
				     (Evtim, 2026-12-09: "HISTORY TO be on top, then menu button below history on right corner, then WIN
				     below history"; WIN shares the menu's row: on a row of its own the band did not fit) -->
				{#if props.railInfo}
					<div class="rail-info">{@render props.railInfo()}</div>
				{/if}
				<div class="rail-top">
					<span class="rail-corner">{@render bonusButton()}</span>
					{@render readout(i18nDerived.win(), win, 'win', true)}
					<span class="rail-corner end">{@render menu()}</span>
				</div>
			</div>
			<div class="rail-spin">
				{@render turboButton()}
				{@render spinButton()}
				{@render autoButton()}
			</div>
			<div class="rail-foot">
				{@render pickerSwitch()}
				{#if props.actions}{@render props.actions()}{/if}
				{@render betBlock(true)}
				{@render readout(i18nDerived.balance(), balance, 'balance')}
			</div>
			{@render autoPanel()}
		</div>
	{/if}
	<div class="main" class:gone={mode === 'rail'}>
		{#if mode === 'rail'}
			<!-- the column above is the whole bar -->
		{:else if mode === 'row'}
			<div class="row">
				{@render bonusButton()}
				<div class="plate" class:wide={!!props.picker}>
					{@render menu()}
					{@render readout(i18nDerived.balance(), balance, 'balance')}
					{@render readout(i18nDerived.win(), win, 'win')}
					<span class="spacer"></span>
					{@render pickerSwitch()}
					{@render betBlock(false)}
					{@render turboButton()}
					<div class="spin-slot">{@render spinButton()}</div>
					{@render autoButton()}
					{@render autoPanel()}
				</div>
			</div>
		{:else}
			<div class="strip">
				<div class="strip-inner" class:has-picker={!!props.picker && mode === 'side'}>
					{@render readout(i18nDerived.balance(), balance, 'balance')}
					{@render readout(i18nDerived.win(), win, 'win')}
					{#if mode === 'side'}{@render pickerSwitch()}{/if}
					{@render betBlock(true)}
				</div>
			</div>
			{#if mode === 'side'}
				<div class="column">
					{@render menu()}
					{@render autoButton()}
					{@render spinButton()}
					{@render turboButton()}
					{@render bonusButton()}
				</div>
			{:else}
				{#if props.actions}
					<div class="deck-actions">{@render props.actions()}</div>
				{/if}
				<div class="deck">
					<div class="deck-side">
						{@render menu()}
						{@render pickerButton()}
						{@render bonusButton()}
					</div>
					{@render spinButton()}
					<div class="deck-side">
						{@render turboButton()}
						{@render autoButton()}
					</div>
				</div>
			{/if}
			{@render autoPanel()}
		{/if}
	</div>
</div>

<style lang="scss">
	/* The neutral theme. Every colour of the generic UI is one of these; the shared
	   popups (insufficient funds, error, autoplay message) and a game's own info
	   content read the --modal-* names, so they follow it too. Three :root's outrank
	   a game's own modal theme file. */
	:global(:root:root:root) {
		--gui-bg: rgba(12, 13, 16, 0.88);
		--gui-bg-solid: #121419;
		--gui-raise: rgba(255, 255, 255, 0.09);
		--gui-raise-hover: rgba(255, 255, 255, 0.18);
		--gui-line: rgba(255, 255, 255, 0.14);
		--gui-fg: #ffffff;
		--gui-dim: rgba(255, 255, 255, 0.62);
		--gui-accent: #ffc83d;
		--gui-on-accent: #16130a;
		/* a paid mode is on: Spin's rim and cost box, the bonus button's line */
		--gui-alert: #ff3347;
		--gui-font: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;

		--modal-panel-bg: var(--gui-bg-solid);
		--modal-panel-border: 1px solid var(--gui-line);
		--modal-panel-radius: 12px;
		--modal-panel-shadow: 0 18px 50px rgba(0, 0, 0, 0.6);
		--modal-panel-padding: 1.4rem 1.6rem;
		--modal-title-font: var(--gui-font);
		--modal-title-size: 1.25rem;
		--modal-text: var(--gui-fg);
		--modal-text-dim: var(--gui-dim);
		--modal-accent: var(--gui-accent);
		--modal-accent-selected: var(--gui-accent);
		--modal-border: var(--gui-line);
		--modal-border-selected: var(--gui-accent);
		--modal-divider: var(--gui-line);
		--modal-bg: rgba(255, 255, 255, 0.05);
		--modal-bg-hover: rgba(255, 255, 255, 0.1);
		--modal-bg-active: rgba(255, 200, 61, 0.2);
		--modal-btn-bg: rgba(255, 255, 255, 0.08);
		--modal-btn-bg-hover: rgba(255, 255, 255, 0.16);
		--modal-btn-confirm-bg: var(--gui-accent);
		--modal-btn-confirm-border: var(--gui-accent);
		--modal-btn-radius: 8px;
		--modal-slider-track: rgba(255, 255, 255, 0.16);
		--modal-slider-thumb: var(--gui-accent);
		--modal-slider-fill: rgba(255, 200, 61, 0.55);
	}

	/* the shared popups' dressing, where a game's theme file styles it by class */
	:global(:root:root:root .ui-modal-title-wrap) {
		--modal-text: var(--gui-fg);
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		text-shadow: none;
	}
	:global(:root:root:root .pop-up-wrap .blur-layer) {
		background: rgba(8, 9, 12, 0.78);
		backdrop-filter: none;
		-webkit-backdrop-filter: none;
	}
	:global(:root:root:root .pop-up-wrap .close-button) {
		color: var(--gui-fg);
		box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
	}

	.gui {
		position: fixed;
		inset: 0;
		z-index: 40; /* under the popups (constants-shared zIndex.modal = 50) */
		pointer-events: none;
		font-family: var(--gui-font);
		color: var(--gui-fg);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 220ms ease,
			visibility 0s linear 220ms;
		user-select: none;
		-webkit-user-select: none;
		-webkit-tap-highlight-color: transparent;

		&.shown {
			opacity: 1;
			visibility: visible;
			transition: opacity 220ms ease;
		}
	}

	.away {
		position: absolute;
		inset: 0;
		pointer-events: auto;
	}

	/* the SDK's standard main layout, bottom-aligned (MainContainer standard) */
	.main {
		position: absolute;
		left: 50%;
		bottom: 0;
		width: calc(var(--mw) * var(--u));
		height: calc(var(--mh) * var(--u));
		transform: translateX(-50%);
	}

	button {
		appearance: none;
		border: 0;
		margin: 0;
		padding: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
		pointer-events: auto;
		touch-action: manipulation;

		&:disabled {
			cursor: not-allowed;
		}
	}

	/* amounts are drawn left to right in every language (a currency sign the SDK
	   hands over in drawn order would be flipped again by the bidi algorithm) */
	.amount {
		direction: ltr;
		unicode-bidi: bidi-override;
		font-variant-numeric: tabular-nums;
	}

	.label {
		font-size: var(--fs-label);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--gui-dim);
		white-space: nowrap;
		line-height: 1.1;
	}

	.value {
		font-size: var(--fs-value);
		font-weight: 700;
		white-space: nowrap;
		line-height: 1.15;
	}

	/* the caption centred over its amount (Evtim, 2026-11-18: "everything is to
	   the left") */
	.readout {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 0;
		text-align: center;
	}

	/* ---------------------------------------------------------------- buttons */
	.btn {
		display: grid;
		place-items: center;
		width: var(--btn);
		height: var(--btn);
		border-radius: var(--btn-radius);
		background: var(--btn-bg);
		color: var(--gui-fg);
		flex: none;
		transition:
			background-color 120ms ease,
			color 120ms ease,
			transform 120ms ease;

		/* Hover LAYERS a light over the button's own background and exists only for a
		   pointer that can hover. It used to replace the background: on the touch
		   layouts, where a button is a dark tile, a pressed Turbo or Menu stayed
		   see-through for as long as the pointer rested on it, and on a phone until
		   the next tap elsewhere (Evtim, 2026-11-18). */
		@media (hover: hover) {
			&:hover:not(:disabled) {
				background:
					linear-gradient(var(--gui-raise-hover), var(--gui-raise-hover)),
					var(--btn-bg);
			}
		}
		&:active:not(:disabled) {
			transform: scale(0.94);
		}
		&:disabled {
			opacity: 0.4;
		}
		&.on {
			color: var(--gui-accent);
		}
	}

	.auto .count {
		font-size: calc(var(--btn-icon) * 0.62);
		font-weight: 800;
		font-variant-numeric: tabular-nums;
	}

	.spin {
		position: relative;
		display: grid;
		place-items: center;
		width: var(--spin);
		height: var(--spin);
		border-radius: 50%;
		background: var(--gui-bg-solid);
		box-shadow:
			inset 0 0 0 calc(var(--spin) * 0.045) var(--spin-rim, var(--gui-fg)),
			0 calc(var(--spin) * 0.03) calc(var(--spin) * 0.12) rgba(0, 0, 0, 0.55);
		color: var(--gui-fg);
		flex: none;
		transition:
			transform 120ms ease,
			opacity 160ms ease;

		@media (hover: hover) {
			&:hover {
				transform: scale(1.04);
			}
		}
		&:active {
			transform: scale(0.95);
		}
		&.dim {
			opacity: 0.55;
		}

		.arrows {
			display: grid;
			width: 56%;
			height: 56%;
			transition: transform 300ms ease;
		}
		.arrows.turning {
			animation: gui-turn 900ms linear infinite;
		}

		/* a game's count inside Spin (spinCount): the number alone, no arrows and no stop square */
		.count-in {
			position: absolute;
			inset: 0;
			display: grid;
			place-items: center;
			font-size: calc(var(--spin) * 0.46);
			font-weight: 800;
			line-height: 1;
			font-variant-numeric: tabular-nums;
			pointer-events: none;
			animation: gui-count-in 260ms cubic-bezier(0.2, 0.9, 0.3, 1.4);

			&.long {
				font-size: calc(var(--spin) * 0.32);
			}
		}

		/* a paid mode is on: the rim in the alert colour, breathing outwards */
		&.paid {
			box-shadow:
				inset 0 0 0 calc(var(--spin) * 0.045) var(--gui-alert),
				0 calc(var(--spin) * 0.03) calc(var(--spin) * 0.12) rgba(0, 0, 0, 0.55);

			&::before {
				content: '';
				position: absolute;
				inset: 0;
				border-radius: 50%;
				box-shadow: 0 0 0 calc(var(--spin) * 0.03) var(--gui-alert);
				opacity: 0;
				pointer-events: none;
				animation: gui-paid 1500ms ease-out infinite;
			}
		}
		/* what the next spin costs, on the button's bottom edge */
		.cost {
			position: absolute;
			left: 50%;
			bottom: calc(var(--spin) * -0.06);
			transform: translateX(-50%);
			padding: 0.16em 0.6em 0.2em;
			border-radius: 0.42em;
			background: var(--gui-alert);
			color: #ffffff;
			font-size: calc(var(--spin) * 0.15);
			font-weight: 800;
			line-height: 1.15;
			white-space: nowrap;
			box-shadow: 0 calc(var(--spin) * 0.015) calc(var(--spin) * 0.05) rgba(0, 0, 0, 0.5);
			pointer-events: none;
			animation: gui-cost-in 220ms cubic-bezier(0.2, 0.9, 0.3, 1.3);
		}
	}

	@keyframes gui-paid {
		0% {
			opacity: 0.7;
			transform: scale(1);
		}
		100% {
			opacity: 0;
			transform: scale(1.14);
		}
	}
	@keyframes gui-count-in {
		from {
			opacity: 0.2;
			scale: 1.5;
		}
	}
	@keyframes gui-cost-in {
		from {
			opacity: 0;
			transform: translateX(-50%) scale(0.6);
		}
	}

	@keyframes gui-turn {
		to {
			transform: rotate(360deg);
		}
	}

	/* The studio's cat in a FRAME: a tile in the bar's own material and button shape
	   with an accent line, as tall as the buttons beside it; he stands on its bottom
	   edge and is taller than it, so his head and crown rise over the top. No words.
	   --bonus is the tile's width, --bonus-h its height (each layout sets both).
	   The wrap carries the X of a paid mode outside the tile's corner (the tile
	   itself is clipped). */
	.bonus-wrap {
		position: relative;
		/* over the bar's plate beside it: the X hangs over the plate's corner and was
		   half under it (Evtim, 2026-11-18: "the X button should be on top of the
		   black UI bar") */
		z-index: 2;
		flex: none;
		width: var(--bonus);
		height: var(--bonus-h);
	}

	.bonus {
		position: relative;
		display: block;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		padding: 0;
		border-radius: var(--bonus-radius);
		background: var(--gui-bg);
		box-shadow: inset 0 0 0 var(--bonus-line) var(--gui-accent);
		/* open upwards for his head, shut round the tile's own bottom corners */
		clip-path: inset(-100% 0 0 0 round var(--bonus-radius));
		transition:
			transform 120ms ease,
			background-color 140ms ease,
			box-shadow 140ms ease,
			opacity 160ms ease;

		/* He is cut off at the INSIDE of the tile's line, left, right and bottom, and
		   free upwards: when he tilts for his wink or turns under the pointer, no
		   corner of him lies over the line (Evtim, 2026-11-18: "the cat comes on top
		   of the button border ... implement some kind of mask") */
		.cat-mask {
			position: absolute;
			inset: 0;
			clip-path: inset(
				-100% var(--bonus-line) var(--bonus-line) var(--bonus-line) round
					calc(var(--bonus-radius) - var(--bonus-line))
			);
			pointer-events: none;
		}
		.cat {
			position: absolute;
			left: 50%;
			/* on the line the tile is drawn with, not over it */
			bottom: var(--bonus-line);
			width: 90%;
			transform: translateX(-50%);
			transform-origin: 50% 100%;
			pointer-events: none;
			transition: transform 160ms ease;
		}
		@media (hover: hover) {
			&:hover:not(:disabled) {
				background: var(--gui-bg-solid);

				.cat {
					transform: translateX(-50%) scale(1.06) rotate(-3deg);
				}
			}
		}
		&:active:not(:disabled) {
			transform: scale(0.96);
		}
		&:disabled {
			opacity: 0.45;
		}
		/* a paid mode is on: the line in the alert colour, as on Spin */
		&.on {
			box-shadow: inset 0 0 0 var(--bonus-line) var(--gui-alert);
		}
	}

	/* The X of a paid mode, on the tile's top corner: the one place that switches
	   the mode off. Large, and its press area is larger still (::before), so a
	   thumb finds it without hitting the cat under it. */
	.off-x {
		position: absolute;
		top: calc(var(--bonus-h) * -0.3);
		right: calc(var(--bonus-h) * -0.24);
		display: grid;
		place-items: center;
		width: calc(var(--bonus-h) * 0.6);
		height: calc(var(--bonus-h) * 0.6);
		border-radius: 50%;
		background: #ffffff;
		color: #14161b;
		box-shadow:
			0 0 0 calc(var(--bonus-line) * 0.75) var(--gui-alert),
			0 calc(var(--u) * 2) calc(var(--u) * 6) rgba(0, 0, 0, 0.55);
		transition: transform 120ms ease;
		animation: gui-cost-in-plain 200ms cubic-bezier(0.2, 0.9, 0.3, 1.3);

		&::before {
			content: '';
			position: absolute;
			inset: -18%;
			border-radius: 50%;
		}
		@media (hover: hover) {
			&:hover:not(:disabled) {
				transform: scale(1.1);
			}
		}
		&:active:not(:disabled) {
			transform: scale(0.92);
		}
		&:disabled {
			opacity: 0.45;
		}
	}
	@keyframes gui-cost-in-plain {
		from {
			opacity: 0;
			transform: scale(0.5);
		}
	}

	/* ---------------------------------------------------------------- bet stepper */
	.bet {
		display: flex;
		align-items: center;
		gap: var(--bet-gap);
	}

	.bet-text {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: var(--bet-min);
		padding-bottom: calc(var(--fs-label) * 0.5);
	}

	.progress {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: max(2px, calc(var(--fs-label) * 0.2));
		border-radius: 99px;
		background: var(--gui-line);
		overflow: hidden;

		i {
			display: block;
			height: 100%;
			min-width: 6%;
			border-radius: inherit;
			background: var(--gui-accent);
			transition: width 160ms ease;
		}
	}

	.chevrons {
		display: flex;
		flex-direction: column;
		gap: calc(var(--u) * 4);
	}

	.step {
		display: grid;
		place-items: center;
		width: var(--step-w);
		height: var(--step-h);
		border-radius: var(--step-radius);
		background: var(--gui-raise);
		transition:
			background-color 120ms ease,
			transform 120ms ease;

		@media (hover: hover) {
			&:hover:not(:disabled) {
				background: var(--gui-raise-hover);
			}
		}
		&:active:not(:disabled) {
			transform: scale(0.92);
		}
		&:disabled {
			opacity: 0.3;
		}
	}

	/* ---------------------------------------------------------------- menu */
	.menu-wrap {
		position: relative;
		flex: none;
	}

	.menu {
		position: absolute;
		left: 0;
		bottom: calc(100% + var(--pop-gap));
		display: flex;
		flex-direction: column;
		min-width: 11em;
		padding: 0.35em;
		border-radius: 0.6em;
		background: var(--gui-bg);
		font-size: var(--fs-menu);
		pointer-events: auto;
		box-shadow: 0 0.6em 1.8em rgba(0, 0, 0, 0.5);
	}

	.item {
		display: flex;
		align-items: center;
		gap: 0.8em;
		padding: 0.7em 0.9em;
		border-radius: 0.4em;
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		text-align: start;
		white-space: nowrap;

		span {
			flex: 1;
		}
		@media (hover: hover) {
			&:hover {
				background: var(--gui-raise);
			}
		}
	}

	/* on / off, as a small switch at the row's end */
	.state {
		position: relative;
		width: 2em;
		height: 1.1em;
		border-radius: 99px;
		background: var(--gui-line);
		transition: background-color 140ms ease;

		&::after {
			content: '';
			position: absolute;
			top: 0.15em;
			left: 0.15em;
			width: 0.8em;
			height: 0.8em;
			border-radius: 50%;
			background: var(--gui-fg);
			transition: transform 140ms ease;
		}
		&.on {
			background: var(--gui-accent);
		}
		&.on::after {
			transform: translateX(0.9em);
		}
	}

	/* ---------------------------------------------------------------- a game's picker (props.picker) */
	.picker {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: calc(var(--seg-h) * 0.12);
		flex: none;
	}

	.segments {
		display: flex;
		gap: calc(var(--seg-h) * 0.06);
		padding: calc(var(--seg-h) * 0.07);
		border-radius: 99px;
		background: var(--gui-raise);
	}

	.segment {
		height: var(--seg-h);
		padding: 0 var(--seg-pad);
		border-radius: 99px;
		font-size: var(--seg-fs);
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		white-space: nowrap;
		color: var(--gui-dim);
		transition:
			background-color 140ms ease,
			color 140ms ease,
			transform 120ms ease;

		@media (hover: hover) {
			&:hover:not(:disabled):not(.on) {
				color: var(--gui-fg);
				background: var(--gui-raise);
			}
		}
		&:active:not(:disabled) {
			transform: scale(0.95);
		}
		&.on {
			background: var(--tone, var(--gui-accent));
			color: var(--ink, var(--gui-on-accent));
			cursor: default;
		}
		&:disabled {
			opacity: 0.3;
		}
	}
	.picker.locked .segment.on {
		cursor: default;
	}

	/* the touch layouts: one button that names the choice */
	.picker-wrap {
		position: relative;
		flex: none;
	}

	.picker-btn {
		width: var(--bonus);
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: calc(var(--fs-label) * 0.15);
		box-shadow: inset 0 calc(var(--u) * -6) 0 var(--tone, var(--gui-accent));

		.picked {
			/* a long choice ("EXTREME", or a longer word in another language) must fit the button's width */
			font-size: min(calc(var(--fs-value) * 0.78), calc(var(--bonus) * 0.88 / (var(--len, 7) * 0.74)));
			font-weight: 800;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			line-height: 1;
			white-space: nowrap;
			color: var(--tone, var(--gui-accent));
		}
	}

	/* centred over its button, over everything else of the bar (Spin, a game's actions row) and solid, so nothing
	   shows through it (Evtim, 2026-12-09: it opened from the button's left edge, half under Spin and see-through
	   over the ANTE / 100 BALLS row: "the pop-up menu should be centered above the risk button and ... on a higher
	   level than the spin button") */
	.picker-list {
		position: absolute;
		z-index: 6;
		left: 50%;
		transform: translateX(-50%);
		bottom: calc(100% + var(--pop-gap));
		display: flex;
		flex-direction: column;
		min-width: 11em;
		padding: 0.35em;
		border-radius: 0.6em;
		background:
			linear-gradient(var(--gui-bg), var(--gui-bg)),
			#14161c;
		font-size: var(--fs-menu);
		pointer-events: auto;
		box-shadow: 0 0.6em 1.8em rgba(0, 0, 0, 0.5);

		.item.on {
			background: var(--gui-raise);
		}
		.dot {
			width: 0.75em;
			height: 0.75em;
			border-radius: 50%;
			background: var(--tone, var(--gui-accent));
			flex: none;
		}
	}

	/* ---------------------------------------------------------------- autoplay panel */
	.auto-panel {
		position: absolute;
		display: flex;
		flex-direction: column;
		gap: 0.55em;
		padding: 1em 1.1em 1.1em;
		border-radius: 0.7em;
		background: var(--gui-bg);
		font-size: var(--fs-panel);
		pointer-events: auto;
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-width: thin;
		scrollbar-color: rgba(255, 255, 255, 0.3) transparent;
		box-shadow: 0 0.6em 1.8em rgba(0, 0, 0, 0.5);

		h2,
		h3 {
			margin: 0;
			font-weight: 700;
			letter-spacing: 0.06em;
			text-transform: uppercase;
		}
		h2 {
			font-size: 1.05em;
		}
		h3 {
			margin-top: 0.35em;
			padding-top: 0.6em;
			border-top: 1px solid var(--gui-line);
			font-size: 0.82em;
			color: var(--gui-accent);
		}
	}

	.chips {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 0.4em;
	}

	.chip {
		padding: 0.5em 0.2em;
		border-radius: 99px;
		background: var(--gui-raise);
		font-size: 0.9em;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		transition: background-color 120ms ease;

		@media (hover: hover) {
			&:hover:not(.on) {
				background: var(--gui-raise-hover);
			}
		}
		&.on {
			background: var(--gui-accent);
			color: var(--gui-on-accent);
		}
	}

	.start {
		margin-top: 0.5em;
		padding: 0.85em 1em;
		border-radius: 0.5em;
		background: var(--gui-accent);
		color: var(--gui-on-accent);
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		transition: filter 120ms ease;

		@media (hover: hover) {
			&:hover:not(:disabled) {
				filter: brightness(1.08);
			}
		}
		&:disabled {
			opacity: 0.4;
		}
	}

	/* ================================================================ row (desktop) */
	[data-mode='row'] {
		--fs-label: calc(var(--u) * 19);
		--fs-value: calc(var(--u) * 29);
		--fs-menu: calc(var(--u) * 21);
		--fs-panel: calc(var(--u) * 21);
		--btn: calc(var(--u) * 74);
		--btn-icon: calc(var(--u) * 40);
		--btn-radius: calc(var(--u) * 12);
		--btn-bg: transparent;
		--spin: calc(var(--u) * 150);
		--bonus: calc(var(--u) * 146);
		--bonus-h: calc(var(--u) * 96); /* the plate's height */
		--bonus-radius: calc(var(--u) * 14); /* and its corners */
		--bonus-line: calc(var(--u) * 3);
		--step-w: calc(var(--u) * 52);
		--step-h: calc(var(--u) * 34);
		--step-icon: calc(var(--u) * 22);
		--step-radius: calc(var(--u) * 7);
		--bet-gap: calc(var(--u) * 16);
		--bet-min: calc(var(--u) * 150);
		--pop-gap: calc(var(--u) * 24);
		--seg-h: calc(var(--u) * 44);
		--seg-fs: calc(var(--u) * 20);
		--seg-pad: calc(var(--u) * 18);

		.row {
			position: absolute;
			left: 50%;
			bottom: calc(var(--u) * 12);
			transform: translateX(-50%);
			display: flex;
			align-items: center;
			gap: calc(var(--u) * 20);
		}

		.plate {
			position: relative;
			display: flex;
			align-items: center;
			gap: calc(var(--u) * 30);
			width: calc(var(--u) * 1230);
			height: calc(var(--u) * 96);
			padding: 0 calc(var(--u) * 16);
			box-sizing: border-box;
			border-radius: calc(var(--u) * 14);
			background: var(--gui-bg);
			pointer-events: auto;
		}

		.readout.balance {
			min-width: calc(var(--u) * 200);
		}

		/* a game's picker makes the plate wider, by a FIXED amount: sized to its content, the plate grew and shrank
		   with the amounts in it (Evtim, 2026-12-08: "The black UI bar changes its width on bigger wins"). 1640
		   units hold an 8-figure balance and win with the picker; the spacer takes up the rest. */
		.plate.wide {
			width: calc(var(--u) * 1640);
		}


		.spacer {
			flex: 1;
		}

		/* Spin rides the plate's top edge */
		.spin-slot {
			position: relative;
			width: var(--spin);
			height: 100%;
			flex: none;
			margin: 0 calc(var(--u) * -8);

			.spin {
				position: absolute;
				left: 0;
				bottom: calc(var(--u) * -2);
			}
		}

		.auto-panel {
			right: 0;
			bottom: calc(100% + var(--u) * 70);
			width: calc(var(--u) * 560);
			max-height: calc(var(--u) * 880);
		}
	}

	/* ================================================================ strip (side + stack) */
	.strip {
		position: absolute;
		/* full bleed: the main layout is narrower than a wide window */
		left: calc(50% - 50vw);
		width: 100vw;
		bottom: 0;
		height: var(--strip);
		background: var(--gui-bg);
		pointer-events: auto;
	}

	.strip-inner {
		position: absolute;
		left: 50%;
		top: 0;
		bottom: 0;
		width: calc(var(--strip-w) * var(--u));
		max-width: 100vw;
		transform: translateX(-50%);
		box-sizing: border-box;
		padding: 0 calc(var(--u) * 28);
		display: grid;
		grid-template-columns: 1fr 1fr auto;
		align-items: center;
		gap: calc(var(--u) * 24);
	}

	/* ================================================================ side (phone landscape, popouts) */
	[data-mode='side'] {
		--fs-label: calc(var(--u) * 30);
		--fs-value: calc(var(--u) * 42);
		--fs-menu: calc(var(--u) * 38);
		--fs-panel: max(calc(var(--u) * 34), 9px);
		--strip: calc(var(--u) * 124);
		--strip-w: 1920;
		--btn: calc(var(--u) * 116);
		--btn-icon: calc(var(--u) * 62);
		--btn-radius: calc(var(--u) * 26);
		--btn-bg: var(--gui-bg);
		--spin: calc(var(--u) * 214);
		--bonus: calc(var(--u) * 164);
		--bonus-h: var(--btn);
		--bonus-radius: var(--btn-radius);
		--bonus-line: calc(var(--u) * 4);
		--step-w: calc(var(--u) * 96);
		--step-h: calc(var(--u) * 88);
		--step-icon: calc(var(--u) * 40);
		--step-radius: calc(var(--u) * 16);
		--bet-gap: calc(var(--u) * 22);
		--bet-min: calc(var(--u) * 190);
		--pop-gap: calc(var(--u) * 20);
		--seg-h: calc(var(--u) * 58);
		--seg-fs: calc(var(--u) * 28);
		--seg-pad: calc(var(--u) * 24);

		.strip-inner {
			grid-template-columns: 1fr 1fr auto;
			padding-right: calc(var(--u) * 40);
		}
		.strip-inner.has-picker {
			grid-template-columns: 1fr 1fr auto auto;
		}

		/* under Turbo in the column: room for his crown, which rises over the tile */
		.bonus-wrap {
			margin-top: calc(var(--u) * 16);
		}

		.column {
			position: absolute;
			right: calc(var(--u) * 28);
			top: 0;
			bottom: var(--strip);
			width: var(--spin);
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: calc(var(--u) * 20);
		}

		/* the menu opens beside the column, not over it */
		.menu {
			left: auto;
			right: calc(100% + var(--pop-gap));
			bottom: auto;
			top: 0;
		}

		.auto-panel {
			right: calc(var(--spin) + var(--u) * 56);
			bottom: calc(var(--strip) + var(--u) * 16);
			width: calc(var(--u) * 900);
			max-height: calc(100dvh - var(--strip) - var(--u) * 40);
			box-sizing: border-box;
		}
	}

	/* ================================================================ stack (portrait, tablet) */
	[data-mode='stack'] {
		--fs-label: calc(var(--u) * 30);
		--fs-value: calc(var(--u) * 42);
		--fs-menu: calc(var(--u) * 40);
		--fs-panel: calc(var(--u) * 36);
		--strip: calc(var(--u) * 132);
		--strip-w: 1080;
		--btn: calc(var(--u) * 132);
		--btn-icon: calc(var(--u) * 68);
		--btn-radius: calc(var(--u) * 30);
		--btn-bg: var(--gui-bg);
		--spin: calc(var(--u) * 236);
		--bonus: calc(var(--u) * 176);
		--bonus-h: var(--btn);
		--bonus-radius: var(--btn-radius);
		--bonus-line: calc(var(--u) * 4);
		--step-w: calc(var(--u) * 96);
		--step-h: calc(var(--u) * 92);
		--step-icon: calc(var(--u) * 42);
		--step-radius: calc(var(--u) * 18);
		--bet-gap: calc(var(--u) * 18);
		--bet-min: calc(var(--u) * 170);
		--pop-gap: calc(var(--u) * 22);

		.deck {
			position: absolute;
			left: 50%;
			bottom: calc(var(--strip) + var(--u) * 26);
			width: calc(var(--u) * 1024);
			max-width: 96vw;
			transform: translateX(-50%);
			display: flex;
			align-items: center;
			justify-content: space-between;
		}

		/* a game's actions (props.actions): as wide as the deck, over its SIDE buttons (they are lower than Spin, so the
		   actions stand either side of Spin's top and take less height than a row of their own over it) */
		.deck-actions {
			position: absolute;
			left: 50%;
			bottom: calc(var(--strip) + var(--u) * 26 + var(--spin) / 2 + var(--btn) / 2 + var(--u) * 14);
			width: calc(var(--u) * 1024);
			max-width: 96vw;
			transform: translateX(-50%);
			display: flex;
			justify-content: center;
		}

		.deck-side {
			display: flex;
			align-items: center;
			gap: calc(var(--u) * 26);
			/* both sides the same width, so Spin stays in the middle */
			width: calc(var(--btn) + var(--bonus) + var(--u) * 26);

			&:last-child {
				justify-content: flex-end;
			}
		}

		.auto-panel {
			left: 50%;
			bottom: calc(var(--strip) + var(--spin) + var(--u) * 60);
			width: calc(var(--u) * 1000);
			max-width: 94vw;
			max-height: calc(100dvh - var(--strip) - var(--spin) - var(--u) * 100);
			transform: translateX(-50%);
			box-sizing: border-box;
		}
	}
	/* ================================================================ rail (props.rail: desktop + phone landscape) */
	.main.gone {
		display: none;
	}

	/* RAIL_W + RAIL_MARGIN: a game's stage keeps that many units free at the right (Christmas Plinko stateGame) */
	[data-mode='rail'] {
		--rail-w: calc(var(--u) * 420);
		--rail-margin: calc(var(--u) * 14);
		--fs-label: calc(var(--u) * 21);
		--fs-value: calc(var(--u) * 33);
		--fs-menu: calc(var(--u) * 22);
		--fs-panel: calc(var(--u) * 22);
		--btn: calc(var(--u) * 84);
		--btn-icon: calc(var(--u) * 44);
		--btn-radius: calc(var(--u) * 14);
		--btn-bg: var(--gui-raise);
		--spin: calc(var(--u) * 170);
		--bonus: calc(var(--u) * 110);
		--bonus-h: var(--btn);
		--bonus-radius: var(--btn-radius);
		--bonus-line: calc(var(--u) * 3);
		--step-w: calc(var(--u) * 66);
		--step-h: calc(var(--u) * 60);
		--step-icon: calc(var(--u) * 28);
		--step-radius: calc(var(--u) * 12);
		--bet-gap: calc(var(--u) * 14);
		--bet-min: calc(var(--u) * 170);
		--pop-gap: calc(var(--u) * 18);
		--seg-h: calc(var(--u) * 50);
		--seg-fs: calc(var(--u) * 20);
		--seg-pad: calc(var(--u) * 15);
		--rail-gap: calc(var(--u) * 30);

		.rail {
			position: absolute;
			top: var(--rail-margin);
			bottom: var(--rail-margin);
			right: var(--rail-margin);
			width: var(--rail-w);
			box-sizing: border-box;
			--rail-pad: calc(var(--u) * 18);
			padding: calc(var(--u) * 22) var(--rail-pad);
			border-radius: calc(var(--u) * 18);
			background: var(--gui-bg);
			pointer-events: auto;
			/* two equal outer bands round the Spin row: Spin is at the column's exact middle */
			display: grid;
			grid-template-rows: minmax(0, 1fr) auto minmax(0, 1fr);
			row-gap: var(--rail-gap);
		}

		/* phone landscape and Stake's popouts: the touch sizes */
		.rail.touch {
			--rail-w: calc(var(--u) * 500);
			--fs-label: calc(var(--u) * 30);
			--fs-value: calc(var(--u) * 42);
			--fs-menu: calc(var(--u) * 38);
			--fs-panel: max(calc(var(--u) * 34), 9px);
			--btn: calc(var(--u) * 112);
			--btn-icon: calc(var(--u) * 60);
			--btn-radius: calc(var(--u) * 24);
			--spin: calc(var(--u) * 210);
			--bonus: calc(var(--u) * 140);
			--step-w: calc(var(--u) * 92);
			--step-h: calc(var(--u) * 84);
			--step-icon: calc(var(--u) * 40);
			--step-radius: calc(var(--u) * 16);
			--bet-min: calc(var(--u) * 190);
			--seg-h: calc(var(--u) * 62);
			--seg-fs: calc(var(--u) * 26);
			--seg-pad: calc(var(--u) * 18);
			--rail-gap: calc(var(--u) * 16);
			--rail-pad: calc(var(--u) * 16);
			padding: calc(var(--u) * 20) var(--rail-pad);
		}

		/* the upper band: the menu at the top edge, the game's panel down by the Spin row */
		.rail-head,
		.rail-foot {
			min-height: 0;
			display: flex;
			flex-direction: column;
			align-items: stretch;
			justify-content: space-between;
			gap: var(--rail-gap);
		}

		/* the bonus button (if any) in the left corner, WIN centred on the column, the menu in the right */
		.rail-top {
			display: grid;
			grid-template-columns: 1fr auto 1fr;
			align-items: center;
		}
		.rail-corner {
			display: flex;
			justify-self: start;
		}
		.rail-corner.end {
			justify-self: end;
		}
		/* the room between the corners, ~0.6em a character: a long amount shrinks instead of running under the menu */
		.readout.fit .value {
			font-size: min(var(--fs-value), calc((var(--rail-w) - var(--btn) * 2 - var(--u) * 70) / (var(--len) * 0.6)));
		}
		/* the menu opens LEFT OF THE COLUMN beside its button (positioned on the row), not over the column */
		.rail-top {
			position: relative;
		}
		.rail-corner .menu-wrap {
			position: static;
		}

		.rail-spin {
			display: flex;
			align-items: center;
			justify-content: center;
			gap: calc(var(--u) * 14);
		}

		/* the picker's words shrink to the column's width (three long words in another language ran out of it:
		   Russian БАЗОВЫЙ / ВЫСОКИЙ / ЭКСТРИМ, 2026-12-09); the English ones keep their size */
		.segment {
			font-size: min(
				var(--seg-fs),
				calc((var(--rail-w) - var(--rail-pad) * 2 - var(--n, 3) * var(--seg-pad) * 2 - var(--seg-h) * 0.4) / (var(--chars, 15) * 0.82))
			);
		}

		/* the lower band, from Spin down: the picker, the bet, BALANCE */
		.rail-foot {
			align-items: center;
			gap: calc(var(--rail-gap) * 0.8);
		}
		.rail.touch .rail-foot {
			gap: calc(var(--u) * 8);
		}

		.bet.flank {
			align-self: stretch;
			justify-content: space-between;
		}

		.step {
			width: var(--step-w);
			height: var(--step-h);
		}

		/* the menu opens to the left of the column, level with its button's row */
		.menu {
			left: auto;
			right: calc(100% + var(--pop-gap) + var(--rail-pad));
			bottom: auto;
			top: 0;
		}

		.auto-panel {
			right: calc(100% + var(--pop-gap));
			bottom: 0;
			width: calc(var(--u) * 620);
			max-height: calc(100dvh - var(--rail-margin) * 2);
			box-sizing: border-box;
		}
		.rail.touch .auto-panel {
			width: calc(var(--u) * 900);
		}
	}
</style>
