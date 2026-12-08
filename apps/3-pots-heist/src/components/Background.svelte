<script lang="ts">
	import { Container, Rectangle, Sprite } from 'pixi-svelte';
	import { FadeContainer } from 'components-pixi';

	import { getContext } from '../game/context';
	import { sceneCover } from '../game/scene';
	import SceneLife from './SceneLife.svelte';
	import { SCENE_ZOOM } from '../game/stateGame.svelte';

	/**
	 * The scene, cover-fitted to the canvas about its centre: the vault corridor
	 * (background/background.png) in the base game, the vault itself (fs_bg) in free
	 * spins. The free-spins painting fades in over the corridor on gameType, which flips
	 * behind the closed curtains, so the fade is only seen on a reload inside the feature.
	 * On an upright screen each scene shows its portrait cut (game/scene.ts).
	 * SceneLife lays the scene's moving light over the painting (lamps, glints, dust, the floor's shimmer).
	 */
	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const base = $derived(sceneCover('base', canvas));
	const free = $derived(sceneCover('free', canvas));
	// no zoom while the intro is up (the board has no layout to lean in on yet)
	const zoom = $derived(context.stateGameDerived.zoomOn(SCENE_ZOOM.scene));
	// (the painting does not move: a slow drift of it in free spins was built and turned down the same day,
	// Evtim, 2026-12-03: "background is moving - i dont want that")
</script>

<Rectangle {...canvas} backgroundColor={0x000000} zIndex={-3} />
<!-- the scene takes a part of the camera's lean-in (sceneZoom), about the same point as the board -->
<Container zIndex={-2} x={zoom.focus.x * (1 - zoom.scale)} y={zoom.focus.y * (1 - zoom.scale)} scale={zoom.scale}>
	<!-- the two paintings in a container of their own that stays: the free-spins painting is mounted when it fades
	     in, and a child mounted late is appended at the END of its parent. Directly beside SceneLife it was drawn
	     OVER the scene's light and particles, so in free spins none of them ever showed (found 2026-12-03) -->
	<Container>
		<Sprite key={base.key} anchor={0.5} x={canvas.width / 2} y={canvas.height / 2} width={base.width} height={base.height} />
		<FadeContainer show={context.stateGame.gameType === 'freegame'}>
			<Sprite key={free.key} anchor={0.5} x={canvas.width / 2} y={canvas.height / 2} width={free.width} height={free.height} />
		</FadeContainer>
	</Container>
	<!-- the scene's light and dust, over whichever painting is up -->
	<SceneLife />
</Container>
