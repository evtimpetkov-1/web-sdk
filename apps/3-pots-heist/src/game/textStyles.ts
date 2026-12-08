import type { TextStyleOptions } from 'pixi.js';
import { stateUrlDerived } from 'state-shared';

/**
 * The display face (Alfa Slab One: intro and shop titles, rules headings, the bar's
 * captions) for the player's language, as a font-family list for Pixi and CSS.
 * Alfa Slab One is Latin-only and lacks Polish, Turkish and Vietnamese letters
 * (ą ę ś ż, ğ ş İ, ơ ư ạ ...): a missing glyph falls back on its own, so one
 * word would mix two faces. Those languages take Black Ops One, which has them.
 * Scripts neither face covers (Cyrillic, CJK, Arabic, Devanagari) fall back
 * whole, to Inter or the system sans. Social mode is English.
 */
const BLACK_OPS_LANGUAGES = ['pl', 'tr', 'vi'];
export const displayFont = () =>
	!stateUrlDerived.social() && BLACK_OPS_LANGUAGES.includes(stateUrlDerived.lang())
		? "'Black Ops One', Inter, sans-serif"
		: 'Alfa Slab One, Inter, sans-serif';

/**
 * Pixi Text styles for the in-game counters and amounts (Evtim's spec,
 * 2026-09-08): Black Ops One (self-hosted, static/fonts), a 3px black stroke
 * and a 7px black outer glow at full opacity — Pixi has no glow, so it is an
 * undisplaced, fully opaque, blurred drop shadow. Sizes are in world units,
 * which is roughly 1:1 with desktop pixels, so the stroke and glow read as
 * specified there and scale with the layout elsewhere. Black Ops One is
 * Latin-only: the stack falls back per glyph for Cyrillic, Arabic, Devanagari
 * and CJK labels.
 */
// a new list per style: Pixi quotes the names of a fontFamily array in place
const blackOps = () => ['Black Ops One', 'Inter', 'sans-serif'];
/**
 * The game's lettering face (Poppins Black Italic: the counters, the prompts, every Lettering) for the player's
 * language. The self-hosted Poppins is Latin and Latin Extended: it has every letter of da de es fi fr id pl pt
 * tr, but not Vietnamese's (ơ ư ạ ...), and a missing glyph falls back on its own, so one word would mix two
 * faces. Vietnamese takes Alfa Slab One, which has them all (checked 2026-12-03 with fontTools, when the
 * translations were written). Scripts neither covers (Cyrillic, CJK, Arabic, Devanagari) fall back whole, to
 * the system sans. Social mode is English.
 */
const letteringFont = () =>
	!stateUrlDerived.social() && stateUrlDerived.lang() === 'vi' ? ['Alfa Slab One', 'Inter', 'sans-serif'] : ['Poppins', 'Inter', 'sans-serif'];
const OUTLINE = {
	align: 'center',
	stroke: { color: '#000000', width: 3 },
	dropShadow: { color: '#000000', alpha: 1, blur: 7, distance: 0, angle: 0 },
} as const satisfies TextStyleOptions;

/** FREE SPINS / TOTAL WIN counters above the reels, label and value alike. */
/**
 * Pixi centres a Text's line box (the actual ascent of "|ÉqÅM" to the descent
 * of 'q'), and Black Ops One's capitals sit this share of the font size below
 * that box's middle: subtract size x this to centre caps on a point.
 */
export const BLACK_OPS_CAP_OFFSET = 0.04;

export const counterText = (fontSize: number): TextStyleOptions => ({
	// the game's lettering (Poppins Black Italic): the logo's gold with the art's ink line
	fontFamily: letteringFont(),
	fontStyle: 'italic',
	fontWeight: '900',
	align: 'center',
	fill: '#ffc21a',
	fontSize,
	stroke: { color: '#1a1008', width: Math.max(2, Math.round(fontSize * 0.2)), join: 'round' },
});

/**
 * "Press anywhere to continue" (loading screen, free-spins intro/outro, big
 * win): the counters' voice.
 */
