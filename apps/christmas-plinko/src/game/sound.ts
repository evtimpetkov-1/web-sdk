import { createSound } from 'utils-sound';

/**
 * Every cue the game plays: its own set (sfx_cp_*, tools/audio-pipeline/manifest-christmas-plinko.json), FEW on
 * purpose (Evtim, 3 Pot Heist: "I dont want too many sounds, because it becomes a mess"): one sound per moment, and
 * a moment that repeats is ONE file at another pitch (soundOnce `rate`).
 *
 * Silent on purpose: the village's life, the logo's glints, the history, a hot ball's trail, the WIN readout counting
 * through a 100-ball round, the pin lights' chase, a present's extra hops under a held prize.
 *
 * The intro's two sounds are 3 Pot Heist's files (his word, 2026-12-09), under this game's names.
 *
 * NO MUSIC: Evtim, 2026-12-09, after two rounds of samples: "no ambient music required". The bar's menu has no Music
 * switch for this game (GenericUI `music={false}`) and the rules name none.
 */

export type SoundEffectName =
	// the intro: the logo landing / each feature panel popping in (a step higher each)
	| 'sfx_cp_intro_slam'
	| 'sfx_cp_intro_pop'
	// a snowball comes out of the globe / touches a pin (pitched up row by row) / takes a multiplier pin (a step
	// higher by its value)
	| 'sfx_cp_drop'
	| 'sfx_cp_pin'
	| 'sfx_cp_pin_mult'
	// a landing, by the present's colour: cream / yellow / orange / red; and one rocket of a celebration
	| 'sfx_cp_land'
	| 'sfx_cp_land_yellow'
	| 'sfx_cp_win_orange'
	| 'sfx_cp_win_red'
	| 'sfx_cp_firework'
	// 100 BALLS: the globe builds pressure / lets go / the balls stream out (a loop) / the last ball has landed
	| 'sfx_cp_pressure'
	| 'sfx_cp_burst'
	| 'sfx_cp_pour'
	| 'sfx_cp_round_end'
	// ANTE or 100 BALLS switched (lower for off) / confirmed on its card / any button of the bar
	| 'sfx_cp_switch'
	| 'sfx_cp_confirm'
	| 'sfx_cp_ui';

export type SoundName = SoundEffectName;

/**
 * Wired, but not played: a sound waiting for Evtim's pick would be named here (it is then not in the sprite and
 * Sound.svelte drops its triggers). Empty since 2026-12-09: every sound of the list is picked and in the game.
 */
export const SOUNDS_OFF_FOR_NOW: ReadonlySet<SoundName> = new Set<SoundName>([]);

const sound = createSound<SoundName>();

/**
 * A sound of the GAME INTRO, which builds before the first press. Browsers keep audio locked until a press (unless
 * the casino's page lets its game frame play at once), and a sound asked for while locked is played late, all
 * together, when it unlocks: so the intro's sounds are played only when audio already runs, and are simply not
 * heard otherwise. (The game's own sound player, Sound.svelte, mounts on the intro's press.)
 */
const logging = typeof location !== 'undefined' && new URLSearchParams(location.search).get('sounds') === 'log';
export const introSound = (name: SoundEffectName, rate = 1) => {
	if (logging) console.log(`[sound] ${(performance.now() / 1000).toFixed(2)} intro ${name}${rate !== 1 ? ` x${rate}` : ''}${sound.audioRunning ? '' : ' (audio locked: not played)'}`);
	if (SOUNDS_OFF_FOR_NOW.has(name) || !sound.audioRunning) return;
	sound.players?.once.play({ name, forcePlay: true });
	if (rate !== 1) sound.rate({ name, rate });
};

// ---------------------------------------------------------------- keeping many balls from becoming a mess
/** how close together the same kind of sound may start (ms); `pour` = during a 100-ball round */
export const SOUND_GAPS = {
	pin: 45,
	pinMult: { single: 30, pour: 130 },
	land: { single: 40, pour: 60 },
	yellow: { single: 120, pour: 220 },
	orange: { single: 500, pour: 1600 },
	red: { single: 800, pour: 2600 },
	/** rockets: at most `max` started within `window` ms, and never two closer than `gap` */
	firework: { gap: 140, window: 1100, max: 3 },
};
const lastAt = new Map<string, number>();
/** true when `gapMs` has passed since the last sound of this kind was let through (and it counts this one) */
export const spaced = (kind: string, gapMs: number) => {
	const now = performance.now();
	if (gapMs > 0 && now - (lastAt.get(kind) ?? -1e9) < gapMs) return false;
	lastAt.set(kind, now);
	return true;
};
const recent: number[] = [];
export const rocketMaySound = () => {
	const now = performance.now();
	const { gap, window, max } = SOUND_GAPS.firework;
	while (recent.length && now - recent[0] > window) recent.shift();
	if (recent.length >= max || (recent.length && now - recent[recent.length - 1] < gap)) return false;
	recent.push(now);
	return true;
};

// ---------------------------------------------------------------- the pitch ladders (one file, several pitches)
/** a pin's tick climbs as the ball goes down the tree: 0.82 at the top row, 1.3 at the last */
export const pinRate = (row: number, rows: number) => +(0.82 + 0.48 * Math.min(1, row / Math.max(1, rows))).toFixed(3);
/** a multiplier pin: x2, x3, x5 a step apart; the Ante's x10, x15, x25 the same three, a step higher still */
export const pinMultRate = (multiplier: number) => {
	const ante = multiplier >= 10;
	const base = ante ? multiplier / 5 : multiplier;
	const step = base >= 5 ? 2 : base >= 3 ? 1 : 0;
	return +(1.122 ** (step + (ante ? 1.5 : 0))).toFixed(3);
};
/**
 * When a rocket's sound starts, in ms before its burst: 0 for a take that opens on the pop, about 500 for one that
 * whistles up first (set with the picked take).
 */
export const FIREWORK_LEAD_MS = 0;
/** each of the intro's three panels a step higher */
export const INTRO_POP_RATES = [1, 1.12, 1.26];
/** switching a paid switch OFF: the ON sound, lower */
export const SWITCH_OFF_RATE = 0.76;

export { sound };
