<script lang="ts" module>
	export type EmitterEventFreeSpinCounter =
		| { type: 'freeSpinCounterShow' }
		| { type: 'freeSpinCounterHide' }
		/** `pop`: the line punches up as it changes (a retrigger's extra spins) */
		/** `left`: the spins still to be played (the count inside Spin); a new `total` without it adds the difference (a retrigger) */
		| { type: 'freeSpinCounterUpdate'; current?: number; total?: number; left?: number; pop?: boolean };
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut, cubicOut } from 'svelte/easing';

	import { Container } from 'pixi-svelte';
	import { FadeContainer, ResponsiveText } from 'components-pixi';

	import BoardContainer from './BoardContainer.svelte';
	import { getContext } from '../game/context';
	import { freeSpinsOnFrame } from '../game/stateGame.svelte';
	import { counterText } from '../game/textStyles';
	import { i18nDerived } from '../i18n/i18nDerived';

	/**
	 * FREE SPINS n / total: one line in the left half of the frame's bottom steel
	 * (stateGame counterLine), mirrored by TOTAL WIN on the right (FreeSpinTotalWin).
	 * Since 2026-12-03 the counter is INSIDE THE SPIN BUTTON as the spins left (Evtim: "I want the free spins
	 * counter for the free spins left embedded in the spin button"; constants.ts FS_COUNTER): this component
	 * keeps the count and hands it to the generic bar through stateGame.freeSpinsLeft (Game.svelte), and draws
	 * its line on the frame only when freeSpinsOnFrame() says so (the old place, or a replay, which has no bar).
	 */
	const context = getContext();
	const line = $derived(context.stateGameDerived.counterLine());

	let show = $state(false);
	let current = $state(0);
	let total = $state(0);
	let left = $state(0);
	const pop = new Tween(1);
	$effect(() => {
		context.stateGame.freeSpinsLeft = show ? left : undefined;
	});

	context.eventEmitter.subscribeOnMount({
		freeSpinCounterShow: () => (show = true),
		freeSpinCounterHide: () => (show = false),
		freeSpinCounterUpdate: (emitterEvent) => {
			if (emitterEvent.current !== undefined) current = emitterEvent.current;
			if (emitterEvent.left !== undefined) left = emitterEvent.left;
			else if (emitterEvent.total !== undefined) left = Math.max(0, left + emitterEvent.total - total);
			if (emitterEvent.total !== undefined) total = emitterEvent.total;
			if (emitterEvent.pop) {
				pop
					.set(1.4, { duration: 110, easing: cubicOut })
					.then(() => pop.set(1, { duration: 320, easing: backOut }));
			}
		},
	});
</script>

<FadeContainer show={show && freeSpinsOnFrame()}>
	<BoardContainer>
		<Container x={line.free} y={line.y} scale={pop.current}>
			<ResponsiveText
				anchor={{ x: 0.5, y: 0.5 }}
				maxWidth={line.maxWidth}
				text={`${i18nDerived.freeSpins()} ${current} / ${total}`}
				style={counterText(line.size)}
			/>
		</Container>
	</BoardContainer>
</FadeContainer>
