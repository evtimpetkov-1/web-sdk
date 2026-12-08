<script lang="ts" module>
	import { sound, SOUNDS_OFF_FOR_NOW, type MusicName, type SoundEffectName, type SoundName } from '../game/sound';

	export type EmitterEventSound =
		| { type: 'soundMusic'; name: MusicName }
		| { type: 'soundOnce'; name: SoundEffectName; forcePlay?: boolean; rate?: number }
		| { type: 'soundLoop'; name: SoundEffectName }
		| { type: 'soundStop'; name: SoundName }
		| { type: 'soundFade'; name: SoundName; from: number; to: number; duration: number };
</script>

<script lang="ts">
	import { onMount } from 'svelte';

	import { getContext } from '../game/context';

	const context = getContext();
	// a sound that is waiting for Evtim's pick is not in the sprite: its triggers are dropped here (sound.ts)
	const on = (name: SoundName) => !SOUNDS_OFF_FOR_NOW.has(name);
	// `?sounds=log`: every cue is written to the console as it is asked for, with the time since the page
	// loaded (a test browser is muted: tools/stake-review/play.mjs --sounds prints these lines)
	const logging = new URLSearchParams(window.location.search).get('sounds') === 'log';
	const log = (kind: string, name: string, more = '') => {
		if (logging) console.log(`[sound] ${(performance.now() / 1000).toFixed(2)} ${kind} ${name}${on(name as SoundName) ? '' : ' (off for now)'}${more}`);
	};

	context.eventEmitter.subscribeOnMount({
		// ui
		// Every mode is played from the base game; free-spin music is started by the
		// book's freeSpinTrigger. (The sample's SUPERSPIN branch could never fire.)
		soundBetMode: () => { if (on('bgm_ph_main')) sound.players?.music.play({ name: 'bgm_ph_main' }); },
		soundPressGeneral: () => { log('once', 'sfx_ph_ui_click'); sound.players?.once.play({ name: 'sfx_ph_ui_click' }); },
		// The same button starts a spin and slams it to a stop: the spin has its own sound, the stop is the
		// plain button press (the reels' own stops follow at once). Only the state machine knows which it was.
		soundPressBet: () => {
			const starting = context.stateXstateDerived.isIdle();
			log('once', starting ? 'sfx_ph_ui_spin' : 'sfx_ph_ui_click');
			sound.players?.once.play({ name: starting ? 'sfx_ph_ui_spin' : 'sfx_ph_ui_click', forcePlay: true });
		},
		// game
		soundMusic: ({ name }) => { log('music', name); if (on(name)) sound.players?.music.play({ name }); },
		soundLoop: ({ name }) => { log('loop', name); if (on(name)) sound.players?.loop.play({ name }); },
		// an amount lands on WIN / TOTAL WIN (a Collect's, a way's): one hit each, wherever it came from
		counterBump: () => { log('once', 'sfx_ph_count_hit'); sound.players?.once.play({ name: 'sfx_ph_count_hit', forcePlay: true }); },
		// `rate` drives the pitch ladders (REEL_LAND_RATES). play() registers the new sound id synchronously, so
		// rating it straight after is safe; a forced replay gets a fresh id at rate 1.
		soundOnce: ({ name, forcePlay, rate }) => {
			log('once', name, rate !== undefined && rate !== 1 ? ` x${rate}` : '');
			if (!on(name)) return;
			sound.players?.once.play({ name, forcePlay });
			if (rate !== undefined) sound.rate({ name, rate });
		},
		soundStop: ({ name }) => { log('stop', name); if (on(name) && sound.players) sound.stop({ name }); },
		soundFade: async ({ name, duration, from, to }) => { log('fade', name, ` ${from} -> ${to} in ${duration} ms`); if (on(name) && sound.players) await sound.fade({ name, duration, from, to }); },
	});

	onMount(() => {
		if (on('bgm_ph_main')) sound.players?.music.play({ name: 'bgm_ph_main' });
	});
</script>
