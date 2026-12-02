<script lang="ts">
	import { Container, Text } from 'pixi-svelte';

	import { counterText } from '../game/textStyles';
	import { counterAmountOffset } from '../game/stateGame.svelte';

	/**
	 * A counter on the frame's bottom steel: its WORDS and its AMOUNT as two texts laid side by side and
	 * centred on (x, y) as one line. Only the amount takes `bump` (Evtim, 2026-12-02: "I want only the
	 * running total amount to do this and be scaled up further. The total win text should remain static,
	 * we are bumping only the amount"): it swells about its own middle, the words do not move.
	 * The line shrinks as one to stay inside `maxWidth`.
	 */
	type Props = {
		id: 'win' | 'total';
		x: number;
		y: number;
		label: string;
		amount: string;
		size: number;
		maxWidth: number;
		/** the amount's scale: 1 at rest */
		bump?: number;
	};
	const props: Props = $props();

	let label = $state({ width: 0, height: 0 });
	let amount = $state({ width: 0, height: 0 });
	const style = $derived(counterText(props.size));
	const gap = $derived(props.size * 0.28);
	const total = $derived(label.width + gap + amount.width);
	const fit = $derived(Math.min(1, props.maxWidth / (total || 1)));
	// the amount's middle, from the line's centre
	const amountX = $derived((-total / 2 + label.width + gap + amount.width / 2) * fit);
	$effect(() => {
		counterAmountOffset[props.id] = amountX;
	});
</script>

<Container x={props.x} y={props.y}>
	<Text anchor={{ x: 1, y: 0.5 }} x={(-total / 2 + label.width) * fit} text={props.label} {style} scale={fit} onresize={(sizes) => (label = sizes)} />
	<Container x={amountX} scale={props.bump ?? 1}>
		<Text anchor={0.5} text={props.amount} {style} scale={fit} onresize={(sizes) => (amount = sizes)} />
	</Container>
</Container>
