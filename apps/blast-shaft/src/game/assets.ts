export default {
	// BIG / MEGA / EPIC WIN as one rig: big_in, <tier>_idle, to_mega, to_epic,
	// <tier>_out, with slot_win_count for the amount. Second build (2026-11-24,
	// art-review/blast-shaft/build_popups2.py): the words slam in one by one, an upgrade
	// blows the old title to pieces; the plank holds 2 px per rig px, so mipmapped.
	msBigwin: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/spines/msBigwin/bigwin.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/msBigwin/bigwin.json', import.meta.url).href,
			scale: 1,
		},
	},
	// free-spins glow around the reel frame (BoardFrame), built by
	// art-review/madscience/reelglow/build_reelglow.py in the frame image's px
	msReelGlow: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/msReelGlow/reelglow.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/msReelGlow/reelglow.json', import.meta.url).href,
			scale: 1,
		},
	},
	// The big-win / FS-outro shower (WinCoins): our skull coin at five spin angles,
	// two vials and two goo drops, each particle a random frame (coins listed
	// twice, so ~70% coins). Coin 487 px at meta scale 2 = the template coin's
	// size, so the shared particle configs keep their scale. Built by
	// art-review/madscience/win_particles/pack_particles.py. Replaces the
	// sample's SD2_Coin sheet; the template's anticipation, tumble_win and
	// transition spines, gold font and pressanywhere sheet went with it
	// (2026-10-23, parked in art-review/template-assets).
	msWinParticles: {
		type: 'spriteSheet',
		src: new URL('../../assets/bs/particles/particles.json', import.meta.url).href,
	},
	// soft black ellipse behind the winbox amount (Win.svelte), so the stone
	// glyphs stand off the stone royals behind them; generated, smoothstep falloff
	msWinShadow: {
		type: 'sprite',
		src: new URL('../../assets/bs/fx/win_shadow.png', import.meta.url).href,
	},
	// The reel backing (BoardBacking.svelte): what fills the frame window when the
	// symbols do not — dark chamber with reel grooves, an edge glow and two
	// tileable fog layers. Procedural, board space (555x500 units), built by
	// art-review/madscience/reel_backing/build_reel_backing.py.
	msBackingPanel: {
		type: 'sprite',
		src: new URL('../../assets/bs/backing/panel.webp', import.meta.url).href,
	},
	msBackingGlow: {
		type: 'sprite',
		src: new URL('../../assets/bs/backing/glow.webp', import.meta.url).href,
	},
	msBackingFogA: {
		type: 'sprite',
		src: new URL('../../assets/bs/backing/fog_a.webp', import.meta.url).href,
	},
	msBackingFogB: {
		type: 'sprite',
		src: new URL('../../assets/bs/backing/fog_b.webp', import.meta.url).href,
	},
	// the sample's fsIntro / fsIntroNumber / fsOutroNumber spines and freeSpins / winSmall
	// sheets were dropped on 2026-09-08: the intro/outro are msFsPopup + fsintro-digits now
	// the bet bar's buttons: forged-iron rings with cast-gold icons, the SDK's 18 frame
	// names at 2x the old sizes (art-review/blast-shaft/build_ui.py)
	uiButtons0: {
		type: 'sprites',
		mipmap: true,
		src: new URL('../../assets/sprites/uiButtons/ui_new_packed.json', import.meta.url).href,
		preload: true,
	},
	// the bet bar's strip, a timber beam under an iron rail (BarStrip.svelte): one
	// beam for portrait, two mirrored for the wide layouts
	bsBar: {
		type: 'sprite',
		src: new URL('../../assets/bs/ui/bar.webp', import.meta.url).href,
		preload: true,
	},
	bsBarWide: {
		type: 'sprite',
		src: new URL('../../assets/bs/ui/bar_wide.webp', import.meta.url).href,
		preload: true,
	},
	// portrait's button deck: a plank wall under the strip's iron rail, behind the
	// buttons (BarStrip.svelte; art-review/blast-shaft/build_ui.py --deck)
	bsDeck: {
		type: 'sprite',
		src: new URL('../../assets/bs/ui/deck.webp', import.meta.url).href,
		preload: true,
	},
	// Blast Shaft's own symbol rigs (art-review/blast-shaft/build_symbol_rigs.py): the
	// tile stays, the object acts. land + prewin on every symbol; the bomb's idle /
	// explode / explode_wild, the cloner's cast / in / out, the Scatter's idle / pending
	msH1Anim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/h1.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/h1.json', import.meta.url).href,
			scale: 1,
		},
	},
	msH2Anim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/h2.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/h2.json', import.meta.url).href,
			scale: 1,
		},
	},
	msH3Anim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/h3.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/h3.json', import.meta.url).href,
			scale: 1,
		},
	},
	msH4Anim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/h4.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/h4.json', import.meta.url).href,
			scale: 1,
		},
	},
	msAAnim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/a.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/a.json', import.meta.url).href,
			scale: 1,
		},
	},
	msKAnim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/k.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/k.json', import.meta.url).href,
			scale: 1,
		},
	},
	msQAnim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/q.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/q.json', import.meta.url).href,
			scale: 1,
		},
	},
	msJAnim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/j.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/j.json', import.meta.url).href,
			scale: 1,
		},
	},
	msTenAnim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/ten.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/ten.json', import.meta.url).href,
			scale: 1,
		},
	},
	msWildAnim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/wild.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/wild.json', import.meta.url).href,
			scale: 1,
		},
	},
	msClonerAnim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/cloner.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/cloner.json', import.meta.url).href,
			scale: 1,
		},
	},
	msBombAnim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/bomb.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/bomb.json', import.meta.url).href,
			scale: 1,
		},
	},
	msBonusAnim: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsSymbols/bonus.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsSymbols/bonus.json', import.meta.url).href,
			scale: 1,
		},
	},
	msGoo: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/goo/goo.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/goo/goo.json', import.meta.url).href,
			scale: 1,
		},
	},
	// A symbol breaking apart in its own pieces (SymbolShatter.svelte; built by
	// art-review/blast-shaft/build_shatter.py): sym_<tile>_<pattern> + break_<pattern>
	bsShatter: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsShatter/shatter.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsShatter/shatter.json', import.meta.url).href,
			scale: 1,
		},
	},
	// Bomb blast for the 3x3 ring: one-cell box like msGoo, hit_00..hit_11 red
	// fire bursts (0.5s one-shots, end empty), drawn over the neighbour's plate
	// while it pops (BlastBurst / TumbleSymbol 'blasted').
	msBlast: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/blast/blast.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/blast/blast.json', import.meta.url).href,
			scale: 1,
		},
	},
	// Cloner goo covers, one-cell box: `splat` (a ghost lands, the cell becomes a
	// cloner) and `flood` (every cloner turns into the paying symbol). Both fire
	// the Spine event `swap` when the cell is fully covered — the moment the
	// symbol underneath is exchanged (CloneFx / ReelSymbol) — and end empty.
	msCloneFx: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/clonefx/clonefx.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/clonefx/clonefx.json', import.meta.url).href,
			scale: 1,
		},
	},
	// the cloner's slime copy-frames without the plate (219x269): the ghosts that
	// fly from the cloner to the cells it clones onto (MovingClones)
	msClonerGhost: {
		type: 'sprite',
		src: new URL('../../assets/bs/fx/cloner_ghost.png', import.meta.url).href,
	},
	msWinFx: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/winfx/winfx.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/winfx/winfx.json', import.meta.url).href,
			scale: 1,
		},
	},
	// Backgrounds and logos are WebP since 2026-10-24 (3.5 MB of TinyPNG PNGs ->
	// 1.5 MB): lossy q90 from the full-colour originals, the logo at q95, and the
	// one-row logo lossless (lossy lost its edges). The PNGs they replaced are in
	// art-review/static-leftovers/png_before_webp/ to revert to.
	msBg: {
		type: 'sprite',
		src: new URL('../../assets/bs/bg_v1.webp', import.meta.url).href,
		preload: true,
	},
	// The base game outside the mine at night (BASE_SCENE 'night'), in layers so it can move
	// (NightLife.svelte; all built by art-review/blast-shaft/backgrounds_v2/build_night.py):
	// the plates (a clear sky, an empty hook and cabin; 16:9 and 9:16), the same paintings
	// without their sky (drawn over the clouds and the wheel), and the sheet of moving
	// pieces: frames n_cloud_1..6.png, n_lantern.png, n_wheel.png.
	bsNightPlateWide: {
		type: 'sprite',
		src: new URL('../../assets/bs/night/plate_wide.webp', import.meta.url).href,
		preload: true,
	},
	bsNightPlateTall: {
		type: 'sprite',
		src: new URL('../../assets/bs/night/plate_tall.webp', import.meta.url).href,
		preload: true,
	},
	bsNightFrontWide: {
		type: 'sprite',
		src: new URL('../../assets/bs/night/front_wide.webp', import.meta.url).href,
		preload: true,
	},
	bsNightFrontTall: {
		type: 'sprite',
		src: new URL('../../assets/bs/night/front_tall.webp', import.meta.url).href,
		preload: true,
	},
	bsNight: {
		type: 'sprites',
		src: new URL('../../assets/bs/night/pieces.json', import.meta.url).href,
		preload: true,
	},
	// the base lab for portrait-shaped screens (1024x1536); Background picks it
	// whenever the canvas is taller than wide
	msBgPortrait: {
		type: 'sprite',
		src: new URL('../../assets/bs/bg_portrait.webp', import.meta.url).href,
		preload: true,
	},
	// The living background (BackgroundLife, built by art-review/blast-shaft/build_bg_life.py):
	// one atlas of four 128 px cells (soft glow, glint, dust speck, pebble) for every
	// particle, and per painting its gold alone on black, drawn additively so the
	// veins breathe.
	bsBgLife: {
		type: 'sprite',
		src: new URL('../../assets/bs/bglife/atlas.webp', import.meta.url).href,
		preload: true,
	},
	bsShimmerBase: {
		type: 'sprite',
		src: new URL('../../assets/bs/bglife/shimmer_base.webp', import.meta.url).href,
		preload: true,
	},
	bsShimmerPortrait: {
		type: 'sprite',
		src: new URL('../../assets/bs/bglife/shimmer_portrait.webp', import.meta.url).href,
		preload: true,
	},
	bsShimmerFs: {
		type: 'sprite',
		src: new URL('../../assets/bs/bglife/shimmer_fs.webp', import.meta.url).href,
	},
	msFrame: {
		type: 'sprite',
		src: new URL('../../assets/bs/frame_resized.png', import.meta.url).href,
		preload: true,
	},
	// free spins: the blood-stained operating theatre and the matching frame
	// (same 1536x1024 / 960x879 cuts as the base art, same transparent window),
	// cross-faded in by Background / BoardFrame while gameType is 'freegame'
	msBgFs: {
		type: 'sprite',
		src: new URL('../../assets/bs/fs_bg.webp', import.meta.url).href,
	},
	msFrameFs: {
		type: 'sprite',
		src: new URL('../../assets/bs/frame_resized_fs.png', import.meta.url).href,
	},
	// the scaffold's legs under the frame (BoardFrame), base and free spins
	msFrameLegs: {
		type: 'sprite',
		src: new URL('../../assets/bs/frame_legs.webp', import.meta.url).href,
		preload: true,
	},
	msFrameLegsFs: {
		type: 'sprite',
		src: new URL('../../assets/bs/frame_legs_fs.webp', import.meta.url).href,
	},
	// the buy slot (BuySlot.svelte, the game's own button: the SDK's
	// ButtonBuyBonus draws only when a 'bonusActive' key exists, so these keys
	// keep it hidden). Cart disc = Evtim's art (2026-10-24); its three states
	// come from art-review/madscience/buy_button/make_buy_button.py, the bonus
	// disc set it replaced is in art-review/static-leftovers/buy_button_old/.
	msBuyActive: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/sprites/ui/buy_active.webp', import.meta.url).href,
	},
	msBuyHover: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/sprites/ui/buy_hover.webp', import.meta.url).href,
	},
	msBuyInactive: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/sprites/ui/buy_inactive.webp', import.meta.url).href,
	},
	// the buy slot while Chaos Mode / Free Spins Boost is on: the cart disc's
	// siblings (Scenario, 2026-10-27), same three states, built by
	// art-review/madscience/ante_buttons/make_ante_buttons.py
	msAnteChaosActive: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/sprites/ui/ante_chaos_active.webp', import.meta.url).href,
	},
	msAnteChaosHover: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/sprites/ui/ante_chaos_hover.webp', import.meta.url).href,
	},
	msAnteChaosInactive: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/sprites/ui/ante_chaos_inactive.webp', import.meta.url).href,
	},
	msAnteBoostActive: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/sprites/ui/ante_boost_active.webp', import.meta.url).href,
	},
	msAnteBoostHover: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/sprites/ui/ante_boost_hover.webp', import.meta.url).href,
	},
	msAnteBoostInactive: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/sprites/ui/ante_boost_inactive.webp', import.meta.url).href,
	},
	msLogo: {
		type: 'sprite',
		src: new URL('../../assets/bs/logo.webp', import.meta.url).href,
		preload: true,
	},
	// GoldFx: one row of 128 px cells (glow, star, four nuggets) for the multiplier's
	// comet and the nuggets a win throws at the WIN counter (build_extras.py)
	bsGold: {
		type: 'sprite',
		src: new URL('../../assets/bs/fx/gold.webp', import.meta.url).href,
		preload: true,
	},
	// Bats: four flight frames, bat_0.png .. bat_3.png (build_extras.py)
	bsBat: {
		type: 'sprites',
		src: new URL('../../assets/bs/fx/bat.json', import.meta.url).href,
		preload: true,
	},
	// the logo's light: overlay rigs laid over the logo sprites (GameLogo), a pass of
	// light across the letters and glints (art-review/blast-shaft/build_logo_fx.py)
	bsLogoFx: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsLogoFx/logo.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsLogoFx/logo.json', import.meta.url).href,
			scale: 1,
		},
	},
	bsLogoRowFx: {
		type: 'spine',
		src: {
			atlas: new URL('../../assets/spines/bsLogoFx/logo_row.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/bsLogoFx/logo_row.json', import.meta.url).href,
			scale: 1,
		},
	},
	// the one-row logo (2172x724) for the portrait layout: GameLogo above the
	// plate and the intro screen
	msLogoRow: {
		type: 'sprite',
		src: new URL('../../assets/bs/logo_one_row.webp', import.meta.url).href,
		preload: true,
	},
	// the intro screen's panel, chain, English lettering and symbols: frames bs_i_*.png
	// (set 3, Evtim's into_2 pieces, 2026-11-19), packed by
	// art-review/blast-shaft/build_intro_v3.py (LoadingScreen.svelte)
	bsIntro: {
		type: 'sprites',
		src: new URL('../../assets/bs/intro/intro.json', import.meta.url).href,
		preload: true,
		mipmap: true,
	},
	// the intro's mine timbers: one for wide screens, one for the two-column layouts
	bsIntroBgWide: {
		type: 'sprite',
		src: new URL('../../assets/bs/intro/bg_wide.webp', import.meta.url).href,
		preload: true,
		mipmap: true,
	},
	bsIntroBgTall: {
		type: 'sprite',
		src: new URL('../../assets/bs/intro/bg_tall.webp', import.meta.url).href,
		preload: true,
		mipmap: true,
	},
	msMultPlate: {
		type: 'sprite',
		src: new URL('../../assets/bs/mult_plate.png', import.meta.url).href,
		preload: true,
	},
	// the multiplier plate's long cousin (1200x267) behind the portrait counters on
	// the bottom pipe: Nano Banana 2.1 off mult_plate.png + Photoroom cut
	// (art-review/madscience/counter_plate)
	msCounterPlate: {
		type: 'sprite',
		src: new URL('../../assets/bs/counter_plate.webp', import.meta.url).href,
		preload: true,
	},
	// TexturePacker sheet of every static symbol + the multiplier plate. Frames
	// are keyed by their source filename, e.g. Sprite key="h1.png". Sources live
	// in art-review/static-sources/symbols/raw/ (out of static, so they do not ship).
	msSymbols: {
		type: 'sprites',
		mipmap: true,
		src: new URL('../../assets/bs/symbols/symbols.json', import.meta.url).href,
		preload: true,
	},
	// Acid-drip "x" + digits for every multiplier value: the plate above the reels
	// and the multiplier symbols on the board. BMFont face "tickup-multipliers";
	// packed upright by tools/bitmap-font-generator/pack-tickup-multipliers.js
	// from art-review/static-sources/tickup-multipliers/raw/.
	tickupMultipliers: {
		type: 'font',
		src: new URL('../../assets/bs/tickup-multipliers/tickup-multipliers.xml', import.meta.url).href,
	},
	// Win count-up glyphs (the winbox + the free-spin total): riveted cracked-
	// stone caps with the acid-green rim, 177px cell, digits + . , + / + A-Z +
	// the lowercase and currency marks every Stake currency string needs.
	// BMFont face "tickup-win", packed by tools/bitmap-font-generator/
	// pack-tickup-win.js from art-review/static-sources/tickup-win/raw/ (EGP's combined ج.م art is split
	// in-script). base = lineHeight, so anchor 0.5 centres the glyph cell — no
	// Kraken-style ANCHOR_DROP needed. Mipmapped: the box counts up at roughly
	// half the native glyph size.
	tickupWin: {
		type: 'font',
		mipmap: true,
		src: new URL('../../assets/bs/tickup-win/tickup-win.xml', import.meta.url).href,
	},
	// Free-spins intro / outro popup: a mine notice board on two ropes, one rig, intro_*
	// and outro_* animations, slot_line (intro count line) and slot_amount (outro), plus
	// outro_hit for the moment the total lands. Second build (2026-11-24,
	// art-review/blast-shaft/build_popups2.py); the board holds 2 px per rig px, so mipmapped.
	msFsPopup: {
		type: 'spine',
		mipmap: true,
		src: {
			atlas: new URL('../../assets/spines/msFsPopup/fspopup.atlas', import.meta.url).href,
			skeleton: new URL('../../assets/spines/msFsPopup/fspopup.json', import.meta.url).href,
			scale: 1,
		},
	},
	// The curtain (Transition): the two halves of Evtim's curtains_v2.png, each
	// with its stretch of rod and rings, tiled across the screen by code — cut
	// by art-review/madscience/curtain_v2/cut_curtain.py. Replaced the msFsCurtain
	// spine rig on 2026-10-23 (parked in art-review/static-leftovers).
	msCurtainLeft: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/bs/curtain/curtain_left.webp', import.meta.url).href,
	},
	msCurtainRight: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/bs/curtain/curtain_right.webp', import.meta.url).href,
	},
	// "FREE SPINS" word art for the intro's count line (the number is drawn in
	// the fsintro-digits face next to it, so any spin count lays out)
	fsIntroFreeSpinsTxt: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/bs/fsintro/free_spins.png', import.meta.url).href,
	},
	// the retrigger's '+' (FreeSpinRetrigger), drawn beside the fsintro-digits count:
	// Nano Banana 2.1 off the digit sheet, Photoroom cut, 200 px tall = 0.65 of a
	// digit at the atlas's own scale (2026-10-26; sources in art-review/madscience/retrigger/)
	fsRetriggerPlus: {
		type: 'sprite',
		mipmap: true,
		src: new URL('../../assets/bs/fsintro/plus.png', import.meta.url).href,
	},
	// orange riveted digits 0-9 for the intro's spin count; packed by
	// tools/bitmap-font-generator/pack-fsintro-digits.js from art-review/static-sources/fsintro-digits/raw/
	fsIntroDigits: {
		type: 'font',
		mipmap: true,
		src: new URL('../../assets/bs/fsintro-digits/fsintro-digits.xml', import.meta.url).href,
	},
	sound: {
		type: 'audio',
		src: new URL('../../assets/audio/sounds.json', import.meta.url).href,
		preload: true,
	},
} as const;
