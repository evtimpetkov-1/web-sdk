<script lang="ts">
	/**
	 * A plain intro until the game has its feature panels: Evtim's CHRISTMAS PLINKO marquee, the snowball,
	 * and a press to start (the user gesture browsers want before audio).
	 */
	import { Container, Rectangle, Sprite, Text } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { LOGO } from '../game/constants';
	import { promptText } from '../game/textStyles';

	type Props = { onstart: () => void };
	const props: Props = $props();

	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const logoW = $derived(Math.min(canvas.width * 0.8, canvas.height * 1.3, 1000));
	let started = false;
	const start = () => {
		if (started) return;
		started = true;
		props.onstart();
	};
</script>

<Container eventMode="static" cursor="pointer" onpointerup={start}>
	<Rectangle {...canvas} backgroundColor={0x000000} alpha={0.4} />
	<Sprite key="pkLogo" anchor={0.5} x={canvas.width / 2} y={canvas.height * 0.4} width={logoW} height={logoW / LOGO.ratio} />
	<Sprite key="pkSnowball" anchor={0.5} x={canvas.width / 2} y={canvas.height * 0.4 + logoW / LOGO.ratio * 0.75} width={logoW * 0.1} height={logoW * 0.1} />
	<Text anchor={0.5} x={canvas.width / 2} y={canvas.height * 0.82} text={context.i18nDerived.pressToContinue()} style={promptText(Math.max(16, logoW * 0.032))} />
</Container>
