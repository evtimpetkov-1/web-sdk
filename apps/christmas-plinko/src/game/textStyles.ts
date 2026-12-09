import type { TextStyleOptions } from 'pixi.js';

/**
 * Christmas plinko: Inter (self-hosted, static/fonts) for figures and small labels; LILITA ONE (OFL, self-hosted) is
 * the display face, close to the logo's PLINKO lettering (Evtim, 2026-12-09, of the intro in Inter: "too basic
 * fonts"). It is Latin only: a text in another script falls back to Inter.
 */
export const DISPLAY_FACE = 'Lilita One';
/**
 * The languages Lilita One can draw whole (Latin-1 letters; checked by tools/i18n-check/check-christmas-plinko.mjs).
 * Every other language draws those texts in Inter bold (and its own system face where Inter has no letters: ru, ja,
 * zh, ko, ar, hi), with no letter spacing (Pixi's spacing breaks Arabic's joined letters). Social mode is English.
 */
export const DISPLAY_LANGS = ['en', 'de', 'fr', 'es', 'pt', 'id', 'fi', 'da'];
export const displayFaceFor = (lang: string, social = false) => (social || DISPLAY_LANGS.includes(lang) ? DISPLAY_FACE : 'Inter');
/**
 * The family a Pixi Text is given for a face: the fallback face is followed by the system's sans-serif. Inter is
 * self-hosted in its Latin subset only, and a canvas text whose face lacks a letter falls to the browser's DEFAULT
 * face, a serif (the Russian intro came out in Times, 2026-12-09).
 */
export const familyOf = (face: string) => (face === 'Inter' ? ['Inter', 'Arial', 'sans-serif'] : face);
export const displayFont = () => `'${DISPLAY_FACE}', Inter, sans-serif`;
/** resolves once the display face can be drawn (a Pixi Text made before that keeps the fallback face for good) */
export const displayFontReady = () =>
	typeof document === 'undefined' || !document.fonts ? Promise.resolve() : document.fonts.load(`400 32px "${DISPLAY_FACE}"`).then(() => undefined, () => undefined);

export const titleText = (fontSize: number): TextStyleOptions => ({
	fontFamily: 'Inter',
	fontWeight: '700',
	fontSize,
	fill: 0xfff4dc,
	letterSpacing: 2,
	stroke: { color: 0x0b1324, width: Math.max(2, fontSize * 0.08) },
	dropShadow: { color: 0x000000, alpha: 0.6, blur: 6, distance: 3, angle: Math.PI / 2 },
});

/** the plain prompt (no face given), or the intro's: gold with a dark outline in the given face */
export const promptText = (fontSize: number, fontFamily?: string): TextStyleOptions =>
	fontFamily === undefined
		? { fontFamily: 'Inter', fontWeight: '700', fontSize, fill: 0xffd27a, letterSpacing: 3 }
		: {
				fontFamily: familyOf(fontFamily),
				fontWeight: fontFamily === 'Inter' ? '700' : '400',
				fontSize,
				fill: 0xffd766,
				// no spacing in the fallback face: it also draws Arabic, whose joined letters Pixi's spacing breaks
				letterSpacing: fontFamily === 'Inter' ? 0 : fontSize * 0.08,
				stroke: { color: 0x5a1a06, width: Math.max(3, fontSize * 0.16), join: 'round' },
				dropShadow: { color: 0x000000, alpha: 0.5, blur: 6, distance: Math.max(2, fontSize * 0.1), angle: Math.PI / 2 },
			};
