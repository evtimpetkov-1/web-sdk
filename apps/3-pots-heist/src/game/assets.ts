/**
 * Every asset the game loads. `preload: true` = before the intro screen; the rest
 * load behind it.
 *
 * `ph*` keys are 3 Pots Heist's own art, installed by
 * art-review/3-pots-heist/app/build_app_assets.py into static/assets/heist.
 * Nothing of another game's is left in static but the sounds (2026-12-02 clean-up).
 */
export default {
	// the vault corridor (background/background.png)
	phBg: {
		type: 'sprite',
		src: new URL('../../assets/heist/bg/base.webp', import.meta.url).href,
		preload: true,
	},
	// the two scenes' portrait cuts, for upright screens (game/scene.ts)
	phBgPortrait: {
		type: 'sprite',
		src: new URL('../../assets/heist/bg/base_portrait.webp', import.meta.url).href,
		preload: true,
	},
	phBgFreePortrait: {
		type: 'sprite',
		src: new URL('../../assets/heist/bg/free_portrait.webp', import.meta.url).href,
	},
	// the win spray's banknote: a 4 x 4 flipbook of one turn (NoteSpray; art-review/3-pots-heist/notes/build_notes.py)
	phNotes: {
		type: 'sprite',
		src: new URL('../../assets/heist/fx/notes.webp', import.meta.url).href,
		preload: true,
	},
	// six 128 px cells of light (glow, star, mote, streak, ring, cone): the living scene and the reel
	// frame's effects (SceneLife, FrameFx; art-review/3-pots-heist/scene/build_scene_fx.py)
	phSceneFx: {
		type: 'sprite',
		src: new URL('../../assets/heist/scene/atlas.webp', import.meta.url).href,
		preload: true,
	},
	// the reel frame in two layers (BoardFrame): the whole art under the reels, its
	// steel border over them
	phFramePanel: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/frame/panel.webp', import.meta.url).href,
		preload: true,
	},
	phFrameBorder: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/frame/border.webp', import.meta.url).href,
		preload: true,
	},
	// the frame's grid lines alone (6x4, 6x6): drawn OVER the symbols of a reel that is moving, so they
	// pass behind the frame's rectangles (FrameGrid; Evtim, 2026-12-01)
	phFrameGrid: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/frame/grid.webp', import.meta.url).href,
		preload: true,
	},
	phFrameGrid6: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/frame/grid6.webp', import.meta.url).href,
	},
	// the vault (fs_bg): the free-spins scene
	phBgFree: {
		type: 'sprite',
		src: new URL('../../assets/heist/bg/free.webp', import.meta.url).href,
		preload: true,
	},
	// the 6x6 frame of the Expand pot, and the top strip that rides up as the frame grows
	phFramePanel6: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/frame/panel6.webp', import.meta.url).href,
	},
	phFrameBorder6: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/frame/border6.webp', import.meta.url).href,
	},
	phFrameCap: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/frame/cap.webp', import.meta.url).href,
	},
	// the logos, trimmed to their ink: one row, and two rows
	phLogoRow: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/logo/row.webp', import.meta.url).href,
		preload: true,
	},
	phLogoStack: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/logo/stack.webp', import.meta.url).href,
		preload: true,
	},
	// one sheet of small pieces, keyed by frame name (heistArt.ts UI_ART): the intro's
	// swashes and stone plate, the popup's feature plate and WITH tab, the feature icons,
	// the multiplier reel's pointers, cells and digits
	phUi: {
		type: 'sprites',
		mipmap: true,
		src: new URL('../../assets/heist/ui/ui.json', import.meta.url).href,
		preload: true,
	},
	// the free spins intro and outro as one rig, from his intro_outro_plates.psd
	// (art-review/3-pots-heist/popup/build_popup.py; FreeSpinIntro / FreeSpinOutro):
	// <intro|outro>_<in|idle|out>[_txt], outro_hit
	phFsPopup: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/fspopup/fspopup.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/fspopup/fspopup.json', import.meta.url).href,
			scale: 1,
		},
	},
	// the multiplier reel's frame: the whole art under its cells, the steel over them
	phMultPanel: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/mult/panel.webp', import.meta.url).href,
		// the game intro's multiplier demo draws the reel (PotDemo)
		preload: true,
	},
	phMultBorder: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/mult/border.webp', import.meta.url).href,
		// the game intro's multiplier demo draws the reel (PotDemo)
		preload: true,
	},
	// ... and the large reel, beside the 6x6 board (Expand open too)
	phMultPanel6: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/mult/panel6.webp', import.meta.url).href,
	},
	phMultBorder6: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/heist/mult/border6.webp', import.meta.url).href,
	},
	// every symbol's static picture, keyed by frame name: Sprite key="H1.png"
	// (math codes: A-T = A K Q J 10, H1-H5 = the four thieves and the vault,
	// W, C = Coin, X = Collect, P1-P3 = the pot symbols)
	phSymbols: {
		type: 'sprites',
		mipmap: true,
		src: new URL('../../assets/heist/symbols/symbols.json', import.meta.url).href,
		preload: true,
	},
	// the same pictures smeared along the reel's travel, for a spinning strip (no Wild, Coin or Collect: they stay sharp)
	phSymbolsBlur: {
		type: 'sprites',
		src: new URL('../../assets/heist/symbols/symbols_blur.json', import.meta.url).href,
		preload: true,
	},
	// the symbol rigs (art-review/3-pots-heist/symbols, v2 of 2026-12-01): `win` on the
	// royals, the Wild, the thieves and the vault; `land` on the thieves and the vault. Keys = constants.ts rigKey(name).
	phRigA: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/A.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/A.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigK: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/K.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/K.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigQ: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/Q.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/Q.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigJ: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/J.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/J.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigT: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/Ten.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/Ten.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigH1: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/T1.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/T1.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigH2: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/T2.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/T2.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigH3: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/T3.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/T3.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigH4: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/T4.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/T4.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigH5: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/T5.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/T5.json', import.meta.url).href,
			scale: 1,
		},
	},
	// the Coin (art-review/3-pots-heist/coin, 2026-12-01): `land` = it lands with its crown, the crown lifts,
	// flips and bursts (event `value`: the game pops the amount in); `win` = it gives its value up
	phRigC: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/C.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/C.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigW: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/W.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/W.json', import.meta.url).href,
			scale: 1,
		},
	},
	// the pot symbols (art-review/3-pots-heist/potsym, 2026-12-02): land, idle, and `win` = the grab (the picture
	// leaves the rig at its `launch` event; BoardFx flies it to its bag)
	phRigP1: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/P1.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/P1.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigP2: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/P2.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/P2.json', import.meta.url).href,
			scale: 1,
		},
	},
	phRigP3: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/symbols/P3.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/symbols/P3.json', import.meta.url).href,
			scale: 1,
		},
	},
	// the three loot bags over the reels (art-review/3-pots-heist/pots; Bags.svelte):
	// idle_N / hit_N / win_N at fill level N = 1-5, up_N_M between levels
	phBagCash: {
		type: 'spine',
		preload: true,
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/bags/bag_cash.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/bags/bag_cash.json', import.meta.url).href,
			scale: 1,
		},
	},
	phBagGem: {
		type: 'spine',
		preload: true,
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/bags/bag_gem.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/bags/bag_gem.json', import.meta.url).href,
			scale: 1,
		},
	},
	phBagGold: {
		type: 'spine',
		preload: true,
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/bags/bag_gold.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/bags/bag_gold.json', import.meta.url).href,
			scale: 1,
		},
	},
	// BIG / MEGA / EPIC WIN as one rig (art-review/3-pots-heist/bigwin/build_bigwin.py;
	// WinAnimation.svelte): big_in, <tier>_idle, to_mega, to_epic, <tier>_out
	phBigwin: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/bigwin/bigwin.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/bigwin/bigwin.json', import.meta.url).href,
			scale: 1,
		},
	},
	// the win shower (WinCoins.svelte): his crown coin at five turns of a flip, two
	// banknotes, a gem and a gold bar; same builder
	phWinParticles: {
		type: 'spriteSheet',
		src: new URL('../../assets/heist/particles/particles.json', import.meta.url).href,
	},

	// the Collect anticipation over the last reel (Anticipation.svelte): in, loop, hit, out
	// (art-review/3-pots-heist/anticipation/build_anticipation.py)
	phAnticipation: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/heist/spines/anticipation/anticipation.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/anticipation/anticipation.json', import.meta.url).href,
			scale: 1,
		},
	},
	// ... and the Collect that beats in that column, alone: played in the board's top layer so nothing cuts it
	phAnticipationTop: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/anticipation/anticipation_top.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/anticipation/anticipation_top.json', import.meta.url).href,
			scale: 1,
		},
	},
	// the win frame round every winning cell (WinFrame.svelte, mounted by WinMarks): in, loop
	// (art-review/3-pots-heist/winframe/build_winframe.py). It replaced the gold line through each way,
	// its beads and the lit cell under the winner (their three pictures were deleted on 2026-12-02)
	phWinFrameFx: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/heist/spines/winframe/winframe.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/heist/spines/winframe/winframe.json', import.meta.url).href,
			scale: 1,
		},
	},

	// the soft black ellipse under the small win box's amount (Win.svelte)
	phWinShadow: {
		type: 'sprite',
		src: new URL('../../assets/heist/fx/win_shadow.png', import.meta.url).href,
	},
	// every sound is still BLAST DROP's (a stand-in until this game has its own)
	sound: {
		type: 'audio',
		src: new URL('../../assets/audio/sounds.json', import.meta.url).href,
		preload: true,
	},
} as const;
