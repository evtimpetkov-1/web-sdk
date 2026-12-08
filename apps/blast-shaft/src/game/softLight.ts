import { Texture } from 'pixi-svelte';

/**
 * A round soft light (white, tinted where it is used), drawn once on a canvas: the intro's
 * dust, lantern light and flashes (LoadingScreen).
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

/**
 * A four-point glint (white, tinted where it is used): a star's twinkle, gold catching the
 * light (NightLife). Two thin crossed rays over a small soft core.
 */
let glintTexture: Texture | null = null;
export const glint = () => {
	if (glintTexture) return glintTexture;
	const size = 128;
	const c = document.createElement('canvas');
	c.width = c.height = size;
	const g = c.getContext('2d');
	if (!g) return Texture.WHITE;
	const half = size / 2;
	g.globalCompositeOperation = 'lighter';
	// each ray: a gradient along it, squeezed across it
	for (const turn of [0, Math.PI / 2]) {
		g.save();
		g.translate(half, half);
		g.rotate(turn);
		g.scale(1, 0.07);
		const ray = g.createRadialGradient(0, 0, 0, 0, 0, half);
		ray.addColorStop(0, 'rgba(255,255,255,1)');
		ray.addColorStop(0.5, 'rgba(255,255,255,0.35)');
		ray.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = ray;
		g.fillRect(-half, -half * 14, size, size * 14);
		g.restore();
	}
	const core = g.createRadialGradient(half, half, 0, half, half, half * 0.28);
	core.addColorStop(0, 'rgba(255,255,255,1)');
	core.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = core;
	g.fillRect(0, 0, size, size);
	glintTexture = Texture.from(c);
	return glintTexture;
};
