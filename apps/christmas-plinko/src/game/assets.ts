/**
 * Christmas Plinko: Evtim's art (iCloud MyDrive/christmas plinko/assets, 2026-12-08), installed by
 * stake-engine/art-review/christmas-plinko/build_assets.py (crop + scale only).
 * Every `new URL` is a STRING LITERAL: a template literal turns into a glob in Vite and the asset is
 * never found (memory project_vite_url_literals).
 * No audio yet: the game has no sound set.
 */
export default {
	pkTreeV5: {
		type: 'sprite',
		src: new URL('../../assets/plinko/tree_v5/plate.webp', import.meta.url).href,
	},
	pkGlobeA7: {
		type: 'sprite',
		src: new URL('../../assets/plinko/tree_v5/globe_a7.webp', import.meta.url).href,
	},
	pkGlobeA7Front: {
		type: 'sprite',
		src: new URL('../../assets/plinko/tree_v5/globe_a7_front.webp', import.meta.url).href,
	},
	pkGiftRed: {
		type: 'sprite',
		src: new URL('../../assets/plinko/tree/gift_red.webp', import.meta.url).href,
	},
	pkGiftOrange: {
		type: 'sprite',
		src: new URL('../../assets/plinko/tree/gift_orange.webp', import.meta.url).href,
	},
	pkGiftYellow: {
		type: 'sprite',
		src: new URL('../../assets/plinko/tree/gift_yellow.webp', import.meta.url).href,
	},
	pkGiftCream: {
		type: 'sprite',
		src: new URL('../../assets/plinko/tree/gift_cream.webp', import.meta.url).href,
	},
	pkVillageWide: {
		type: 'sprite',
		src: new URL('../../assets/plinko/village/wide.webp', import.meta.url).href,
	},
	pkVillageUpright: {
		type: 'sprite',
		src: new URL('../../assets/plinko/village/upright.webp', import.meta.url).href,
	},
	pkLogo: {
		type: 'sprite',
		src: new URL('../../assets/plinko/logo.webp', import.meta.url).href,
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
	// the same pins without their numbers (Scenario edit): under the ANTE the board writes x10 / x15 / x25 on them
	pkPinX2Blank: {
		type: 'sprite',
		src: new URL('../../assets/plinko/pins/x2_blank.webp', import.meta.url).href,
	},
	pkPinX3Blank: {
		type: 'sprite',
		src: new URL('../../assets/plinko/pins/x3_blank.webp', import.meta.url).href,
	},
	pkPinX5Blank: {
		type: 'sprite',
		src: new URL('../../assets/plinko/pins/x5_blank.webp', import.meta.url).href,
	},
	// the intro's feature panel: an empty red plate with a gold rim and a snow cap (Scenario; intro_2026-12-09/)
	pkIntroPanel: {
		type: 'sprite',
		src: new URL('../../assets/plinko/intro/panel.webp', import.meta.url).href,
	},
	pkGlow: {
		type: 'sprite',
		src: new URL('../../assets/plinko/fx/glow.png', import.meta.url).href,
	},
	pkSnowball: {
		type: 'sprite',
		src: new URL('../../assets/plinko/pins/snowball.webp', import.meta.url).href,
	},
	// the game's own sound sprite (tools/audio-pipeline/cp-pick.py -> assemble-game-audio.js -> build-audio-spritesheet.js)
	sound: {
		type: 'audio',
		src: new URL('../../assets/audio/sounds.json', import.meta.url).href,
		preload: true,
	},
} as const;
