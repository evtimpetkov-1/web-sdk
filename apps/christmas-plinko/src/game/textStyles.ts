import type { TextStyleOptions } from 'pixi.js';

/**
 * Christmas plinko: Inter (self-hosted, static/fonts) everywhere until the game's own
 * lettering is chosen with its logo. The copied Dynamite Gulch faces (Rye, Black Ops One)
 * were removed with its art.
 */
export const displayFont = () => 'Inter, sans-serif';

export const titleText = (fontSize: number): TextStyleOptions => ({
	fontFamily: 'Inter',
	fontWeight: '700',
	fontSize,
	fill: 0xfff4dc,
	letterSpacing: 2,
	stroke: { color: 0x0b1324, width: Math.max(2, fontSize * 0.08) },
	dropShadow: { color: 0x000000, alpha: 0.6, blur: 6, distance: 3, angle: Math.PI / 2 },
});

export const promptText = (fontSize: number): TextStyleOptions => ({
	fontFamily: 'Inter',
	fontWeight: '700',
	fontSize,
	fill: 0xffd27a,
	letterSpacing: 3,
});
