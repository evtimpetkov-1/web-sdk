<script lang="ts" module>
	import type { WinLevelData } from '../game/winLevelMap';

	export type EmitterEventWin =
		| { type: 'winShow' }
		| { type: 'winHide' }
		| {
				type: 'winUpdate';
				amount: number;
				winLevelData: WinLevelData;
				/** the count's figure has landed (or was skipped to): its sounds end (setWin) */
				oncountend?: () => void;
		  };
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { backOut } from 'svelte/easing';

	import { Container, Rectangle, Sprite, SpineProvider, SpineTrack } from 'pixi-svelte';
	import { FadeContainer, WinCountUpProvider } from 'components-pixi';
	import { waitForResolve, waitForTimeout } from 'utils-shared/wait';
	import { bookEventAmountToWinCurrencyString } from 'utils-shared/amount';
	import { CanvasSizeRectangle, MainContainer } from 'components-layout';
	import { stateBetDerived } from 'state-shared';
	import { OnMount } from 'components-shared';

	import WinCoins from './WinCoins.svelte';
	import WinAnimation, { WIN_TIERS, type WinTier } from './WinAnimation.svelte';
	import PressToContinue from './PressToContinue.svelte';
	import Lettering from './Lettering.svelte';
	import { drawnOrder } from '../i18n/format';
	import { SYMBOL_SIZE } from '../game/constants';
	import { getContext } from '../game/context';
	import { reachesTotalBet } from '../game/utils';

	const context = getContext();

	/**
	 * Big wins climb the title tiers as the count-up progresses: the count-up is
	 * split evenly between the tiers up to the level's own (winLevelMap.tier), so
	 * an epic win shows BIG for the first third, MEGA for the second and EPIC for
	 * the last. Skipping the count-up jumps to the top tier; WinAnimation then
	 * plays the upgrades back to back.
	 */
	const tierAt = (countUpAmount: number): WinTier => {
		const top = winLevelData?.tier ?? 'big';
		const steps = WIN_TIERS.indexOf(top) + 1;
		const progress = amount > 0 ? countUpAmount / amount : 1;
		return WIN_TIERS[Math.min(steps - 1, Math.floor(progress * steps))];
	};

	/**
	 * The amounts are drawn in the game's lettering (Lettering.svelte).
	 * Wins are formatted with the WIN string, not the balance one — payouts are
	 * multiples of 0.1x, so sub-$0.10 bets pay in thousandths and two decimals
	 * rendered them as $0.00 (Stake raised this against Kraken's shipped build).
	 */
	// the final figure stays up this long before the box leaves (a press skips it); half that in turbo
	const FINAL_AMOUNT_HOLD_MS = 2000;
	// Turbo runs the whole presentation faster: the count-up, the hold on its figure and the titles (WinAnimation)
	// take the game's turbo speed, 2x (Evtim, 2026-12-07: "big win celebration can be faster on turbo right now the
	// tickup is not affected by the turbo"). Read when a win starts, so a turbo switched mid-count waits for the next
	const speed = () => stateBetDerived.timeScale();
	// ...but a press closes the box only once the final figure has been up this long:
	// a held Space or a spammed spin button are presses too, and in turbo the amount
	// was gone the moment the count was skipped (Evtim, 2026-10-26)
	const MIN_FINAL_AMOUNT_MS = 600;

	/**
	 * Readability of the (non-big) winbox: its stone glyphs share the royals'
	 * look, so on a board of low symbols the amount melted into them. The reel
	 * window dims, the amount sits on a soft black ellipse (phWinShadow), and
	 * it pops in with an overshoot instead of just fading up.
	 */
	const WIN_DIM_ALPHA = 0.45;
	// a big win's block: this share of the room's height below the room's middle
	const BIG_WIN_DROP = 0.03;
	const POP_FROM = 0.4;
	const POP_MS = 420;
	const popScale = new Tween(1);
	const board = $derived(context.stateGameDerived.boardLayout());

	/**
	 * The title rig's page (4096 x 2048) is uploaded to the GPU on its first draw, and
	 * that draw would be the first frame of BIG WIN (a stall of several frames: see
	 * Prewarm.svelte). So the rig is drawn once, far off the screen, while the game
	 * opens, and then taken away again.
	 */
	let warming = $state(true);
	onMount(() => {
		const timer = setTimeout(() => (warming = false), 1500);
		return () => clearTimeout(timer);
	});

	let show = $state(false);
	let amount = $state(0);
	let winLevelData = $state<WinLevelData>();
	let oncomplete = $state(() => {});
	let oncountend = () => {};
	/** big wins: set once the count-up is done (or the player presses) — the titles play out, then oncomplete */
	let requestExitAnimation = $state(false);
	/** bumped per win so each big win gets a fresh WinAnimation (its phases are one-way) */
	let winRun = $state(0);
	/** when the final figure landed (count-up done or skipped) */
	let finalShownAt = 0;
	let closeQueued = false;

	const close = (isBigWin: boolean) => {
		// big wins: the titles play out first (onexit -> oncomplete)
		if (isBigWin) requestExitAnimation = true;
		else oncomplete();
	};
	// a press after the final figure: close now, or once it has been up MIN_FINAL_AMOUNT_MS
	const closeOnPress = async (isBigWin: boolean) => {
		if (closeQueued) return;
		closeQueued = true;
		const run = winRun;
		const remaining = MIN_FINAL_AMOUNT_MS - (performance.now() - finalShownAt);
		if (remaining > 0) await waitForTimeout(remaining);
		closeQueued = false;
		if (run === winRun) close(isBigWin);
	};

	context.eventEmitter.subscribeOnMount({
		winShow: () => (show = true),
		winHide: () => (show = false),
		winUpdate: async (emitterEvent) => {
			requestExitAnimation = false;
			winRun += 1;
			closeQueued = false;
			// until this win's figure lands, a stray press waits the full minimum
			finalShownAt = performance.now();
			oncountend = emitterEvent.oncountend ?? (() => {});
			amount = emitterEvent.amount;
			winLevelData = emitterEvent.winLevelData;
			popScale.set(POP_FROM, { duration: 0 });
			popScale.set(1, { duration: POP_MS, easing: backOut });
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
	});
</script>

{#if warming}
	<Container x={-20000} y={-20000}>
		<SpineProvider key="phBigwin" width={8}>
			<SpineTrack trackIndex={0} animationName="epic_idle" />
		</SpineProvider>
	</Container>
{/if}

<!-- no coins for a win below the total bet (Evtim, 2026-10-24) -->
{#snippet shower(emit: boolean)}
	{#if reachesTotalBet(amount)}
		<WinCoins {emit} levelAlias={winLevelData?.alias} />
	{/if}
{/snippet}

<FadeContainer {show}>
	{#if winLevelData}
		{@const isBigWin = winLevelData.type === 'big'}
		{@const duration = winLevelData.presentDuration / speed()}
		<WinCountUpProvider {amount} {duration} oncomplete={() => (finalShownAt = performance.now())}>
			{#snippet children({ countUpAmount, startCountUp, finishCountUp, countUpCompleted })}
				{#if isBigWin}
					<!-- dark enough for the additive rays to read; the board stays faintly visible -->
					<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.7} />
				{/if}

				<OnMount
					onmount={async () => {
						const run = winRun;
						await startCountUp();
						// the final figure lands (or was skipped to): the tickup ends on its hit,
						// the shower stops and a big win's bed fades back into the game's music
						if (run === winRun) oncountend();
						await waitForTimeout(FINAL_AMOUNT_HOLD_MS / speed());
						// skipped by a press meanwhile: this timer must not close a later win
						if (run !== winRun) return;
						close(isBigWin);
					}}
				/>

				<!-- a big win: the shower falls BEHIND the title, so BIG / MEGA / EPIC WIN and the
				     amount stay readable (the rig throws its own few pieces in front) -->
				{#if isBigWin}
					{@render shower(!countUpCompleted)}
				{/if}

				<MainContainer>
					<!-- a big win is centred on the SCREEN, sideways: with the multiplier reel out, the board stands left
					     of the middle and the title stood there with it (Evtim, 2026-12-02: "big win is not centered").
					     The small win box stays on the board it dims -->
					<!-- ... and upright it stands in the middle of the room between the screen's top and the UI, a touch
					     below it because the title over the block's centre is taller than the amount under it. It used to
					     stand on the board's centre, which in free spins put the amount on the bar (Evtim, 2026-12-02:
					     "the amount in the big wins is kind of too close to the UI it needs to go up a bit") -->
					{@const now = context.stateGameDerived.boardLayout()}
					<Container
						x={isBigWin ? context.stateLayoutDerived.mainLayout().width / 2 : now.x}
						y={isBigWin ? (now.view.top + now.uiTop) / 2 + (now.uiTop - now.view.top) * BIG_WIN_DROP : now.y}
					>
						{#if isBigWin}
							{#key winRun}
								<WinAnimation
									tier={tierAt(countUpAmount)}
									requestExit={requestExitAnimation}
									onexit={() => oncomplete()}
								>
									<!-- under the title, in the game's lettering; it never runs wider than EPIC WIN -->
									{#snippet children({ amountMaxWidth, amountSize })}
										<Lettering
											text={drawnOrder(bookEventAmountToWinCurrencyString(countUpAmount))}
											look="orange"
											size={amountSize}
											maxWidth={amountMaxWidth}
										/>
									{/snippet}
								</WinAnimation>
							{/key}
						{:else}
							<!-- board-local sizes: the board group is scaled up in portrait -->
							<Container scale={board.scale}>
								<Rectangle
									anchor={0.5}
									width={board.width}
									height={board.height}
									backgroundColor={0x000000}
									backgroundAlpha={WIN_DIM_ALPHA}
								/>
								<Container scale={popScale.current}>
									<Sprite
										key="phWinShadow"
										anchor={0.5}
										width={board.width * 1.05}
										height={SYMBOL_SIZE * 2}
									/>
									<!-- held inside the reel window, on the shadow -->
									<Lettering
										text={drawnOrder(bookEventAmountToWinCurrencyString(countUpAmount))}
										look="orange"
										size={SYMBOL_SIZE * 0.8}
										maxWidth={board.width * 0.92}
									/>
								</Container>
							</Container>
						{/if}
					</Container>
				</MainContainer>

				<!-- an ordinary win: the loot falls in front of the dimmed board and the amount -->
				{#if !isBigWin}
					{@render shower(!countUpCompleted)}
				{/if}

				<!-- tap anywhere still skips the count-up / closes the box, but no
				     prompt: it read as clutter over a counting win -->
				<PressToContinue
					showText={false}
					onpress={() => {
						if (!countUpCompleted) finishCountUp();
						else closeOnPress(isBigWin);
					}}
				/>
			{/snippet}
		</WinCountUpProvider>
	{/if}
</FadeContainer>