export const promptText = (fontSize: number): TextStyleOptions => ({
	// the game's lettering (Poppins Black Italic), cream with the art's ink line
	fontFamily: letteringFont(),
	fontStyle: 'italic',
	fontWeight: '900',
	align: 'center',
	fill: '#fff0c8',
	fontSize,
	stroke: { color: '#1a1008', width: Math.round(fontSize * 0.16), join: 'round' },
	dropShadow: { color: '#000000', alpha: 0.9, blur: 6, distance: 3, angle: Math.PI / 2 },
});

/**
 * Baked English title art redrawn as text in the other languages (Kraken's
 * pattern: English and social draw the art): the FS popup's CONGRATULATIONS! /
 * YOU WON / TOTAL WIN (stone letters), the FREE SPINS word (yellow). Black Ops
 * One is the nearest face to the art's riveted block letters; flat fills, as
 * reviewers read gradients as an AI tell.
 */
export const artTitleText = (
	fontSize: number,
	fill: string,
	stroke: string,
): TextStyleOptions => ({
	fontFamily: blackOps(),
	align: 'center',
	fill,
	fontSize,
	stroke: { color: stroke, width: Math.round(fontSize * 0.08) },
	dropShadow: { color: '#000000', alpha: 0.8, blur: 10, distance: 5, angle: Math.PI / 2 },
});
export const ART_STONE = '#ebe4d8';
export const ART_YELLOW = '#ffbe1e';
export const ART_RED = '#e2382a';

/** The intro's WIN UP TO banner as text: the art's acid green, in the display face. */
export const winUpToText = (fontSize: number): TextStyleOptions => ({
	fontFamily: displayFont(),
	align: 'center',
	fill: '#f2b53a',
	fontSize,
	letterSpacing: 1,
	stroke: { color: '#1b0d24', width: Math.round(fontSize * 0.08) },
	dropShadow: { color: '#000000', alpha: 0.8, blur: 8, distance: 4, angle: Math.PI / 2 },
});

/** The cascade win amounts that float up over the paid symbols. */
export const cascadeWinText = (fontSize: number): TextStyleOptions => ({
	...OUTLINE,
	fontFamily: blackOps(),
	fill: '#f5d27a',
	fontSize,
});

/**
 * A Coin's value on its face: cream digits in the display face with a heavy dark
 * outline, the symbols' own ink line, so they read over the gold and the crown.
 */
export const coinValueText = (fontSize: number): TextStyleOptions => ({
	fontFamily: ['Alfa Slab One', 'Inter', 'sans-serif'],
	align: 'center',
	fill: '#fff3cf',
	fontSize,
	stroke: { color: '#231204', width: Math.round(fontSize * 0.2), join: 'round' },
});

/**
 * The game's lettering (Lettering.svelte): Poppins Black Italic, self-hosted (Latin and
 * Latin Extended; other scripts fall back to Inter bold), a flat fill, the art's dark
 * outline and a short hard shadow down-right, as on Evtim's intro and popup art.
 */
const LETTER_INK = '#1a1008';
export const LETTERING = {
	/** cream, as YOU WON and the intro's small print */
	cream: { fill: '#fff0c8', stroke: LETTER_INK },
	/** the logo's gold-orange, as the pot titles */
	gold: { fill: '#ffc21a', stroke: LETTER_INK },
	/** dark ink with no outline, for the yellow swash and the tan plates */
	ink: { fill: '#22140a', stroke: null },
	/** the free spins count and the big figures: orange */
	orange: { fill: '#ff9a14', stroke: LETTER_INK },
	/** white with the ink line: the free spins outro's total (Evtim, 2026-12-02: "better white - not orange") */
	white: { fill: '#ffffff', stroke: LETTER_INK },
} as const;
export type LetteringLook = keyof typeof LETTERING;
export const letteringText = (fontSize: number, look: LetteringLook, wordWrapWidth?: number): TextStyleOptions => {
	const { fill, stroke } = LETTERING[look];
	return {
		fontFamily: letteringFont(),
		fontStyle: 'italic',
		fontWeight: '900',
		align: 'center',
		fill,
		fontSize,
		lineHeight: fontSize * 1.02,
		...(wordWrapWidth ? { wordWrap: true, wordWrapWidth } : {}),
		...(stroke
			? {
					stroke: { color: stroke, width: Math.round(fontSize * 0.16), join: 'round' },
					dropShadow: { color: stroke, alpha: 1, blur: 0, distance: fontSize * 0.07, angle: Math.PI / 3 },
				}
			: {}),
	};
};
