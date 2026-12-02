import { BACKGROUND_ART, FREE_BACKGROUND_ART, PORTRAIT_BACKGROUND_ART } from './heistArt';
import { stateLayoutDerived } from './stateLayout';

/**
 * Which painting a scene shows on a canvas of this shape, cover-fitted about its centre: the wide one
 * (Evtim's), or on an upright screen its portrait cut (Evtim, 2026-12-01: "there is no background for
 * portrait, generate one using the current one"; bg/*_portrait.webp, 9:16). Used by Background (the
 * game) and LoadingScreen (the intro), so both show the same wall.
 */
const SCENES = {
	base: { wide: { key: 'phBg', ...BACKGROUND_ART }, tall: { key: 'phBgPortrait', ...PORTRAIT_BACKGROUND_ART.base } },
	free: { wide: { key: 'phBgFree', ...FREE_BACKGROUND_ART }, tall: { key: 'phBgFreePortrait', ...PORTRAIT_BACKGROUND_ART.free } },
} as const;

/**
 * Whether a canvas shows the portrait cuts: an upright one, and the TABLET layout too (a nearly square window):
 * there the board covers the middle of the wide painting and little of the scene is left to see (Evtim,
 * 2026-12-02: "not much from the background is visible in tablet resolution so maybe better to use the
 * portrait background here"). Background, SceneLife (its points) and the intro all ask here.
 */
export const sceneIsTall = (canvas: { width: number; height: number }) =>
	canvas.height > canvas.width || stateLayoutDerived.layoutType() === 'tablet';

export const sceneCover = (scene: keyof typeof SCENES, canvas: { width: number; height: number }) => {
	const art = sceneIsTall(canvas) ? SCENES[scene].tall : SCENES[scene].wide;
	const scale = Math.max(canvas.width / art.width, canvas.height / art.height);
	return { key: art.key, width: art.width * scale, height: art.height * scale };
};
