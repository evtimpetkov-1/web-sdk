import { Cache } from 'pixi.js';

/**
 * Whether a loaded bitmap font has every character of a text. Pixi draws a
 * character the font lacks as a blank space, so a painted win face packed
 * without '₪' would show " 10.00" for a shekel win (ResponsiveAmountText then
 * draws the amount as plain text instead). A font that is not loaded yet
 * answers yes.
 */
export const bitmapFontCanDraw = (fontFamily: string, text: string) => {
	const key = `${fontFamily}-bitmap`;
	if (!Cache.has(key)) return true;
	const chars = (Cache.get(key) as { chars?: Record<string, unknown> })?.chars;
	return !chars || [...text].every((char) => char in chars);
};
