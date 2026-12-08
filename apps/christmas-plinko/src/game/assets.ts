/**
 * Christmas Plinko: Evtim's art (iCloud MyDrive/christmas plinko/assets, 2026-12-08), installed by
 * stake-engine/art-review/christmas-plinko/build_assets.py (crop + scale only).
 * Every `new URL` is a STRING LITERAL: a template literal turns into a glob in Vite and the asset is
 * never found (memory project_vite_url_literals).
 * No audio yet: the game has no sound set.
 */
export default {
	pkBg: {
		type: 'sprite',
		src: new URL('../../assets/plinko/bg.webp', import.meta.url).href,
	},
	pkPlate: {
		type: 'sprite',
		src: new URL('../../assets/plinko/plate.webp', import.meta.url).href,
	},
	pkLogo: {
		type: 'sprite',
		src: new URL('../../assets/plinko/logo.webp', import.meta.url).href,
	},
	pkDrift: {
		type: 'sprite',
		src: new URL('../../assets/plinko/snow_drift.webp', import.meta.url).href,
	},
	pkPinGold: {
		type: 'sprite',
		src: new URL('../../assets/plinko/pins/gold.webp', import.meta.url).href,
	},
	pkPinX2: {
		type: 'sprite',
		src: new URL('../../assets/plinko/pins/x2.webp', import.meta.url).href,
	},
	pkPinX3: {
		type: 'sprite',
		src: new URL('../../assets/plinko/pins/x3.webp', import.meta.url).href,
	},
	pkPinX5: {
		type: 'sprite',
		src: new URL('../../assets/plinko/pins/x5.webp', import.meta.url).href,
	},
	pkSnowball: {
		type: 'sprite',
		src: new URL('../../assets/plinko/pins/snowball.webp', import.meta.url).href,
	},
} as const;
