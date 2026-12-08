import { BACKGROUND_ART, FREE_BACKGROUND_ART } from './heistArt';

/**
 * What is alive in each painting (SceneLife.svelte), in the painting's own px: read off the four
 * pictures with a grid over them (2026-12-02). Nothing in a painting is cut or moved: light and
 * particles are drawn over it at these places.
 *
 * base (the vault corridor): the caged ALARM LAMP on the left wall and its red wash; the open vault on the
 *   right with its gold; moonlight through the barred window; the wet floor and what it mirrors.
 * free (inside the vault): the two blue TUBE LAMPS; the gold piles and the diamonds on the shelves and the
 *   floor; the doorway back to the corridor; the polished floor.
 * `wide` = his paintings (1536 x 1024, extended sideways since 2026-12-02: see `widen`), `tall` = the portrait ones: his own for the corridor (1024 x 1536),
 * a generated cut for the vault (1080 x 1935).
 */
type Point = [x: number, y: number];
export type SceneLifeArt = {
	width: number;
	height: number;
	/** a red alarm lamp: its place, and where its light lies on the floor */
	alarm?: { at: Point; floor: Point };
	/** blue tube lamps on the ceiling: light falls from each */
	tubes?: Point[];
	/** warm light that breathes: [x, y, radius, colour] */
	warm: [number, number, number, number][];
	/** where gold can glint */
	gold: Point[];
	/** where a diamond can sparkle */
	gems: Point[];
	/** light lying on the floor that shimmers: [x, y, colour] */
	mirror: [number, number, number][];
	/** moonlight: dust shows in it. [left, top, right, bottom] */
	shaft?: [number, number, number, number];
	/** the floor: drops fall on it. [left, top, right, bottom] */
	floor: [number, number, number, number];
	/** the dust in the air */
	dust: number;
	/**
	 * beams of light that sweep through the air (the vault, 2026-12-03): where each starts, the two directions it
	 * swings between (degrees, 0 = to the right, 90 = down), its length and its width at the far end, the seconds
	 * of one swing there and back, its colour
	 */
	beams?: { at: Point; from: number; to: number; length: number; width: number; period: number; tint: number }[];
	/** where the beams come from: a light that swells as a beam turns towards the viewer. [x, y, width, height] */
	beamSource?: [number, number, number, number];
	/** large out-of-focus dust near the viewer: how many specks */
	bokeh?: number;
};

/**
 * The wide scenes are his paintings with a band added each side (heistArt BACKGROUND_ART.painting: where his
 * painting lies in the wide picture). The numbers below stay in HIS PAINTING'S px (x may run past its 1536
 * into the right band, or below 0 into the left one); this moves them into the wide picture.
 */
const widen = (art: SceneLifeArt, wide: { width: number; painting: { x: number } }): SceneLifeArt => {
	const dx = wide.painting.x;
	const box = ([left, top, right, bottom]: [number, number, number, number]): [number, number, number, number] => [left + dx, top, right + dx, bottom];
	return {
		...art,
		width: wide.width,
		alarm: art.alarm && { at: [art.alarm.at[0] + dx, art.alarm.at[1]], floor: [art.alarm.floor[0] + dx, art.alarm.floor[1]] },
		tubes: art.tubes?.map(([x, y]) => [x + dx, y] as Point),
		warm: art.warm.map(([x, y, radius, colour]) => [x + dx, y, radius, colour]),
		gold: art.gold.map(([x, y]) => [x + dx, y] as Point),
		gems: art.gems.map(([x, y]) => [x + dx, y] as Point),
		mirror: art.mirror.map(([x, y, colour]) => [x + dx, y, colour]),
		shaft: art.shaft && box(art.shaft),
		floor: box(art.floor),
		beams: art.beams?.map((beam) => ({ ...beam, at: [beam.at[0] + dx, beam.at[1]] as Point })),
		beamSource: art.beamSource && [art.beamSource[0] + dx, art.beamSource[1], art.beamSource[2], art.beamSource[3]],
	};
};

const GOLD = 0xffb42a;
const BLUE = 0x4aa8ff;
const RED = 0xff3a2a;

