import { createSound } from 'utils-sound';

/**
 * Every cue the game plays. Its own set (sfx_ph_*, tools/audio-pipeline/manifest-3-pots-heist.json)
 * is FEW sounds on purpose (Evtim, 2026-12-07: "I dont want too many sounds, because it becomes a
 * mess"): one sound per moment, re-used where a moment repeats, a ladder is ONE file pitched up per
 * repeat via soundOnce `rate`. Silent on purpose: small and medium win stingers, a count-up tick on
 * small wins, the popups arriving and leaving, the big win's exit, the black veil, the free spins count.
 *
 * The MUSIC is Evtim's own since 2026-12-08: pieces he made by hand on elevenlabs.io and placed on the review
 * board (round 19): base game, free spins, the free spins OUTRO (bgm_ph_totalwin: it plays through the whole
 * outro) and ONE big win music for BIG, MEGA and EPIC (bgm_ph_win_big). So are the reel spin loop (and the wait
 * for reel 6 made from it), the tick-up loop (sfx_ph_count_loop) and the win end (sfx_ph_count_end). The free
 * spins intro has no music for now (FS_INTRO_MUSIC in constants.ts).
 */
export type MusicName =
	| 'bgm_ph_main'
	| 'bgm_ph_freespin'
	| 'bgm_ph_totalwin'
	| 'bgm_ph_win_big';

export type SoundEffectName =
	// any button, the stop press / the Spin press / a buy confirmed
	| 'sfx_ph_ui_click'
	| 'sfx_ph_ui_spin'
	| 'sfx_ph_buy_confirm'
	// the loop while the reels turn / each reel stop (a step higher per reel), also the free spins
	// intro's plates / a Coin landing / a pot symbol landing / a Collect landing (also the moving Collect
	// on its new cell) / reel 6 waited for: the spin loop itself, running faster, higher and louder
	| 'sfx_ph_reel_spin'
	| 'sfx_ph_reel_land'
	| 'sfx_ph_coin_land'
	| 'sfx_ph_special_land'
	| 'sfx_ph_collect_land'
	| 'sfx_ph_anticipation'
	// the wait for reel 6 paid off: a Collect landed there
	| 'sfx_ph_anticipation_hit'
	// each Coin value arriving at a Collect (a step higher per coin) / an amount landing on WIN or TOTAL WIN
	| 'sfx_ph_collect_take'
	| 'sfx_ph_count_hit'
	// a pot symbol to its bag, the Collect's hop, the multiplier to the amounts / the pot symbol in its bag
	| 'sfx_ph_fly'
	| 'sfx_ph_bag_take'
	// free spins triggered / the frame growing two rows and locking / the multiplier reel hitting its value
	| 'sfx_ph_trigger'
	| 'sfx_ph_expand'
	| 'sfx_ph_mult_stop'
	// the crown bursting off a Coin as its value shows / something slammed onto the screen (the free spins
	// intro and outro's plate and words, the multiplier reel arriving, the intro's logo) / an item of the
	// game intro popping in as it builds
	| 'sfx_ph_coin_reveal'
	| 'sfx_ph_slam'
	| 'sfx_ph_pop'
	// each winning way (a step higher per way) / the count-up loop under big wins and the free spins
	// total / its figure landing / a big win title slamming on (a step higher for MEGA and EPIC)
	| 'sfx_ph_win_way'
	| 'sfx_ph_count_loop'
	| 'sfx_ph_count_end'
	| 'sfx_ph_win_title';

export type SoundName = MusicName | SoundEffectName;

/**
 * Wired, but not played: a sound Evtim has asked to be made again is taken out of the sound sprite
 * and named here until he has picked its replacement on the review board; its triggers stay in the
 * code and Sound.svelte drops them. Every effect is chosen (2026-12-07).
 *
 * Empty since 2026-12-07: every sound and every piece of music is chosen. While a bed is off, the music
 * that is playing simply goes on.
 */
export const SOUNDS_OFF_FOR_NOW: ReadonlySet<SoundName> = new Set<SoundName>([]);

const sound = createSound<SoundName>();

/**
 * A sound of the GAME INTRO, which builds before the first press. Browsers keep audio locked until a press
 * (unless the casino's page lets its game frame play at once), and a sound asked for while locked is played
 * late, all together, when it unlocks: so the intro's sounds are played only when audio already runs, and are
 * simply not heard otherwise. (The game's own sound player, Sound.svelte, mounts on the intro's press.)
 */
export const introSound = (name: SoundEffectName, rate = 1) => {
	if (SOUNDS_OFF_FOR_NOW.has(name) || !sound.audioRunning) return;
	sound.players?.once.play({ name, forcePlay: true });
	if (rate !== 1) sound.rate({ name, rate });
};

export { sound };
