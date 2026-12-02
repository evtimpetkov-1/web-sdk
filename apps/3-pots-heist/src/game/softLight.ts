import { Texture } from 'pixi-svelte';

/**
 * A round soft light (white, tinted where it is used), drawn once on a canvas: the intro's motes and glows, the
 * light behind a plate's words while its feature is presented. (The UI sheet's `mult_glow` is a rounded SQUARE and
 * reads as a box when drawn small.)
 */
let texture: Texture | null = null;
export const softLight = () => {
	if (texture) return texture;
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d');
	if (!g) return Texture.WHITE;
	const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	r.addColorStop(0, 'rgba(255,255,255,1)');
	r.addColorStop(0.35, 'rgba(255,255,255,0.55)');
	r.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = r;
	g.fillRect(0, 0, 128, 128);
	texture = Texture.from(c);
	return texture;
};