export const SCENE_LIFE: Record<'base' | 'free', Record<'wide' | 'tall', SceneLifeArt>> = {
	base: {
		// (the open vault now runs on into the right band: its middle is about x 1700, with more gold inside)
		wide: widen(
			{
				width: 1536,
				height: 1024,
				alarm: { at: [150, 100], floor: [120, 930] },
				warm: [
					[1680, 520, 460, GOLD],
					[1560, 880, 340, GOLD],
				],
				gold: [[1490, 500], [1500, 575], [1470, 610], [1520, 640], [1500, 690], [1455, 560], [1600, 600], [1680, 560], [1740, 610], [1640, 660]],
				gems: [],
				mirror: [[985, 910, GOLD], [1010, 955, GOLD], [1440, 835, GOLD], [1480, 905, GOLD], [585, 885, BLUE], [590, 950, BLUE], [320, 940, RED], [300, 900, RED]],
				shaft: [1100, 0, 1500, 360],
				floor: [60, 810, 1420, 1010],
				dust: 0xb9c6dc,
			},
			BACKGROUND_ART,
		),
		// his own portrait painting (background/bg_p.png, 2026-12-02; 2:3, 1024 x 1536)
		tall: {
			width: 1024,
			height: 1536,
			alarm: { at: [180, 185], floor: [142, 1460] },
			warm: [
				[1019, 834, 398, GOLD],
				[948, 1403, 284, GOLD],
			],
			gold: [[977, 806], [986, 910], [958, 958], [996, 882], [1005, 683]],
			gems: [],
			mirror: [[370, 1413, GOLD], [948, 1346, GOLD], [958, 1460, GOLD], [540, 1403, BLUE], [531, 1489, BLUE], [218, 1479, RED]],
			shaft: [569, 0, 1024, 408],
			floor: [228, 1289, 986, 1517],
			dust: 0xb9c6dc,
		},
	},
	free: {
		wide: widen(
			{
				width: 1536,
				height: 1024,
				tubes: [[538, 135], [1124, 135]],
				warm: [
					[765, 380, 300, GOLD],
					[770, 545, 300, GOLD],
					[985, 705, 300, GOLD],
					[90, 500, 260, GOLD],
					[1620, 480, 320, BLUE],
				],
				gold: [[760, 335], [730, 385], [830, 385], [765, 505], [700, 560], [840, 560], [985, 665], [900, 720], [1070, 715], [80, 465], [120, 525], [1165, 812]],
				gems: [[145, 325], [172, 345], [1002, 385], [945, 392], [1036, 400], [615, 570], [945, 563], [1040, 560], [1070, 545], [695, 720], [790, 712], [1272, 840], [145, 880], [22, 522]],
				mirror: [[640, 860, GOLD], [780, 900, GOLD], [1020, 870, GOLD], [1180, 930, GOLD], [900, 950, GOLD], [520, 930, BLUE]],
				floor: [200, 800, 1330, 1010],
				dust: 0xffd9a0,
				// (2026-12-03, "create some animations to the free spins background, right now its too static")
				// torch beams from the corridor come in through the open vault door (in the right band: x 1577) and
				// search the vault
				beams: [
					// (long: the left wall, 1,700 px from the door, is where the board leaves them to be seen)
					{ at: [1577, 440], from: 150, to: 197, length: 3100, width: 900, period: 13, tint: 0xa8d4ff },
					{ at: [1577, 470], from: 163, to: 208, length: 2900, width: 720, period: 19, tint: 0xc8e2ff },
				],
				beamSource: [1577, 455, 420, 640],
				bokeh: 12,
			},
			FREE_BACKGROUND_ART,
		),
		tall: {
			width: 1080,
			height: 1935,
			tubes: [[367, 437], [800, 437]],
			warm: [
				[100, 1050, 320, GOLD],
				[1060, 1010, 420, GOLD],
				[850, 1650, 240, GOLD],
			],
			gold: [[90, 1015], [60, 1060], [150, 1110], [120, 1080], [850, 1640], [800, 1665], [1040, 870], [1010, 1010], [1040, 1150]],
			gems: [[145, 812], [178, 838], [18, 1105], [990, 1672], [78, 1728]],
			mirror: [[450, 1580, GOLD], [480, 1700, GOLD], [700, 1560, GOLD], [640, 1790, GOLD], [320, 1790, BLUE]],
			floor: [150, 1520, 1000, 1910],
			dust: 0xffd9a0,
			// (the door is shut in this cut: here the two tube lamps' light swings through the air)
			beams: [
				{ at: [367, 450], from: 74, to: 106, length: 1700, width: 640, period: 9, tint: 0x8cc8ff },
				{ at: [800, 450], from: 78, to: 108, length: 1700, width: 640, period: 12.5, tint: 0x8cc8ff },
			],
			bokeh: 10,
		},
	},
};
